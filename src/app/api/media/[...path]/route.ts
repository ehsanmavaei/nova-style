import { createReadStream, existsSync } from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { NextResponse } from "next/server";
import { getStorageRoot } from "@/server/storage/config";

type Params = { params: Promise<{ path: string[] }> };

export async function GET(_req: Request, { params }: Params): Promise<NextResponse> {
  const segments = (await params).path.map((s) => decodeURIComponent(s));
  const rel = segments.join("/");
  const root = getStorageRoot();
  const abs = path.normalize(path.join(root, rel));
  if (!abs.startsWith(path.normalize(root + path.sep)) && abs !== path.normalize(root)) {
    return new NextResponse(null, { status: 400 });
  }
  if (!existsSync(abs)) {
    return new NextResponse(null, { status: 404 });
  }
  const stream = createReadStream(abs);
  const web = Readable.toWeb(stream) as ReadableStream;
  const ext = path.extname(abs).toLowerCase();
  const type = ext === ".webp" ? "image/webp" : "application/octet-stream";
  return new NextResponse(web, {
    headers: {
      "Content-Type": type,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
