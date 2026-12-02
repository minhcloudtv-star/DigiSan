import type { ArticleInput } from "@/lib/scripts/schema";
import type { GenerationResult, ScriptProvider } from "./provider";

export class MockScriptProvider implements ScriptProvider {
  async generate(articles: Array<ArticleInput & { id: string }>): Promise<GenerationResult> {
    if (process.env.PLAYWRIGHT_TEST !== "1") throw new Error("Mock AI chỉ được phép trong test.");
    return {
      provider: "deepseek", model: "mock-deepseek-test", inputTokens: 120, outputTokens: 240,
      draft: {
        schemaVersion: 1, title: "Hành trình qua tư liệu", synopsis: "Bản nháp kiểm thử.", story: "Cùng tìm hiểu các nguồn tư liệu.",
        tasks: [{ title: "Đọc nguồn", content: "Tìm chi tiết trong bài viết.", question: "Nguồn nói gì?", hints: ["Đọc đoạn đầu"], sourceIds: [articles[0].id], unverifiedClaims: [] }],
        extensions: {},
      },
    };
  }
}
