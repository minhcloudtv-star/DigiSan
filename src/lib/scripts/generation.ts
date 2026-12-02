import { DeepSeekProvider, AIProviderError, buildDeepSeekRequest, type ScriptProvider } from "@/lib/ai/provider";
import { MockScriptProvider } from "@/lib/ai/mock-provider";
import { reserveUsage, settleUsage, failUsage, AIBudgetError } from "@/lib/ai/usage";
import { validateDraft, validateArticles, validOrganizationId, type ArticleInput } from "./schema";
import { findSourceDocuments, saveDraft, saveSourceArticle } from "./repository";

export class ScriptGenerationError extends Error {}
function provider(): ScriptProvider {
  return process.env.PLAYWRIGHT_TEST === "1" ? new MockScriptProvider() : new DeepSeekProvider();
}

export async function generateScriptDraft(input: { organizationId: string; articles: ArticleInput[]; sourceIds?: string[]; createdBy: string }) {
  if (input.articles.length > 5 || (input.sourceIds?.length ?? 0) > 5) throw new ScriptGenerationError("Chỉ được chọn tối đa 5 bài nguồn.");
  if (!validOrganizationId(input.organizationId) || (input.sourceIds ?? []).some((id) => !validOrganizationId(id))) throw new ScriptGenerationError("Tổ chức hoặc mã nguồn không hợp lệ.");
  const existingSources = input.sourceIds?.length ? await findSourceDocuments(input.organizationId, input.sourceIds) : [];
  if (existingSources.length !== (input.sourceIds?.length ?? 0) || existingSources.length + input.articles.length > 5) throw new ScriptGenerationError("Nguồn đã chọn không hợp lệ hoặc vượt quá 5 bài.");
  const combined = [...existingSources.map((source) => ({ id: source.id, title: source.title, url: source.url, content: source.content })), ...input.articles];
  if (!validateArticles(combined)) throw new ScriptGenerationError("Tổng nguồn vượt giới hạn. Mỗi bài tối đa 8.000 ký tự, tối đa 5 bài và tổng tối đa 24.000 byte.");
  if (process.env.PLAYWRIGHT_TEST !== "1") {
    if (!process.env.DEEPSEEK_API_KEY) throw new ScriptGenerationError("Chưa cấu hình DEEPSEEK_API_KEY.");
    try { buildDeepSeekRequest(combined.map((article, index) => ({ ...article, id: input.sourceIds?.[index] ?? `source-${index}` }))); }
    catch (error) { if (error instanceof AIProviderError) throw new ScriptGenerationError(error.message); throw error; }
  }
  let reservation: string;
  try { reservation = await reserveUsage(); }
  catch (error) {
    if (error instanceof AIBudgetError) throw new ScriptGenerationError(error.message);
    throw new ScriptGenerationError("Không kiểm tra được ngân sách AI.");
  }
  const ids: string[] = [];
  try {
    ids.push(...existingSources.map((source) => source.id));
    for (const article of input.articles) ids.push(await saveSourceArticle(input.organizationId, article, input.createdBy));
    const result = await provider().generate(combined.map((article, index) => ({ ...article, id: ids[index] })));
    const cost = await settleUsage(reservation, result.inputTokens, result.outputTokens);
    if (result.inputTokens > 30_000 || result.outputTokens > 4_000) throw new ScriptGenerationError("Usage AI vượt giới hạn đã đặt; kết quả không được lưu.");
    const draft = validateDraft(result.draft, new Set(ids));
    if (!draft) throw new ScriptGenerationError("Đầu ra AI không đúng cấu trúc yêu cầu; chưa lưu bản nháp.");
    const draftId = await saveDraft({ organizationId: input.organizationId, content: draft, provider: result.provider, model: result.model, createdBy: input.createdBy, inputTokens: result.inputTokens, outputTokens: result.outputTokens, costUsd: cost, sourceIds: ids });
    return draftId;
  } catch (error) {
    await failUsage(reservation).catch(() => {});
    if (error instanceof ScriptGenerationError) throw error;
    if (error instanceof AIProviderError) throw new ScriptGenerationError(error.message);
    throw new ScriptGenerationError("Không thể tạo hoặc lưu bản nháp. Nguồn đã nhập được giữ lại nếu đã lưu.");
  }
}
