import { execFileSync } from "node:child_process";
import { MongoMemoryServer } from "mongodb-memory-server";
import { createClient } from "redis";
import { REDIS_CONTAINER, REDIS_PORT, TEST_REDIS_URL } from "./testConfig.js";

function docker(args) {
  return execFileSync("docker", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
}

function containerState() {
  try {
    return docker(["inspect", "-f", "{{.State.Running}}", REDIS_CONTAINER]);
  } catch {
    return "missing";
  }
}

async function waitForRedis() {
  for (let attempt = 0; attempt < 50; attempt++) {
    const client = createClient({ url: TEST_REDIS_URL, socket: { reconnectStrategy: false } });
    client.on("error", () => {});
    try {
      await client.connect();
      await client.ping();
      await client.close();
      return;
    } catch {
      client.destroy();
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
  }
  throw new Error(`The test Redis did not answer on ${TEST_REDIS_URL}.`);
}

async function startTestRedis() {
  try {
    docker(["version", "--format", "{{.Server.Version}}"]);
  } catch {
    throw new Error("Docker is not running. Start Docker Desktop, then run npm test again.");
  }

  const state = containerState();
  if (state === "missing") {
    docker([
      "run", "-d",
      "--name", REDIS_CONTAINER,
      "-p", `127.0.0.1:${REDIS_PORT}:6379`,
      "redis:7-alpine",
      "redis-server", "--save", "", "--appendonly", "no",
    ]);
  } else if (state !== "true") {
    docker(["start", REDIS_CONTAINER]);
  }

  await waitForRedis();
}

export default async function globalSetup() {
  await startTestRedis();

  const mongo = await MongoMemoryServer.create();
  globalThis.__TEST_MONGO__ = mongo;
  process.env.TEST_MONGODB_URI = mongo.getUri("apiledger-test");
}
