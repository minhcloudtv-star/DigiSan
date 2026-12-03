import { purgeExpired } from "./repository";

export async function startRetention() {
  const state = globalThis as typeof globalThis & {
    heritageRetention?: NodeJS.Timeout;
  };
  if (state.heritageRetention) return;
  const purge = () =>
    purgeExpired().catch(() =>
      console.error("Chưa thể dọn dữ liệu nhóm đã hết hạn."),
    );
  await purge();
  state.heritageRetention = setInterval(purge, 60 * 60 * 1000);
  state.heritageRetention.unref();
}
