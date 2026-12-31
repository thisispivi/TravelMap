import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { createServer } from "vite";

const trip = {
  id: "sample",
  title: "Test trip",
  originCityId: "home",
  sDate: "2022-02-25",
  eDate: "2022-02-26",
  steps: [
    { type: "move", legs: [{ mode: "train", toId: "example" }] },
    {
      type: "stay",
      cityId: "example",
      checkIn: "2022-02-25",
      checkOut: "2022-02-26",
      photoPath: "FR/example/album",
    },
    { type: "move", legs: [{ mode: "train", toId: "home" }] },
  ],
};

let root;
const servers = [];

test.beforeAll(async () => {
  root = mkdtempSync(join(tmpdir(), "travelmap-browser-"));
  for (const [path, value] of [
    [
      "cities/FR/example/example.json",
      {
        id: "example",
        name: "Example",
        countryId: "FR",
        coordinates: [4, 45],
        timeZone: "Europe/Paris",
      },
    ],
    [
      "cities/IT/home/home.json",
      {
        id: "home",
        name: "Home",
        countryId: "IT",
        coordinates: [10, 44],
        timeZone: "Europe/Rome",
      },
    ],
    ["trips/sample.json", trip],
    [
      "photos/FR/example/album.json",
      [
        {
          width: 3,
          height: 2,
          original: "/example.svg",
          thumbnail: "/example.svg",
        },
      ],
    ],
  ]) {
    const file = join(root, "data", path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, JSON.stringify(value));
  }
  cpSync(
    "docker/security-headers.conf",
    join(root, "docker/security-headers.conf"),
  );
  cpSync("tsconfig.base.json", join(root, "tsconfig.base.json"));
  symlinkSync(resolve("packages"), join(root, "packages"), "junction");
  symlinkSync(resolve("node_modules"), join(root, "node_modules"), "junction");
  for (const app of ["travel-map", "travel-map-editor"]) {
    const source = resolve("apps", app);
    const dir = join(root, "apps", app);
    for (const item of [
      "src",
      "public",
      "vite",
      "vite.config.ts",
      "index.html",
      "package.json",
      "tsconfig.json",
    ]) {
      cpSync(join(source, item), join(dir, item), { recursive: true });
    }
    writeFileSync(
      join(dir, "public/example.svg"),
      '<svg xmlns="http://www.w3.org/2000/svg" width="3" height="2"/>',
    );
    symlinkSync(
      join(source, "node_modules"),
      join(dir, "node_modules"),
      "junction",
    );
    const server = await createServer({
      root: dir,
      server: {
        host: "127.0.0.1",
        port: 0,
        watch: null,
        fs: {
          allow: [
            root,
            resolve("packages"),
            resolve("node_modules"),
            join(source, "node_modules"),
          ],
        },
      },
      logLevel: "error",
    });
    servers.push(server);
    await server.listen();
  }
});

test.afterAll(async () => {
  await Promise.all(servers.map((server) => server.close()));
  if (root) rmSync(root, { recursive: true, force: true });
});

test.beforeEach(async ({ page }) => {
  await page.route("**/*", (route) =>
    new URL(route.request().url()).hostname === "127.0.0.1"
      ? route.continue()
      : route.abort(),
  );
});

for (const [path, text] of [
  ["#/trips", "Test trip"],
  ["#/places", "Example"],
  ["#/settings", "Credits"],
  ["trip/sample", "No problems"],
]) {
  test(`${path} renders and passes axe`, async ({ page }) => {
    const server = servers[path.startsWith("#") ? 0 : 1];
    await page.goto(new URL(path, server.resolvedUrls.local[0]).href);
    await expect(page.getByText(text, { exact: true }).first()).toBeVisible({
      timeout: 20000,
    });
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.allSettled(
        document
          .getAnimations()
          .filter(
            (animation) =>
              animation.effect?.getTiming().iterations !== Infinity,
          )
          .map((animation) => animation.finished),
      );
    });
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(
      violations.map(({ id, nodes }) => [
        id,
        nodes.map(({ target, failureSummary }) => ({ target, failureSummary })),
      ]),
    ).toEqual([]);
  });
}

test("a draft survives a second reload until restored", async ({ page }) => {
  await page.goto(
    new URL("trip/sample", servers[1].resolvedUrls.local[0]).href,
  );
  await expect(page.getByText("No problems")).toBeVisible();
  await page.evaluate(
    (value) =>
      localStorage.setItem(
        "travelmap-editor:draft:trips/sample.json",
        JSON.stringify({ savedAt: new Date().toISOString(), value }),
      ),
    { ...trip, title: "Recovered trip" },
  );
  const restore = page.getByRole("button", { name: "Restore", exact: true });
  await page.reload();
  await expect(restore).toBeVisible();
  await page.reload();
  await restore.click();
  await expect(
    page.getByText("Recovered trip", { exact: true }).first(),
  ).toBeVisible();
});
