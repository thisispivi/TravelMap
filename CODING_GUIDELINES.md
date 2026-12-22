# Coding Guidelines

The rules a tool cannot check. Lint, Prettier, TypeScript and knip enforce the
rest (`pnpm check`); when they and this file disagree, fix one of them in the
same pull request. Existing code that breaks a rule is a bug to fix when you
are in the file, not a precedent.

## Principles

- Write the least code that works. No interface for one implementation, no
  option nobody sets, no abstraction for a use case that is not here yet.
- Use the platform first: the standard library, a browser feature, an installed
  package (`remeda` for collections), then new code. A new dependency must
  remove more code than it adds.
- Comments say why, never what. Only exported declarations need a JSDoc block,
  and it says what the signature cannot: what a boundary rejects, what a
  failure leaves behind. No `//` comments (lint).
- An array index may miss: `packages/core` compiles with
  `noUncheckedIndexedAccess`. The apps do not yet; write new code as if they did.
- One home per fact. A vocabulary the dataset owns (transport modes, operators)
  is derived from its schema, never retyped.

## Layout

```
apps/travel-map/         the public site (React, Vite, SCSS)
apps/travel-map-editor/  the authoring tool; runs only on its dev server
packages/core/           @travelmap/core: domain classes, Zod schemas, buildWorld
packages/ui/             @travelmap/ui: shared components, styles, i18n, map, Vite preset
data/                    the author's dataset (git-ignored in a fork)
```

- Pure domain logic goes in `packages/core`; React and DOM code both apps use
  goes in `packages/ui`; everything else stays in its app.
- Inside an app: `app → features → shared → data`. A feature never imports
  another feature; shared code moves down. Lint enforces the direction.
- A module goes in `shared/` only once `app/` or two features import it;
  until then it lives in the feature that uses it.
- One component per folder with its stylesheet (`Marker/Marker.tsx`,
  `Marker/Marker.scss`). A companion module is `<Owner>.<role>.ts(x)`
  (`StatsPage.parts.tsx`). No barrels, no `utils.ts`/`helpers.ts`/`types.ts`;
  a package's one entry point (`packages/core/src/index.ts`) is the exception.
- Routing is a persistent map shell: side panels are routes with
  `element: null` read by `useAppLocation`; full pages are lazy route elements.

## Data and trust boundaries

- There is no backend. The dataset is bundled at build time; `buildWorld` is
  its trust boundary in both apps and the only place raw JSON becomes domain
  objects. The site's build also validates each document, to decide what ships.
- Other boundaries, each parsed once with Zod: lazily loaded photo manifests
  (`data/photos.ts`), route params, router history state, `localStorage`,
  environment values (`shared/lib/env.ts`), and every editor middleware
  request. Infer types from schemas; never `as` external data.
- Object schemas are strict (`z.strictObject`). Accept states the data is
  really in (a video waiting for its YouTube id), reject what cannot happen.
  Only boundaries that legitimately carry extra keys use `z.object`: the
  environment, `localStorage`, router history state, route params and query
  strings.
- Malformed configuration stops the build or dev server, naming the variable.
- Validation is not authorization: editor write endpoints also check the
  request is loopback with a same-origin `Origin`, and that the path stays
  inside `data/` or `media/`.
- Identify cities by `id`; `name` is for display only.
- Every import format goes through the same date and place parsing.

## Saving in the editor

- After a save, the baseline is the value the server stored, never the draft.
- After an `await`, read the dataset again before writing.
- A delayed save finishes when its screen closes.
- A validation fix uses the same functions as the editor's own actions.

## What the public site may ship

The build decides what is public; hiding something in the UI does not.

- A trip ships only once it has ended (`vite/publishedDataset.ts`), and so do
  the cities and albums only it refers to: a file name can give a plan away.
  Read the dataset from `virtual:dataset`, never with a glob over `data/`.
  A document the build cannot read stops it. `VITE_SHOW_FUTURE_TRIPS` previews
  unfinished trips on the dev server only.
- A photo manifest ships only the allowlisted public fields of finished
  entries (`vite/photoIndex.ts`). Unfinished entries ship as `null`, so a
  visit's photo positions stay stable; the count of unfinished photos per
  visit is therefore visible, which is accepted.
- Secrets never take a `VITE_` prefix.

## React

- Named function components, named exports, explicit `ReactNode` return.
  Conditional rendering with ternaries (lint).
- State lives at the narrowest scope: local, lifted, one of the three narrow
  contexts (`MapInteraction`, `Panel`, `AppRoute`), or the URL for anything
  that should survive a reload. No global store.
- Do not copy derivable values into state, and do not use an effect for what a
  handler does. React Compiler memoizes; add `useMemo` only for a measured
  expensive value.
- Logic that does not touch React lives in the feature's `lib/` with tests;
  components render.

## Styling

- BEM for every authored class: `.block`, `.block__element`,
  `.block--modifier`; a modifier never replaces its base class; no generic
  `.active` or `.container`.
- `rem`, not `px`. Colours and shadows come from the tokens in
  `packages/ui/src/styles`; one rule serves both themes, so no `--dark`
  modifiers.
- Panels use `m.panel()`, content cards `m.pass-card()`, floating controls
  `m.glass()`, controls on a photo `m.over-media()`. Never hand-roll a
  `backdrop-filter`.
- Reduced motion is handled once in `_global.scss` and by `MotionConfig`; add a
  local carve-out only for JS-driven animation.

## Accessibility

- A native `<button type="button">` for anything clickable.
- Icon-only controls have an `aria-label`; decorative icons `aria-hidden`.
- Overlays take `role="dialog"`, close on Escape and return focus.
- `outline: none` always comes with a visible focus style.
- Alt text comes from the data (`photo.alt ?? ""`). A photo that is a button
  also needs a name when it has none: "Open photo 3".
- Every screen has one `<main>` and one `PageHeading`, which also sets the
  browser title and takes focus after a navigation.

## Errors

- Authored data fails loudly in `buildWorld`, naming the document.
- Never swallow an error silently. Users see translated messages through
  `EmptyState`, never a stack trace.
- Editor middleware answers through `sendError`: a `RequestError` or schema
  failure keeps its message as a 4xx, anything else is logged and becomes a
  generic 500.

## Performance

- Measure before optimizing. Route-level pages are lazy; keep heavy
  dependencies out of the entry chunk (`vite.config.ts` groups them).
- Photos load with `loading="lazy"`; manifests load per album.

## Testing

- Vitest, colocated (`Trip.ts` → `Trip.test.ts`). Name the behaviour.
- Priority: core schemas, `buildWorld` and dates; editor parsers and paths;
  `lib/` functions; components with real interaction (Testing Library,
  `getByRole`).
- A bug fixed that inspection would have missed gets a regression test.

## Known gaps

- The 1.5 MB country borders ship inside the map chunk. They are needed for the
  first paint and already emitted as `JSON.parse`, so fetching them separately
  would not show the map sooner (measured 2026-12-03). Switching to the 110m
  borders is a design trade-off, not a cleanup.
