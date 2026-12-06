import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => vi.unstubAllGlobals());

/* Importing the store eagerly globs the whole data/ folder, which outlasts the default 5 s under pnpm check's parallel runs. */
describe("snapshotBeforeChange", { timeout: 30_000 }, () => {
  it("stops the change when the backup cannot be written", async () => {
    const { snapshotBeforeChange } = await import("./snapshots");
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          new Response('{"error":"Disk full"}', { status: 500 }),
        ),
    );
    const attempt = snapshotBeforeChange("before deleting a trip");
    await expect(attempt).rejects.toThrow("nothing was changed");
    await expect(attempt).rejects.toHaveProperty(
      "cause.message",
      "Disk full",
    );
  });

  it("lets the change run once the backup is stored", async () => {
    const { snapshotBeforeChange } = await import("./snapshots");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response('{"name":"ok.json"}')),
    );
    await expect(
      snapshotBeforeChange("before deleting a trip"),
    ).resolves.toBeUndefined();
  });
});
