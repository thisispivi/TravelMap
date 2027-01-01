<div align="center">
  <img alt="TravelMap banner" src="./logos/readme-banner.png" width="100%">
</div>

# [Travel Map](https://map.pivi.dev/)

A self-hosted travel archive and publishing application built with React,
TypeScript, and MapLibre. It has two parts: an interactive public website, and
a local visual editor where you create trips, manage places, attach photos,
validate the data, and prepare the static site for the web.

![React](https://img.shields.io/badge/react-%2320232a.svg?style=for-the-badge&logo=react&logoColor=%2361DAFB) ![TypeScript](https://img.shields.io/badge/typescript-%23007ACC.svg?style=for-the-badge&logo=typescript&logoColor=white) ![Vite](https://img.shields.io/badge/vite-%23646CFF.svg?style=for-the-badge&logo=vite&logoColor=white) ![React Router](https://img.shields.io/badge/react_router-CA4245.svg?style=for-the-badge&logo=reactrouter&logoColor=white) ![MapLibre](https://img.shields.io/badge/maplibre-396CB2.svg?style=for-the-badge&logo=maplibre&logoColor=white) ![Framer Motion](https://img.shields.io/badge/framer_motion-0055FF.svg?style=for-the-badge&logo=framer&logoColor=white) ![i18next](https://img.shields.io/badge/i18next-26A69A.svg?style=for-the-badge&logo=i18next&logoColor=white) ![Lucide](https://img.shields.io/badge/lucide-F56565.svg?style=for-the-badge&logo=lucide&logoColor=white) ![Zod](https://img.shields.io/badge/zod-3E67B1.svg?style=for-the-badge&logo=zod&logoColor=white) ![Sass](https://img.shields.io/badge/sass-CC6699.svg?style=for-the-badge&logo=sass&logoColor=white) ![Vitest](https://img.shields.io/badge/vitest-6E9F18.svg?style=for-the-badge&logo=vitest&logoColor=white) ![ESLint](https://img.shields.io/badge/eslint-4B3263.svg?style=for-the-badge&logo=eslint&logoColor=white) ![Prettier](https://img.shields.io/badge/prettier-F7B93E.svg?style=for-the-badge&logo=prettier&logoColor=black) ![Knip](https://img.shields.io/badge/knip-F56E0F.svg?style=for-the-badge) ![Husky](https://img.shields.io/badge/husky-42B983.svg?style=for-the-badge) ![pnpm](https://img.shields.io/badge/pnpm-%23F69220.svg?style=for-the-badge&logo=pnpm&logoColor=white) ![Node.js](https://img.shields.io/badge/node.js-6DA55F.svg?style=for-the-badge&logo=node.js&logoColor=white) ![Docker](https://img.shields.io/badge/docker-2496ED.svg?style=for-the-badge&logo=docker&logoColor=white) ![Nginx](https://img.shields.io/badge/nginx-009639.svg?style=for-the-badge&logo=nginx&logoColor=white) ![GitHub Actions](https://img.shields.io/badge/github_actions-2088FF.svg?style=for-the-badge&logo=githubactions&logoColor=white) ![GitHub Pages](https://img.shields.io/badge/github_pages-222222.svg?style=for-the-badge&logo=github&logoColor=white)

The [live demo](https://map.pivi.dev/) shows one completed map. A fresh clone
starts empty, with no trips, places, or media. The [user guide](./docs/GUIDE.md)
covers the full setup and authoring workflow.

## Screenshots

Taken from the live demo.

![World map with the trip list](./docs/screenshots/home.jpg)

![Travel statistics](./docs/screenshots/stats.jpg)

![Timeline of trips](./docs/screenshots/timeline.jpg)

## Tech Stack

- **Public app**: React 19, React Router, MapLibre GL, React Map GL, Framer
  Motion, Lucide icons, and React Photo Album.
- **Editor**: React 19, Downshift, Fuse.js, Framer Motion, MapLibre GL, sharp
  for photo encoding, and continuous dataset validation.
- **Shared model**: TypeScript domain classes, schemas, parsing, and validation
  in the `@travelmap/core` workspace package.
- **Data**: JSON files store cities, trips, photo manifests, and site settings,
  including transport companies. Countries are built into `@travelmap/core`.
- **Styling**: SCSS, PostCSS, shared design tokens, responsive layouts, and
  light/dark themes.
- **Internationalization**: i18next and react-i18next with English and Italian
  interfaces and support for additional authored locales.
- **Media tools**: the editor's built-in uploader (sharp), optional ffmpeg
  video thumbnails, local media output, and optional BunnyCDN uploads.
- **Build system**: Vite, TypeScript, pnpm workspaces, and Node.js 26.
- **Hosting**: Static files, GitHub Pages, or Docker with Nginx.
- **Quality**: ESLint, Prettier, Vitest, Knip, React Doctor, and
  repository-level type checking.

## Features

### Public site

- An interactive world map with visited, lived-in, future, and home cities.
- Trip routes, transport legs, city tooltips, and detailed itineraries.
- Trip and place lists, grouped into views.
- Photo galleries and a full-screen lightbox.
- A chronological timeline, and travel statistics for distance, transport,
  countries, continents, currencies, time zones, companies, UNESCO sites, the
  Wonders of the World, and media.
- A passport page: a booklet with an original stamp for every country on the
  map, inked for the ones you have entered.
- An optional kiosk mode for a touchscreen or a display, off unless the site
  settings turn it on: when nobody is using the site, it shows a slideshow of
  trip photos.
- Responsive mobile and desktop layouts, light and dark themes, and English and
  Italian interfaces.

### Local editor

- Create and edit trips in a visual itinerary workspace.
- Search a worldwide city database or add a place from a Google Maps link.
- Add stops, layovers, dates, transport modes, airlines, ferry, bus and taxi
  companies, and logos.
- Import GPX, KML, GeoJSON, CSV, JSON, and plain-text itineraries.
- Validate the complete dataset and apply guided fixes before publishing.
- Configure branding, locales, map defaults, media paths, and travel categories.
- Autosave changes to disk and create or restore local backups.

The editor runs only on your machine and is not part of the published site.
Visitors receive the generated static application and whatever media you
choose to host.

### Media

The editor's **Upload photos** button encodes photos and video thumbnails for
the web and adds them to the trip's gallery. Media can be served
from the included local `media/` directory or from a CDN such as BunnyCDN. See
[Adding photos](./docs/GUIDE.md#6-adding-photos) for the full workflow.

## How it works

```mermaid
flowchart LR
    Editor["Local editor"] --> Data[("data/ JSON documents")]
    Editor --> Media["media/ or CDN"]
    Data --> Build["pnpm build"]
    Build --> Site["Static site"]
    Media --> Site
    Site --> Host["Static host, GitHub Pages, or Docker"]
```

1. Run the editor locally and describe your trips, places, and site settings.
2. The editor stores your content as portable JSON documents under `data/`.
3. Travel Map validates and compiles those documents into the public app.
4. `pnpm build` produces a static site under `apps/travel-map/dist/`.
5. Serve that directory from a static host, GitHub Pages, or Docker.

There is no production database, account system, or application server; all
content is in files on disk.

## Getting Started

**[Install TravelMap from GHCR](#install-from-ghcr)** with Docker Compose.
The [published image](https://github.com/thisispivi/TravelMap/pkgs/container/travelmap)
generates the site from your mounted data at startup. The steps below build from source.

You need [Node.js](https://nodejs.org/) 26 or newer and
[pnpm](https://pnpm.io/) 12.21 or newer.

```bash
git clone https://github.com/thisispivi/TravelMap.git
cd TravelMap
pnpm install
cp .env.example .env
pnpm dev
```

This starts two local applications:

| Address                 | Application                                     |
| ----------------------- | ----------------------------------------------- |
| <http://localhost:5173> | Your public Travel Map                          |
| <http://localhost:5174> | The local editor used to create and manage data |

Start in the editor: open **Settings** to name the site, then create your first
trip. Changes autosave into `data/` and appear in the public app after a reload.

The [Travel Map user guide](./docs/GUIDE.md) has the full first-run
walkthrough.

### Commands

Run them from the repository root.

| Command             | What it does                                               |
| ------------------- | ---------------------------------------------------------- |
| `pnpm dev`          | Starts the public app and the editor                       |
| `pnpm editor`       | Starts only the editor                                     |
| `pnpm check`        | Types, lint, formatting, tests, unused code, and the audit |
| `pnpm build`        | Production build of every workspace project                |
| `pnpm lint:fix`     | Fixes lint errors                                          |
| `pnpm format`       | Fixes formatting                                           |
| `pnpm deploy:pages` | Publishes the released site to GitHub Pages                |

### Data and backups

Your content is kept apart from the application source:

- `data/` contains site settings, places, trips, photo manifests, and logos.
- `media/` contains self-hosted photos and video thumbnails.
- `.data-snapshots/` contains editor backups.

All three directories are gitignored, so your travel history and media are not
committed when you update or share the application. Back them up yourself:
editor snapshots cover authored data but not the media files.

## Development checks

Run the repository-wide quality gate before pushing:

```bash
pnpm check
pnpm build
```

`pnpm check` runs type checking, linting, formatting, unit tests and dead-code
analysis (knip) across the workspace, plus React Doctor and the dependency
audit. ESLint checks regex backtracking and Stylelint checks SCSS. Core tests
report coverage and enforce the floors in `packages/core/vitest.config.ts`.
Git hooks check staged files before commits and run type checks and tests
before pushes. CI also runs Playwright and axe
against temporary copies of both apps with a fictional trip. To run these
checks in the Amman and Rome time zones locally, use

```bash
pnpm exec playwright install --only-shell chromium
pnpm e2e
```

### Runtime validation

Authored JSON is untrusted. `@travelmap/core` owns the Zod schemas for
cities, trips, photo manifests, and site configuration. The build parses the
dataset with `buildWorld()`. If a document is malformed, the build stops and
reports the field that failed validation.
The other validated boundaries are route parameters and router history state,
the editor's local endpoints (request bodies, query strings, and its upload
settings in `.env`), the responses the editor reads back, `localStorage`, and
build-time environment variables.

Parse new external data at its entry point, infer the TypeScript type from the
owning schema instead of declaring it twice, and keep authorization separate
from shape validation. Values that never leave the application do not need
another layer.

[CODING_GUIDELINES.md](./CODING_GUIDELINES.md) is the canonical standard for
everything else: architecture, naming, state, styling, accessibility, testing,
and what the tooling enforces for you.

## Deployment

### Static hosting

Build the production application:

```bash
pnpm build
```

The output is written to `apps/travel-map/dist/`. Upload that folder to any
static hosting service. Travel Map uses hash-based routing, so the server needs
no route handling.

Photos are hosted separately from the application bundle. Copy
`.env.example` to `.env`, then set `VITE_CDN_PATH` to the URL or path that serves your media before building. See
[Choosing where photos are served from](./docs/GUIDE.md#7-choosing-where-photos-are-served-from)
for local and CDN examples.

### GitHub Pages

Publish the site to the repository's `gh-pages` branch from your machine:

```bash
pnpm deploy:pages
```

The deploy refuses to run unless `main` is clean, in sync with `origin/main`,
and its version has already been tagged by the Release workflow, so the live
site always matches a release.

Read [Publishing to GitHub Pages](./docs/GUIDE.md#13-publishing-to-github-pages)
before deploying, especially if your map includes photos.

### Docker

The included Compose project builds Travel Map and serves it through Nginx:

```bash
docker compose up --build
```

Open <http://localhost:8080>. The local `media/` directory is mounted read-only
inside the container, so adding or replacing a photo does not require a rebuild.
Changes to trips, cities, or settings do require a rebuild because `data/` is
compiled into the static site.

See [Running the finished site with Docker](./docs/GUIDE.md#12-running-the-finished-site-with-docker)
for details.

## Security

- The published site is static: no server code, database, or accounts.
- The editor runs only on your machine and is never deployed.
- Authored JSON, route state, `localStorage`, and the editor's local endpoints
  are validated with Zod, as [Runtime validation](#runtime-validation)
  describes.
- `data/`, `media/`, and `.data-snapshots/` are gitignored, so your travel
  history is never committed.

## Versioning and releases

Releases are automatic and follow [Semantic Versioning](https://semver.org/).
Every pull request that changes code bumps the version in
`apps/travel-map/package.json`, as
[AGENTS.md](./AGENTS.md#versioning-and-releases) describes. When CI passes on
`main`, the Release workflow tags the new version and publishes the
[GitHub release](https://github.com/thisispivi/TravelMap/releases). Then
`pnpm deploy:pages` publishes the site from a clean, released
`main`. Dependabot alerts and security updates are on, and the
`fix-vulnerabilities` skill triages them.

## Documentation

| Guide                                              | Covers                                                                                    |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| [User guide](./docs/GUIDE.md)                      | Installation, editor workflow, trips, places, photos, validation, backups, and publishing |
| [Create a trip](./docs/GUIDE.md#5-creating-a-trip) | Stops, transport legs, layovers, and future trips                                         |
| [Add photos](./docs/GUIDE.md#6-adding-photos)      | Photo processing, manifests, local media, and CDN uploads                                 |
| [Site settings](./docs/GUIDE.md#9-site-settings)   | Branding, languages, map defaults, city roles, and statistics                             |
| [Dataset reference](./data/README.md)              | The portable files created by the editor and how they are organized                       |
| [Editor notes](./apps/travel-map-editor/README.md) | Editor architecture and behavior for contributors                                         |
| [Coding guidelines](./CODING_GUIDELINES.md)        | The canonical coding standard, and what `pnpm check` enforces automatically               |

## Project Structure

See [ARCHITECTURE.md](./ARCHITECTURE.md) for how the pieces fit together.

```text
.
├── apps/
│   ├── travel-map/          Public static site
│   └── travel-map-editor/   Local visual editor
├── packages/
│   ├── core/                Shared travel model and validation
│   └── ui/                  Shared components, styles, map and Vite preset
├── data/                    Your authored content (gitignored)
├── media/                   Your self-hosted media (gitignored)
├── docker/                  Nginx image
└── docs/                    User documentation
```

## Install from GHCR

1. In a new directory, download the latest TravelMap release files for
   Docker Compose on Linux AMD64 or ARM64.

   ```sh
   base=https://github.com/thisispivi/TravelMap/releases/latest/download
   curl -fsSLo compose.yaml "$base/compose.yaml"
   mkdir -p data media
   ```

2. Run `docker compose up -d`. The container generates the site before it
   starts serving requests. When `docker compose ps` shows `healthy`, open
   <http://127.0.0.1:8080>. Docker checks that the page contains the app root.
   Both Compose files bind to loopback by default. To allow other machines,
   set `TRAVEL_MAP_PORT=0.0.0.0:8080` in `.env` or bind to a specific LAN address.
   Restart with `docker compose up -d` after changing the binding.

3. Create trips with the [TravelMap editor](./docs/GUIDE.md), which currently requires
   a source checkout. Copy the editor's data into `data/` and public files into
   `media/`. Run `docker compose up -d --force-recreate` after edits. Only put
   public media in `media/` because Nginx serves it directly. For a separate
   media host, set `VITE_CDN_PATH` in `.env`.

### Update or roll back

Back up your data and read the [release notes](https://github.com/thisispivi/TravelMap/releases)
before updating. Run `docker compose pull` then `docker compose up -d` in the
same directory. Keep your settings and storage. To pin a version, set
`IMAGE_TAG=v3.0.1` in `.env`. To roll back, select an earlier image tag and
repeat both commands.

## Credits

Made by [Andrea Piras (Pivi)](https://linktree.pivi.dev/) · [GitHub](https://github.com/thisispivi)

- Country flags are from [Twemoji](https://github.com/jdecked/twemoji) (v17.0.3),
  © Twitter, Inc and other contributors, licensed under
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Only their file
  names were changed.
- Country borders are from [Natural Earth](https://www.naturalearthdata.com/)
  (public domain), via the 1:50m TopoJSON of
  [world-atlas](https://github.com/topojson/world-atlas).
- The editor's UNESCO checklist uses the site names and countries of the
  [World Heritage List](https://data.unesco.org/explore/dataset/whc001) from
  UNESCO DataHub, licensed under
  [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). HTML markup
  was removed and the sites were grouped by country.
- The editor's city search uses
  [all-the-cities](https://github.com/zeke/all-the-cities), built from
  [GeoNames](https://www.geonames.org/) data licensed under
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Time zones are resolved with [tz-lookup](https://github.com/darkskyapp/tz-lookup-oss).
- The map is rendered with [MapLibre GL JS](https://maplibre.org/).
- The public build includes library notices in `third-party-licenses.md`.
- Icons are from [Lucide](https://lucide.dev/), licensed under the
  [ISC License](https://lucide.dev/license).
- The interface font is [Google Sans Flex](https://fonts.google.com/specimen/Google+Sans+Flex),
  served locally by both apps under the
  [SIL Open Font License](https://openfontlicense.org/).
- Airline and transport company logos you add to `data/` remain the
  trademarks of their owners.

## License

[MIT](./LICENSE). Country flags keep their own CC BY 4.0 license and the
UNESCO site list its CC BY-SA 4.0 license, as [Credits](#credits) describes.
