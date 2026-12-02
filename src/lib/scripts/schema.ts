export const MAX_ARTICLES = 5;
export const MAX_ARTICLE_CHARS = 8_000;
export const MAX_SOURCE_BYTES = 24_000;
export const MAX_OUTPUT_TOKENS = 4_000;
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;

export type ArticleInput = { title: string; url: string; content: string };
export type DraftOutput = {
  schemaVersion: 1;
  title: string;
  synopsis: string;
  story: string;
  tasks: Array<{ title: string; content: string; question: string; hints: string[]; sourceIds: string[]; unverifiedClaims: string[] }>;
  extensions: Record<string, unknown>;
};

export function validOrganizationId(id: string) { return uuid.test(id); }

export function validateArticles(articles: ArticleInput[]): boolean {
  if (articles.length < 1 || articles.length > MAX_ARTICLES) return false;
  let totalBytes = 0;
  for (const article of articles) {
    if (!article.title.trim() || article.title.length > 300 || !article.content.trim() || article.content.length > MAX_ARTICLE_CHARS) return false;
    try {
      const url = new URL(article.url);
      if (url.protocol !== "https:" || url.username || url.password) return false;
    } catch { return false; }
    totalBytes += Buffer.byteLength(`${article.title}\n${article.url}\n${article.content}`, "utf8");
  }
  return totalBytes <= MAX_SOURCE_BYTES;
}

export function validateDraft(value: unknown, allowedSourceIds: Set<string>): DraftOutput | null {
  if (!value || typeof value !== "object") return null;
  const draft = value as Record<string, unknown>;
  if (draft.schemaVersion !== 1 || typeof draft.title !== "string" || !draft.title.trim() || draft.title.length > 300 ||
      typeof draft.synopsis !== "string" || !draft.synopsis.trim() || draft.synopsis.length > 4_000 ||
      typeof draft.story !== "string" || !draft.story.trim() || draft.story.length > 12_000 ||
      !Array.isArray(draft.tasks) || draft.tasks.length < 1 || draft.tasks.length > 10 ||
      !draft.extensions || typeof draft.extensions !== "object" || Array.isArray(draft.extensions) || Object.keys(draft.extensions).length > 10 || JSON.stringify(draft.extensions).length > 5_000) return null;
  const tasks = draft.tasks as unknown[];
  for (const item of tasks) {
    if (!item || typeof item !== "object") return null;
    const task = item as Record<string, unknown>;
    if (typeof task.title !== "string" || !task.title.trim() || task.title.length > 200 ||
        typeof task.content !== "string" || !task.content.trim() || task.content.length > 3_000 ||
        typeof task.question !== "string" || !task.question.trim() || task.question.length > 1_000 ||
        !Array.isArray(task.hints) || task.hints.length > 5 || task.hints.some((hint) => typeof hint !== "string" || hint.length > 500) ||
        !Array.isArray(task.sourceIds) || task.sourceIds.some((id) => typeof id !== "string" || !allowedSourceIds.has(id)) || new Set(task.sourceIds).size !== task.sourceIds.length ||
        !Array.isArray(task.unverifiedClaims) || task.unverifiedClaims.some((claim) => typeof claim !== "string" || claim.length > 500) ||
        (task.sourceIds.length === 0 && task.unverifiedClaims.length === 0)) return null;
  }
  return draft as unknown as DraftOutput;
}
