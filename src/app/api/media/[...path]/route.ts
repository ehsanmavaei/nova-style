import { Readable } from "node:stream";
import { NextResponse } from "next/server";
import { normalizeMediaKeyFromPath } from "@/lib/media-access";
import { getObject, headObject, ObjectNotFoundError } from "@/lib/storage";

type Params = { params: Promise<{ path: string[] }> };

const CACHE = "public, max-age=31536000, immutable";

function etagMatches(header: string | null, etag: string | undefined): boolean {
  if (!header || !etag) return false;
  const quoted = etag.startsWith('"') ? etag : `"${etag}"`;
  return header.split(",").map((part) => part.trim()).includes(quoted) || header.trim() === etag;
}

export async function GET(req: Request, { params }: Params): Promise<NextResponse> {
  const segments = (await params).path ?? [];
  const dbKey = normalizeMediaKeyFromPath(segments);
  if (!dbKey) {
    return new NextResponse(null, { status: 400 });
  }

  try {
    const ifNoneMatch = req.headers.get("if-none-match");
    if (ifNoneMatch) {
      const head = await headObject(dbKey);
      if (etagMatches(ifNoneMatch, head.etag)) {
        return new NextResponse(null, {
          status: 304,
          headers: {
            ETag: head.etag ?? "",
            "Cache-Control": CACHE,
          },
        });
      }
    }

    const object = await getObject(dbKey);
    const web = Readable.toWeb(object.body) as ReadableStream;
    const headers: Record<string, string> = {
      "Content-Type": object.contentType,
      "Cache-Control": CACHE,
    };
    if (object.etag) headers.ETag = object.etag;
    if (object.contentLength != null) headers["Content-Length"] = String(object.contentLength);

    return new NextResponse(web, { headers });
  } catch (error) {
    if (error instanceof ObjectNotFoundError) {
      return new NextResponse(null, { status: 404 });
    }
    throw error;
  }
}
