# Run Tracker

A small, local-first dashboard for internal team runs. It keeps the useful parts of a sprint control room—deadline, must-have progress, owner load, workflow lanes, and task status—without needing a server, account, database, or spreadsheet.

The reusable code is available under the [MIT License](LICENSE). Each run is designed for private/internal use: the page makes no network requests and includes no telemetry or third-party assets. Progress is stored in the browser's `localStorage`; exported JSON files can contain sensitive project details, so treat them as internal documents.

## Install in another project

From the other project's root, run:

```sh
npx --yes degit Itamar-Avitan/earbetter-sprint tools/run-tracker
```

`degit` is used only to copy the files. The installed tracker has no runtime dependencies. If this repository is renamed or moved, update the GitHub path in that command.

Codex one-line setup (run it from the project you want to add the tracker to):

```sh
codex exec 'Install https://github.com/Itamar-Avitan/earbetter-sprint into tools/run-tracker using npx degit, rewrite only tools/run-tracker/tracker-data.js for this project title, deadline, owners, workflows, and tasks, keep all run data local and private, run node --test tools/run-tracker/tests/tracker-core.test.cjs, and tell me how to open the tracker.'
```

## Use it

1. Edit `tracker-data.js`. The example data shows every supported field.
2. Double-click `index.html` or open it from your file manager.
3. Select a task to cycle `Todo → WIP → Done`.
4. Use **Show details** to reveal all task notes. A right-click reveals one card's notes.
5. Use **Export JSON** before changing computers, browsers, or clearing site data.

The tracker works directly from `file://`; a local web server is not required. Browser storage behavior for local files varies, so the footer explicitly warns when persistence is unavailable. Export remains the safest backup.

## Configure a run

All project data lives in `tracker-data.js`:

- `project`: title, subtitle, optional ISO deadline, labels, and accent color.
- `owners`: stable IDs, display names, and roles.
- `workflows`: stable IDs, lane labels, and six-digit hex colors.
- `tasks`: stable IDs, title, owner IDs, workflow, priority, status, timing label, and details.

Keep IDs stable after work starts; saved status is matched by task ID. Change `storageKey` for each copied tracker so different projects cannot share browser progress accidentally.

Valid task statuses are `Todo`, `WIP`, and `Done`. Valid priorities are `MUST`, `NICE`, and `EXTRA`. Invalid or duplicated references are shown as a readable configuration error instead of silently dropping work.

Imported JSON becomes a local browser override. **Reset local data** clears that override and all saved progress, then returns to `tracker-data.js`. If edits to `tracker-data.js` do not appear after an import, export anything you need and reset the local data.

## Import and export

**Export JSON** downloads the current configuration and status overrides together. **Import JSON** accepts either:

- a complete export from this tracker; or
- a raw configuration object with the same shape as `RUN_TRACKER_CONFIG`.

Importing and resetting never change files on disk. Reset asks for confirmation before clearing browser data. Generated export filenames are ignored by this repository's `.gitignore` to reduce accidental disclosure.

## Files

- `index.html` — the complete interface and browser behavior.
- `tracker-data.js` — the only file normally edited for a new run.
- `tracker-core.js` — dependency-free validation and snapshot logic.
- `tests/tracker-core.test.cjs` — Node's built-in test suite.

## Validate changes

Node.js is needed only for validation, not to use the dashboard:

```sh
node --check tracker-core.js
node --check tracker-data.js
node --test tests/tracker-core.test.cjs
```

No hosted sync adapter is included. If a team later adds Google Sheets, Apps Script, or another remote store, keep it opt-in, document what leaves the device, and never commit private URLs or credentials.
