// The one Redis kept in Docker Desktop for this project's tests.
// Tests empty it before every test, so never point .env at it.
export const REDIS_CONTAINER = "apiledger-test-redis";
export const REDIS_PORT = 6380;
export const TEST_REDIS_URL = `redis://127.0.0.1:${REDIS_PORT}`;
