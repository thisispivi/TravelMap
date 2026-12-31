# TravelMap user guide

How to run TravelMap, fill it with your own travels, host your photos, and put
the site online. This guide covers using the tool and assumes nothing about how
it is built.

- [1. First-time setup](#1-first-time-setup)
- [2. Running it](#2-running-it)
- [3. Where your content lives](#3-where-your-content-lives)
- [4. Adding places](#4-adding-places)
- [5. Creating a trip](#5-creating-a-trip)
- [6. Adding photos](#6-adding-photos)
- [7. Choosing where photos are served from](#7-choosing-where-photos-are-served-from)
- [8. Transport companies and logos](#8-transport-companies-and-logos)
- [9. Site settings](#9-site-settings)
- [10. Fixing validation problems](#10-fixing-validation-problems)
- [11. Backups](#11-backups)
- [12. Running the finished site with Docker](#12-running-the-finished-site-with-docker)
- [13. Publishing to GitHub Pages](#13-publishing-to-github-pages)
- [14. Command reference](#14-command-reference)

## 1. First-time setup

You need Node 26+ and pnpm 12.21+. Video thumbnails also need ffmpeg.

```bash
pnpm install
cp .env.example .env
```

That is all the setup the website and the editor need. Photo processing has its
own one-time setup, covered in [section 6](#6-adding-photos).

## 2. Running it

There are two applications. Start both:

```bash
pnpm dev
```

| Address                 | What it is                             |
| ----------------------- | -------------------------------------- |
| <http://localhost:5173> | The site, which is what visitors see   |
| <http://localhost:5174> | The editor, where you add your content |

Both listen on this computer only. To open the site from a phone on the same
network, run `pnpm --filter travel-map dev:lan` instead; it serves your
unfinished data and local media to every device on that network.

To start only the editor:

```bash
pnpm editor
```

The editor writes directly to your content files and autosaves about a second
after you stop typing. There is no save button and no publish step; the site
picks up the changes when you reload it. The top bar shows the save state, from
"Saving shortly" to "Up to date", on every screen of the editor.

You also move around with that top bar: **Home** for the dashboard, then
**Trips**, **Places**, **Companies**, and **Settings**. On a phone it sits at
the bottom of the screen.

> Do not hand-edit files under `data/` while the editor is open. The editor
> holds the file in memory and will write its own copy back over yours. Close
> the editor first, or make the change through the editor.

## 3. Where your content lives

Everything you author lives in one folder:

```text
data/
├── site.config.json          Global settings
├── cities/
│   └── IT/                   A country, by its two-letter code
│       └── Rome/Rome.json    A city in it
├── trips/
│   └── rome-trip-2026.json   One trip
├── photos/
│   └── Italy/Rome/tr_150826_180826.json   Photo list for one stay
└── logos/
    └── Ryanair.svg           Transport company logos
```

`data/` and `media/` are not stored in git. They stay on your machine, and a
fresh clone of the repository starts empty. Your photos and logos exist only on
your disk (and on your CDN, if you use one), so keep your own backup of them;
see [section 11](#11-backups).

## 4. Adding places

You do not write country files. Every country on the world map is built into
the app under its two-letter ISO code (`IT`, `JP`, `GB`), with its name,
continent, currency, map colour and passport stamp. A few disputed territories
without an ISO code use an `X` code, such as `XK` for Kosovo. A city names its
country by that code, and the editor fills it in for you.

To add a city, open a trip and click **Add place**. You can either:

- search a worldwide city database by name, or
- paste a Google Maps link and let the editor read the coordinates out of it
  (short `goo.gl` links work too).

Coordinates and time zone come from the database. Population is optional and
only affects how prominently the map labels the city.

To find a place you already have, use the **Places** card on the editor home
page. Its search box is fuzzy and ignores filler words, so `the city of rome`,
`roma` and even the typo `rme` all find Rome. It also matches on country, so
`japan` lists every Japanese city.

### Choosing a city's Places background

Open **Places**, choose the city, then go to **Background images**. The editor
shows every photo manifest attached to a stay in that city. Click a thumbnail
to make it the city's card background in the public **Places** tab, then save
the city.

The order matters: the first image is the Places background, the second is used
for the city's second visit, and so on. When there are more visits than images,
the list starts again from the first image. You can edit that order directly
under **Image order (advanced)**. If the city has no attached gallery, enter a
CDN-relative full-size image path there instead.

## 5. Creating a trip

1. On the editor home page, click **New trip**.
2. Give it a title, say where you started from, and enter the day you left.
3. Answer one question until the trip is done: **What happened next?**

A trip is made of three kinds of piece:

| Piece        | What it means                                                   | Example                                    |
| ------------ | --------------------------------------------------------------- | ------------------------------------------ |
| **Travel**   | Getting somewhere, in one or more rides                         | Cagliari → Bergamo → Bucharest (2 flights) |
| **Stay**     | Where you slept, and for how many nights                        | Slept in Bucharest · Nights 1–4            |
| **Day trip** | Out and back to your stay on one day, with any number of places | Bucharest → Sinaia → Brașov → Bran → back  |

After each step the editor offers only the steps that can follow:

- After travelling: **I slept in …** (type the nights), **Keep travelling**, or
  **Go back home**.
- After a stay: **Travel from … to …** or **Go back home**.
- Inside a stay: **Add a day trip**, then **Add another place to this day trip**.
  The editor adds the ride back to your stay for you.

A connecting airport or a station change is another ride in the same journey.
The site shows it as a change and never as a place you visited. If you did get
out and look around a place on the way, open that ride and tick **I stopped
and looked around here**.

Click any ride to fill in its details: how you travelled, departure and arrival
in local time (the editor shows which time zone), distance, duration, airline
and flight number. If you leave distance or duration empty, the site shows an
estimate marked "about".

A stay in a country with one of the Wonders of the World (the Colosseum in
Italy, Petra in Jordan, and so on) shows a **Wonder of the World** checkbox.
Tick it if you saw the wonder during that stay; the statistics page only counts
the wonders you tick, never a visit to the city alone.

### Future trips

A trip ships with the site only once it has ended: a build leaves out every
trip whose last day is today or later, so a trip you are on, or one you plan,
never tells visitors where you are or that you are away. It appears with the
first build after you are back. To list cities you plan to visit, add them to
`futureCityIds` in the site settings; they show under **Places → Future**
without any dates.

To preview planned and ongoing trips on the dev server, set
`VITE_SHOW_FUTURE_TRIPS="true"` in `.env`. It has no effect
on a build.

## 6. Adding photos

### Uploading from the editor

1. Open the trip and find the stay (or the place on a day trip) the photos
   belong to.
2. Click **Upload photos**.
3. Choose **This computer** or **Bunny CDN**, then drop the photos and videos
   in. Each file shows its own progress bar.

The editor resizes every photo into a full-size and a thumbnail WEBP, stores
them, and adds them to that visit's gallery. Videos need
[ffmpeg](https://ffmpeg.org/) installed. They get a thumbnail, and you add the
YouTube id afterwards with **Import…**.

To upload to Bunny CDN, put these in `.env`. Only the
editor's server reads them, and they never reach a browser:

```bash
CDN_STORAGE_ZONE_NAME="your-zone"
CDN_STORAGE_ZONE_REGION=""
CDN_STORAGE_ZONE_API_KEY="your-storage-api-key"
CDN_BASE_STORAGE_PATH="Travels"
```

## 7. Choosing where photos are served from

Photos can come from your own machine or from BunnyCDN. One setting in
`.env` decides which:

```bash
# Serve from your own media/ folder
VITE_CDN_PATH="/media"

# Or serve from BunnyCDN
VITE_CDN_PATH="https://your-zone.b-cdn.net/TravelMap"
```

Restart `pnpm dev` after changing it.

The site treats both the same way, so you can switch back and forth. If you
want a path prefix other than `/Travels` inside `media/`, change **Media root**
in the editor's Settings screen _before_ processing photos, because it is
written into the photo lists as they are created.

## 8. Transport companies and logos

Airlines and ferry, bus and taxi companies are defined once and reused by every
trip.

1. In the editor, open **Companies**.
2. Add the operator with an **id**, a display **name**, its **type**, and a
   **logo**.
3. In a trip, pick the operator from the dropdown on a ride of that type.

The type decides which rides offer the company and where it is listed on the
statistics page. A company with no type is offered on every ride and listed by
the rides it ran.

Your trips store the **id**, and it must match exactly. Use lowercase with
underscores, like `ryanair` or `ita_airways`. If a company shows up on the
statistics page as a raw id with no logo, the id on the leg does not match the
id in Companies.

Logos are stored in `data/logos/`, and uploading one through the editor puts it
there for you. They are bundled into the site automatically, so publishing them
needs no extra step.

## 9. Site settings

The editor's **Settings** screen holds every global setting, one page per group:

| Setting                                | What it does                                                                                                     |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Site name, domain, description, author | Page title, search metadata, and the custom domain used when publishing                                          |
| Offer kiosk mode                       | Off by default. When on, the site's Settings page gets a Kiosk mode section for running the site on a display    |
| Locales                                | Extra languages you can write translated names in                                                                |
| Home city                              | Your own city, shown with its own marker                                                                         |
| Nationality                            | Colours the passport page's cover like your own passport. Without one, the home city's country is used           |
| Lived cities                           | Places you have lived. Like layovers, these are kept out of visited places and statistics, as their own category |
| Future cities                          | Places to show as planned even without a trip for them yet                                                       |
| Media root                             | The path prefix written into new photo lists (default `/Travels`)                                                |
| Map defaults                           | Starting zoom and centre, and how close the map zooms on a chosen city                                           |
| UNESCO sites                           | Site names for each country you have places in, shown in statistics                                              |

## 10. Fixing validation problems

The editor checks your content continuously. Every trip shows a badge, and the
**Validation** tab at the bottom of a trip lists the details, with a one-click
fix where one exists.

There are three levels:

| Level          | Meaning                                                             |
| -------------- | ------------------------------------------------------------------- |
| **Blocking**   | Wrong, for example a ride that arrives before it leaves. Fix these. |
| **Warning**    | Worth fixing, but the site still works.                             |
| **Suggestion** | Cosmetic or informational.                                          |

The most common warning is **"The journey before X ends in Y"**: the last ride
of a journey does not arrive where the next stay is. Use the one-click fix, or
open the ride and change where it was going.

## 11. Backups

Because `data/` is not in git, the editor keeps its own backups. Every risky
action writes a full snapshot to `.data-snapshots/`. The editor keeps the
last 30 automatic backups and all manual backups.

Open **Settings → Backups** to take one by hand or restore an earlier one.
Snapshots cover everything you have authored (trips, cities, countries,
settings, photo lists) but not the image files themselves.

**Download everything as a zip** saves the whole `data/` folder, transport
logos included, as one file you can keep somewhere else. It still leaves out
the photos, so keep your own copy of `media/` and your original photos.

## 12. Running the finished site with Docker

To run the built site on your own machine or server:

```bash
docker compose up --build
```

The site is then at <http://localhost:8080>, with your photos served from
`media/`.

`media/` is mounted live. Drop in a new or replacement photo and reload.
The development server and Docker revalidate `/media/` on each visit.
If you use an external CDN, configure it to revalidate paths you reuse and
purge cached copies after replacing a file. Browsers can still have copies
cached under the previous policy. Use hashed filenames for an immediate
change in that case.

Changing trips, cities or settings requires rebuilding the site because
that content is compiled into it.

```bash
docker compose up --build
```

## 13. Publishing to GitHub Pages

```bash
pnpm deploy:pages
```

This builds the site and pushes it to the `gh-pages` branch. The custom domain
comes from the **domain** field in Settings.

Only a released version can be published, so the site always matches a tag:

1. Raise `version` in `apps/travel-map/package.json` in the same pull request
   as your change, and merge it into `main`.
2. Wait for the CI and Release workflows. Release tags the version and creates
   the GitHub release once CI passes.
3. Run `git switch main` and `git pull`, then `pnpm deploy:pages`. It stops,
   saying why, unless `main` is clean, matches GitHub, and its version is
   released.

**In a fork**, GitHub turns workflows off. Open the **Actions** tab and enable
them before your first release. New trips in `data/` are not in git, so they
need no new version: run `pnpm deploy:pages` again.

### Going back to an earlier version

`gh-pages` keeps no history, so there is nothing to switch back to there.
Publish the old code as a new version:

1. Undo the change with `git revert <commit>` on a branch.
2. Raise `version` again; a version that already has a tag is not released
   twice.
3. Merge it, wait for the release, and run `pnpm deploy:pages`.

If the content is what went wrong, restore a snapshot in the editor
(**Settings → Backups**) and publish again. No new version is needed.

The site's Settings page shows which build is live, such as
`v1.0.0 · abc1234 · 1 Nov 2026`. The build fills in the commit and date. A Docker
build has no git history, so its line leaves the commit out.

Before publishing, decide where photos should come from. GitHub Pages serves
only the site, so `VITE_CDN_PATH` must point at BunnyCDN (or another host). A
`/media` path has nothing behind it there.

## 14. Command reference

Run these from the repository root unless noted.

| Command                            | What it does                                               |
| ---------------------------------- | ---------------------------------------------------------- |
| `pnpm install`                     | Install everything (first time, and after pulling changes) |
| `pnpm dev`                         | Start the site and the editor together                     |
| `pnpm editor`                      | Start only the editor                                      |
| `pnpm build`                       | Build the production site into `apps/travel-map/dist`      |
| `pnpm check`                       | Verify the code is healthy; run before committing          |
| `pnpm --filter travel-map preview` | Preview the built site locally                             |
| `pnpm deploy:pages`                | Publish to GitHub Pages                                    |
| `docker compose up --build`        | Run the built site plus your photos                        |

## Registry deployment

Follow the [GHCR installation and rollback instructions](../README.md#install-from-ghcr) for prebuilt images.

## Maintaining registry releases

Use Arcane's digest checks on `latest` and open release notes from the
GitHub source label.

After CI passes on main, Release publishes both architectures and attaches the
install files from the tagged commit. Actions needs write access to contents
and packages. Grant the repository write access to any existing package. For
anonymous pulls, make the package public in GitHub Package settings.

If publishing stops partway through, rerun **all jobs** on the original
Release run. The same tag must still point to that commit. The workflow skips
existing files and reuses a published commit image.
