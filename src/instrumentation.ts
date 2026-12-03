export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    if (process.env.NEXT_PHASE === "phase-production-build") return;
    const { startRetention } = await import("./lib/learning/retention");
    await startRetention();
  }
}
