export const DOCUMENT_MAX_BYTES = 1024 * 1024;
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;

export function isDocumentId(id: string) { return uuid.test(id); }

export async function validateTextDocument(file: File): Promise<{ filename: string; content: string } | null> {
  if (!file.name || file.name.length > 255 || !file.name.toLowerCase().endsWith(".txt") || file.size < 1 || file.size > DOCUMENT_MAX_BYTES) return null;
  try {
    const content = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
    if (!content.trim() || content.includes("\0")) return null;
    return { filename: file.name, content };
  } catch { return null; }
}
