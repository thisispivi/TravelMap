import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

beforeEach(() => vi.resetModules());
afterEach(() => vi.unstubAllGlobals());

/* Each test imports the store cold, which eagerly globs the whole data/ folder and outlasts the default 5 s under pnpm check's parallel runs. */
describe("dataset persistence", { timeout: 30_000 }, () => {
  it("keeps the saved baseline and recovery dirty state when a write fails", async () => {
    const store = await import("./store");
    const before = store.getDataset();
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          new Response('{"error":"Disk full"}', { status: 500 }),
        ),
    );
    await expect(store.saveDocument("site.config.json", {})).rejects.toThrow(
      "Disk full",
    );
    expect(store.getDataset()).toBe(before);
  });

  it("keeps a document visible after a failed deletion", async () => {
    const store = await import("./store");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("{}")));
    await store.saveDocument("photos/audit-test.json", []);
    const before = store.getDataset();
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          new Response('{"error":"Conflict"}', { status: 409 }),
        ),
    );
    await expect(
      store.deleteDocument("photos/audit-test.json"),
    ).rejects.toThrow("Conflict");
    expect(store.getDataset()).toBe(before);
  });

  it("rolls back completed writes without retaining the rejected draft", async () => {
    const store = await import("./store");
    const before = store.getDataset().photos;
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}"));
    fetchMock.mockResolvedValueOnce(new Response("{}"));
    fetchMock.mockResolvedValueOnce(
      new Response('{"error":"Conflict"}', { status: 409 }),
    );
    vi.stubGlobal("fetch", fetchMock);
    await expect(
      store.applyWrites([
        { path: "photos/audit-first.json", value: [] },
        { path: "photos/audit-second.json", value: [] },
      ]),
    ).rejects.toThrow("Conflict");
    expect(store.getDataset().photos).toEqual(before);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock.mock.calls[2][0]).toBe("/__data/delete");
  });

  it("sends a second save of a file only once the first is stored", async () => {
    const store = await import("./store");
    const bodies: string[] = [];
    vi.stubGlobal("fetch", (_url: string, { body }: { body: string }) => {
      bodies.push(body);
      return Promise.resolve(new Response("{}"));
    });
    const first = { locales: ["it-IT"] };
    await Promise.all([
      store.saveDocument("site.config.json", first),
      store.saveDocument("site.config.json", { locales: [] }),
    ]);
    expect(JSON.parse(bodies[1] ?? "").base).toEqual(first);
  });

  it("remembers what the server stored, not the draft with its trailing space", async () => {
    const store = await import("./store");
    const fetchMock = vi.fn(() => Promise.resolve(new Response("{}")));
    vi.stubGlobal("fetch", fetchMock);
    const path = "cities/IT/AuditTown/AuditTown.json";
    const city = {
      coordinates: [9, 45],
      countryId: "IT",
      id: "AuditTown",
      name: "Audit ",
      timeZone: "Europe/Rome",
    };
    await store.saveDocument(path, city);
    await store.saveDocument(path, { ...city, name: "Audit Town" });

    const [, request] = fetchMock.mock.calls[1] as unknown as [
      string,
      { body: string },
    ];
    expect(JSON.parse(request.body)).toMatchObject({ base: { name: "Audit" } });
  });
});
