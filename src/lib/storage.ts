import {
  CopyObjectCommand,
  CreateBucketCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { createReadStream, existsSync } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";

const REQUIRED_ENV = ["S3_ENDPOINT", "S3_ACCESS_KEY", "S3_SECRET_KEY", "S3_BUCKET", "S3_REGION"] as const;

export class ObjectNotFoundError extends Error {
  override name = "ObjectNotFoundError";
}

let cachedClient: S3Client | null = null;

export function validateStorageEnv(): void {
  const missing = REQUIRED_ENV.filter((key) => !process.env[key]?.trim());
  if (missing.length > 0) {
    throw new Error(`Missing object storage configuration: ${missing.join(", ")}`);
  }
}

/** Regional endpoint only (no bucket subdomain). */
export function normalizeS3Endpoint(endpoint: string, bucket: string): string {
  const trimmed = endpoint.trim().replace(/\/+$/, "");
  try {
    const url = new URL(trimmed);
    const prefix = `${bucket}.`;
    if (url.hostname.startsWith(prefix)) {
      url.hostname = url.hostname.slice(prefix.length);
      return url.origin;
    }
    return url.origin;
  } catch {
    return trimmed;
  }
}

export function getS3Prefix(): string {
  const raw = process.env.S3_PREFIX?.trim() ?? "";
  if (!raw) return "";
  return `${raw.replace(/^\/+|\/+$/g, "")}/`;
}

export function storageKeyToDbKey(storageKey: string): string {
  const prefix = getS3Prefix();
  if (prefix && storageKey.startsWith(prefix)) {
    return storageKey.slice(prefix.length);
  }
  return storageKey;
}

/** Map a database media key to the object key in the bucket. */
export function resolveObjectKey(dbKey: string): string {
  const normalized = dbKey.replace(/^\/+/, "").replace(/\\/g, "/");
  const prefix = getS3Prefix();
  return prefix ? `${prefix}${normalized}` : normalized;
}

export function contentTypeFromKey(key: string): string {
  const ext = key.split(".").pop()?.toLowerCase();
  switch (ext) {
    case "webp":
      return "image/webp";
    case "png":
      return "image/png";
    case "jpg":
    case "jpeg":
      return "image/jpeg";
    case "gif":
      return "image/gif";
    case "svg":
      return "image/svg+xml";
    default:
      return "application/octet-stream";
  }
}

function getBucket(): string {
  validateStorageEnv();
  return process.env.S3_BUCKET!.trim();
}

export function getS3Client(): S3Client {
  validateStorageEnv();
  if (!cachedClient) {
    const bucket = getBucket();
    cachedClient = new S3Client({
      endpoint: normalizeS3Endpoint(process.env.S3_ENDPOINT!, bucket),
      region: process.env.S3_REGION!.trim(),
      credentials: {
        accessKeyId: process.env.S3_ACCESS_KEY!.trim(),
        secretAccessKey: process.env.S3_SECRET_KEY!.trim(),
      },
      forcePathStyle: true,
    });
  }
  return cachedClient;
}

export type StoredObjectHead = {
  contentType: string;
  etag: string | undefined;
  contentLength: number | undefined;
};

export type StoredObjectBody = StoredObjectHead & {
  body: Readable;
};

function isNotFoundError(error: unknown): boolean {
  const e = error as { name?: string; $metadata?: { httpStatusCode?: number } };
  return (
    e?.name === "NotFound" ||
    e?.name === "NoSuchKey" ||
    e?.$metadata?.httpStatusCode === 404
  );
}

export async function putObject(key: string, body: Buffer | Uint8Array, contentType?: string): Promise<void> {
  const client = getS3Client();
  await client.send(
    new PutObjectCommand({
      Bucket: getBucket(),
      Key: resolveObjectKey(key),
      Body: body,
      ContentType: contentType ?? contentTypeFromKey(key),
    }),
  );
}

export async function headObject(key: string): Promise<StoredObjectHead> {
  const localPath = localStorageFilePath(key);
  if (existsSync(localPath)) {
    const info = await stat(localPath);
    return {
      contentType: contentTypeFromKey(key),
      etag: undefined,
      contentLength: info.size,
    };
  }
  const client = getS3Client();
  try {
    const res = await client.send(
      new HeadObjectCommand({
        Bucket: getBucket(),
        Key: resolveObjectKey(key),
      }),
    );
    return {
      contentType: res.ContentType ?? contentTypeFromKey(key),
      etag: res.ETag,
      contentLength: res.ContentLength,
    };
  } catch (error) {
    if (isNotFoundError(error)) throw new ObjectNotFoundError(`Object not found: ${key}`);
    throw error;
  }
}

export async function getObjectBuffer(key: string): Promise<Buffer> {
  const object = await getObject(key);
  const chunks: Buffer[] = [];
  for await (const chunk of object.body) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

function localStorageFilePath(dbKey: string): string {
  const normalized = resolveObjectKey(dbKey).replace(/^\/+/, "").replace(/\\/g, "/");
  return path.join(process.cwd(), "storage", ...normalized.split("/"));
}

export async function getObject(key: string): Promise<StoredObjectBody> {
  const localPath = localStorageFilePath(key);
  if (existsSync(localPath)) {
    const info = await stat(localPath);
    return {
      body: createReadStream(localPath),
      contentType: contentTypeFromKey(key),
      etag: undefined,
      contentLength: info.size,
    };
  }
  const client = getS3Client();
  try {
    const res = await client.send(
      new GetObjectCommand({
        Bucket: getBucket(),
        Key: resolveObjectKey(key),
      }),
    );
    if (!res.Body) throw new ObjectNotFoundError(`Object empty: ${key}`);
    const payload = await res.Body.transformToByteArray();
    const body = Readable.from(Buffer.from(payload));
    return {
      body,
      contentType: res.ContentType ?? contentTypeFromKey(key),
      etag: res.ETag,
      contentLength: res.ContentLength,
    };
  } catch (error) {
    if (isNotFoundError(error)) throw new ObjectNotFoundError(`Object not found: ${key}`);
    throw error;
  }
}

export async function deleteObject(key: string): Promise<void> {
  const client = getS3Client();
  await client.send(
    new DeleteObjectCommand({
      Bucket: getBucket(),
      Key: resolveObjectKey(key),
    }),
  );
}

export type ListedObject = { key: string; size: number };

export async function listObjects(prefix: string): Promise<ListedObject[]> {
  const client = getS3Client();
  const fullPrefix = resolveObjectKey(prefix.replace(/^\/+/, ""));
  const out: ListedObject[] = [];
  let token: string | undefined;
  do {
    const res = await client.send(
      new ListObjectsV2Command({
        Bucket: getBucket(),
        Prefix: fullPrefix,
        ContinuationToken: token,
      }),
    );
    for (const item of res.Contents ?? []) {
      if (item.Key && item.Size != null) {
        out.push({ key: storageKeyToDbKey(item.Key), size: item.Size });
      }
    }
    token = res.IsTruncated ? res.NextContinuationToken : undefined;
  } while (token);
  return out;
}

/** Copy within the same bucket, using unprefixed source key (e.g. production object). */
export async function copyObjectFromUnprefixedSource(sourceKey: string, destDbKey: string): Promise<void> {
  const client = getS3Client();
  const source = sourceKey.replace(/^\/+/, "").replace(/\\/g, "/");
  const dest = resolveObjectKey(destDbKey);
  const bucket = getBucket();
  const copySource = `${bucket}/${source.split("/").map((part) => encodeURIComponent(part)).join("/")}`;
  await client.send(
    new CopyObjectCommand({
      Bucket: bucket,
      CopySource: copySource,
      Key: dest,
      MetadataDirective: "COPY",
    }),
  );
}

/** Ensure bucket exists (CI / local MinIO bootstrap). */
export async function ensureBucket(): Promise<void> {
  const client = getS3Client();
  const bucket = getBucket();
  try {
    await client.send(new HeadBucketCommand({ Bucket: bucket }));
  } catch {
    await client.send(new CreateBucketCommand({ Bucket: bucket }));
  }
}
