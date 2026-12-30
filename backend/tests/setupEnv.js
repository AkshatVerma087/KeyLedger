// Runs before each test file imports the app. config.js checks these at
// import time. .env is never loaded by npm test, and every value is set
// here so nothing from the shell or .env can reach a real database.
import { TEST_REDIS_URL } from "./testConfig.js";

if (!process.env.TEST_MONGODB_URI) {
  throw new Error("The test MongoDB was not started. Run the tests with npm test.");
}

process.env.NODE_ENV = "test";
process.env.APP_ORIGIN = "http://localhost:5173";
process.env.JWT_SECRET = "test-only-jwt-secret-0123456789abcdef";
process.env.LOG_LEVEL = "silent";
process.env.MONGODB_URI = process.env.TEST_MONGODB_URI;
process.env.REDIS_URL = TEST_REDIS_URL;
