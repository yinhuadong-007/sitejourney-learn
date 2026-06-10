export async function readJsonBody<T extends Record<string, unknown>>(request: Request): Promise<T | null> {
  const text = await request.text();
  if (!text.trim()) return null;

  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}
