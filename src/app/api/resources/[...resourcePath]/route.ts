import { readFile } from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";

const RESOURCE_ROOT = path.join(process.cwd(), "public", "resources");

export const runtime = "nodejs";

export async function GET(_: Request, { params }: { params: Promise<{ resourcePath: string[] }> }) {
  const { resourcePath } = await params;
  if (!Array.isArray(resourcePath) || resourcePath.length === 0) {
    return NextResponse.json({ error: "Missing resource path" }, { status: 400 });
  }

  const resolvedPath = path.resolve(RESOURCE_ROOT, ...resourcePath);
  const relativePath = path.relative(RESOURCE_ROOT, resolvedPath);
  if (relativePath.startsWith("..") || path.isAbsolute(relativePath)) {
    return NextResponse.json({ error: "Invalid resource path" }, { status: 400 });
  }

  try {
    const file = await readFile(resolvedPath);
    return new Response(file, {
      headers: {
        "Content-Type": getContentType(resolvedPath),
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json({ error: "Resource not found" }, { status: 404 });
  }
}

function getContentType(filePath: string) {
  const extension = path.extname(filePath).toLowerCase();
  switch (extension) {
    case ".jpg":
    case ".jpeg":
      return "image/jpeg";
    case ".png":
      return "image/png";
    case ".gif":
      return "image/gif";
    case ".webp":
      return "image/webp";
    case ".svg":
      return "image/svg+xml";
    case ".avif":
      return "image/avif";
    default:
      return "application/octet-stream";
  }
}
