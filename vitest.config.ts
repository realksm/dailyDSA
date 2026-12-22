import { defineConfig } from "vitest/config";

// Test files that use the database share one Postgres and often "hide the world" inside a rolled-back
// transaction (disable every user, delete the tracks). Run side by side, they saw each other's commits
// and waited on each other's locks: the old recap / tracks / lesson flakes. So the db files run one at
// a time, in their own project, while everything else stays parallel. A new test file that opens a
// pool (`createPool`) belongs in DB_FILES.
const DB_FILES = ["apps/server/test/**/*.test.ts", "packages/cli/test/lesson.test.ts", "packages/cli/test/track.test.ts", "packages/llm/test/store.test.ts"];

export default defineConfig({
  test: {
    testTimeout: 60_000,
    // With REQUIRE_SERVICES=1 (CI), a missing db or go-judge fails the run instead of skipping tests.
    globalSetup: ["./packages/db/test/require-services.ts"],
    projects: [
      {
        extends: true,
        test: { name: "db", include: DB_FILES, fileParallelism: false },
      },
      {
        extends: true,
        test: { name: "unit", include: ["packages/*/test/**/*.test.ts", "apps/*/test/**/*.test.ts"], exclude: DB_FILES },
      },
    ],
  },
});
