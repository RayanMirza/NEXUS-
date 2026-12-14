import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  connect: vi.fn(),
  end: vi.fn(),
  error: vi.fn(),
  fatal: vi.fn(),
  info: vi.fn(),
  listen: vi.fn(),
  quit: vi.fn(),
}));

vi.mock("../src/app.js", () => ({
  createApp: () => ({
    listen: mocks.listen,
  }),
}));

vi.mock("../src/db/postgres.js", () => ({
  postgres: {
    end: mocks.end,
  },
}));

vi.mock("../src/logging/logger.js", () => ({
  logger: {
    error: mocks.error,
    fatal: mocks.fatal,
    info: mocks.info,
  },
}));

vi.mock("../src/redis/client.js", () => ({
  redis: {
    connect: mocks.connect,
    quit: mocks.quit,
  },
}));

describe("server startup", () => {
  beforeEach(() => {
    vi.resetModules();
    mocks.connect.mockReset();
    mocks.listen.mockReset();
  });

  it("does not start HTTP listening when Redis connection fails", async () => {
    mocks.connect.mockRejectedValueOnce(new Error("Redis is unavailable"));

    const { startServer } = await import("../src/server.js");

    await expect(startServer()).rejects.toThrow("Redis is unavailable");
    expect(mocks.listen).not.toHaveBeenCalled();
  });
});
