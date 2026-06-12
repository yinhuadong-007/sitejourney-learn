import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";

const RESOURCE_ROOT = path.join(process.cwd(), "public", "resources");

function sanitizeSegment(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function getFileExtension(fileName: string, mime: string) {
  const matched = fileName.match(/\.([a-z0-9]+)$/i)?.[1]?.toLowerCase();
  if (matched) return `.${matched}`;

  const mimeExtensionMap: Record<string, string> = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/gif": ".gif",
    "image/webp": ".webp",
    "image/svg+xml": ".svg",
    "image/avif": ".avif",
    "image/heic": ".heic",
    "image/heif": ".heif",
  };

  return mimeExtensionMap[mime] ?? "";
}

function buildStoredName(fileName: string, mime: string) {
  const baseName = sanitizeSegment(fileName.replace(/\.[^.]+$/, "")) || "asset";
  return `${baseName}-${randomUUID()}${getFileExtension(fileName, mime)}`;
}

export type StoredResource = {
  name: string;
  mime: string;
  size: number;
  url: string;
};

export async function storeImageResource(file: File, scope: string): Promise<StoredResource> {
  const mime = file.type || "application/octet-stream";
  const name = buildStoredName(file.name, mime);
  const folder = path.join(RESOURCE_ROOT, ...scope.split("/").filter(Boolean));
  const filePath = path.join(folder, name);

  await mkdir(folder, { recursive: true });
  await writeFile(filePath, Buffer.from(await file.arrayBuffer()));

  const normalizedScope = scope
    .split("/")
    .filter(Boolean)
    .map((segment) => sanitizeSegment(segment))
    .filter(Boolean)
    .join("/");

  return {
    name: file.name,
    mime,
    size: file.size,
    url: `/api/resources/${normalizedScope}/${name}`,
  };
}
