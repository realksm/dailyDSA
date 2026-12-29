// Entry point: `pnpm server` (dev: `pnpm --filter @dailydsa/server dev`).
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createPool, migrate } from "@dailydsa/db";
import { GoJudge } from "@dailydsa/judge";
import { gatewayFromEnv, loadDotEnv, purgeOldLlmText } from "@dailydsa/llm";
import { createApp } from "./app.js";
import { signSamples } from "./certificates.js";
import { purgeOldCoachMessages } from "./coach.js";
import { loadConfig } from "./config.js";
import { startDailyRollover } from "./daily.js";
import { createMailer } from "./mailer.js";
import { startStreakReminders } from "./reminders.js";
import { startWeeklyRecaps } from "./recap.js";
import { startJudgeWorker } from "./submissions.js";

// Development reads the git-ignored root .env (the LLM key); production gets its env from the container.
loadDotEnv(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..", ".env"));
const config = loadConfig();
await migrate(config.databaseUrl);
const pool = createPool(config.databaseUrl);
const log = { info: console.log, error: console.error };
const signed = await signSamples(pool, config.issuer);
if (signed) log.info(`certificates: ${signed} samples are now issued by ${config.issuer.business}`);
// The LLM gateway (PLAN §14.1); null = no provider configured, the AI features stay off.
const llm = gatewayFromEnv(pool);
log.info(llm ? `AI help on: ${llm.config.provider}, explainer model ${llm.config.features.explainer.model}, coach model ${llm.config.features.coach.model}` : "AI help off (no LLM_PROVIDER)");
// Prompts and answers are kept 30 days (PLAN §14.1): clear older ones at boot and once a day.
const purgeLlm = () =>
  Promise.all([purgeOldLlmText(pool), purgeOldCoachMessages(pool)]).then(
    ([r, coach]) => r.calls + r.cache + coach && log.info(`llm: cleared ${r.calls} old prompts, ${r.cache} cached answers, ${coach} coach messages`),
    log.error,
  );
void purgeLlm();
const purgeTimer = setInterval(purgeLlm, 86_400_000).unref();
const worker = startJudgeWorker(pool, { gj: new GoJudge(config.judgeUrl), dataDir: config.dataDir, log });
const mailer = createMailer(config);
const app = createApp({ config, pool, mailer, onQueued: worker.kick, llm });
const stopRollover = startDailyRollover(pool, log);
const stopReminders = startStreakReminders(pool, mailer, config, log);
const stopRecaps = startWeeklyRecaps(pool, mailer, config, log);

const server = app.listen(config.port, config.host, () => {
  console.log(`dailyDSA server on http://${config.host}:${config.port}`);
});

let stopping = false;
function shutdown(signal: string) {
  if (stopping) return;
  stopping = true;
  stopRollover();
  stopReminders();
  stopRecaps();
  clearInterval(purgeTimer);
  console.log(`${signal}: shutting down`);
  // Let the submission being judged finish; if that takes too long, boot requeues it.
  server.close(() => void worker.stop().then(() => pool.end()).finally(() => process.exit(0)));
  setTimeout(() => process.exit(1), 10_000).unref(); // don't hang on keep-alive connections
}
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
