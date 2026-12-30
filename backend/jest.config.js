// Jest runs the app's ES modules natively (npm test passes
// --experimental-vm-modules), so no code transform is needed.
export default {
  testEnvironment: "node",
  transform: {},
  testMatch: ["<rootDir>/tests/**/*.test.js"],
  globalSetup: "<rootDir>/tests/globalSetup.js",
  globalTeardown: "<rootDir>/tests/globalTeardown.js",
  setupFiles: ["<rootDir>/tests/setupEnv.js"],
  // bcrypt uses cost 12, so auth-heavy tests take a few seconds.
  testTimeout: 30000,
};
