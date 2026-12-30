// The Redis container stays in Docker Desktop for the next run.
export default async function globalTeardown() {
  await globalThis.__TEST_MONGO__?.stop();
}
