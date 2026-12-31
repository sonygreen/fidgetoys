# Fidget toys

The toy library for the Fidget desktop app. The app reads `catalog.json` here and picks up new and changed toys by itself.

To change a toy: edit its file in `toys/`, raise its `v` in `catalog.json`, and set `sha` to the file's SHA-256.
To add one: put a self-contained `.html` file in `toys/` and add an entry with a new `id` (lowercase letters, digits, hyphens). Never change an existing `id`: saved settings and presets are tied to it.

Rules for toys: one file, no outside requests, see-through background, a `<meta name="fidget" content="panel height">` tag, and nothing moves by itself.
