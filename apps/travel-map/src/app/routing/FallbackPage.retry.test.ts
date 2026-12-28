/* @vitest-environment jsdom */
import { afterEach, expect, it, vi } from "vitest";

import { claimChunkRetry } from "./FallbackPage.retry";

const firefoxError = new TypeError(
  "error loading dynamically imported module: http://localhost:5173/node_modules/.vite/deps/react-photo-album.js?v=73098b32",
);

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  localStorage.clear();
});

it("retries a stale Firefox gallery import once during the cooldown", () => {
  vi.useFakeTimers();
  expect(claimChunkRetry(firefoxError)).toBe(true);
  expect(claimChunkRetry(firefoxError)).toBe(false);
  vi.advanceTimersByTime(10_001);
  expect(claimChunkRetry(firefoxError)).toBe(true);
});

it("avoids a reload loop when the browser blocks storage", () => {
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new DOMException("Blocked", "SecurityError");
  });
  expect(claimChunkRetry(firefoxError)).toBe(false);
});

it("leaves unrelated application errors alone", () => {
  expect(claimChunkRetry(new TypeError("Invalid photo"))).toBe(false);
});
