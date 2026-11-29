# Zettelium Plugins

JavaScript plugins for Zettelium (Android, web, desktop). A plugin is a single `.js` file: copy
it into the `plugins/` subfolder of a notes repository, then run it from ⋮ > Plugins. Names and
labels are bilingual (English by default, French when the app is set to French).

The full contract (choices, selection, display, localized texts) is described in
[`CLAUDE.md`](CLAUDE.md) (in French).

## Example plugins

### `plugins/barcodes.js` - Barcodes / Code-barres

Shows the **selected** text as a machine-readable code, without modifying the note. After picking
the plugin, a choice is offered:

- **QR code**: UTF-8 text, error correction level M, versions 1 to 40.
- **Code 128**: ASCII only, code sets A/B/C with automatic switching.
- **EAN-13**: 12 digits (check digit computed) or 13 (check digit verified), with the 3 guard
  bars (start, middle, end) drawn longer than the others.

Tapping the image shows it fullscreen (in landscape, a barcode stretches across the whole width).
No dependency: the encoders are embedded in the file.

### `plugins/todays-date.js` - Today's date / Date du jour

Inserts a txt2tags heading with today's date in ISO format (for example `== 2026-10-08 ==`) at
the cursor, then moves the cursor right after it. Also works as a smoke test to check that a
plugin runs in a repository.

### `plugins/reference-template.js` - References template / Modèle Références

Inserts at the cursor a "Références" note template (title, `%EOF` footer, `#tag`, "Voir également :"
list) with a fresh Zettelkasten id built from the current local time (`id20261015x224331` format),
then puts the cursor on the first list item.

### `plugins/abc-music.js` - ABC music / Partition ABC

Shows an [ABC notation](https://abcnotation.com/) tune as a score and plays it. Select the tune,
or just put the cursor inside it (a block starting with `X:`, ending at the first blank line or
code fence). A choice is offered: score only, score + guitar tablature, or score + mandolin / violin tablature.
The same three modes can also be switched from a dropdown in the page once the score is open.
The page has Play / Pause / Stop buttons, a tempo slider and highlights the note
being played. Scores are drawn by [abcjs](https://www.abcjs.net/) (MIT, embedded in the file, which
is why it is about 540 KB); sound comes from a small built-in synthesizer, so nothing is
downloaded. On desktop the page opens in the system browser.
The file is generated: edit `tools/abc-music.template.js` and run `tools/build-abc-music.py`.
Nothing in `tools/` has to be copied: only the files of `plugins/` are plugins.

### `plugins/derived-note.js` - New derived note / Créer une note dérivée

Opens "New note" pre-filled from the current note name: from `maison.bricolage.plomberie` it
proposes `maison.bricolage.plomberie01`, with `plomberie01` selected so typing replaces it. The
note is created next to the current one. Works on desktop, Android and web.

## Installation

1. Create a `plugins/` folder at the root of the notes repository if it does not exist.
2. Copy the `.js` file(s) into it.
3. In a note: ⋮ > Plugins, then pick the plugin.

To share plugins across all repositories, designate a source repository in
Settings > Plugins.

On Android and web, the gear icon in the Plugins list lets you uncheck plugins to hide them
without deleting them.
