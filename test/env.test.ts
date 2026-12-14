import { afterEach, describe, expect, it, vi } from "vitest";

const loadEnvironment = async () => import("../src/config/env.js");

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("environment configuration", () => {
  it("parses valid configuration into typed values", async () => {
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("PORT", "4567");
    vi.stubEnv("DATABASE_URL", "postgresql://nexus:nexus@localhost:5432/nexus");
    vi.stubEnv("REDIS_URL", "redis://localhost:6379");

    const { env } = await loadEnvironment();

    expect(env).toMatchObject({
      NODE_ENV: "test",
      PORT: 4567,
      DATABASE_URL: "postgresql://nexus:nexus@localhost:5432/nexus",
      REDIS_URL: "redis://localhost:6379",
    });
  });

  it("rejects configuration with an invalid database URL", async () => {
    vi.stubEnv("DATABASE_URL", "not-a-url");
    vi.stubEnv("REDIS_URL", "redis://localhost:6379");

    await expect(loadEnvironment()).rejects.toThrow(
      "DATABASE_URL: Invalid URL",
    );
  });
});
