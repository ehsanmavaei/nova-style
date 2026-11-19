import "dotenv/config";

import { HeadBucketCommand, ListObjectsV2Command } from "@aws-sdk/client-s3";
import { getS3Client, normalizeS3Endpoint, validateStorageEnv } from "../src/lib/storage";

async function main(): Promise<void> {
  validateStorageEnv();
  const bucket = process.env.S3_BUCKET!.trim();
  const rawEndpoint = process.env.S3_ENDPOINT!.trim();
  const normalized = normalizeS3Endpoint(rawEndpoint, bucket);
  if (normalized !== rawEndpoint.replace(/\/+$/, "")) {
    console.log(`endpoint: normalize ${rawEndpoint} -> ${normalized}`);
    console.log("Update S3_ENDPOINT in .env to the regional URL (no bucket subdomain).");
  } else {
    console.log(`endpoint: ok (${normalized})`);
  }

  const client = getS3Client();
  await client.send(new HeadBucketCommand({ Bucket: bucket }));
  const list = await client.send(new ListObjectsV2Command({ Bucket: bucket, MaxKeys: 1 }));
  console.log(`bucket: ok (${bucket}), sample keys: ${list.KeyCount ?? 0}`);
}

main().catch((error) => {
  console.error("verify-s3-endpoint failed:", (error as Error).message);
  process.exit(1);
});
