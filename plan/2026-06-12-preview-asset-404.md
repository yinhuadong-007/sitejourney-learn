# Preview asset 404 fix

## Problem

Opening a generated site in the editor logs:

- `GET /site/script.js 404`
- `GET /site/styles.css 404`

The generated `index.html` references `styles.css` and `script.js` as local files, but the editor renders only the HTML through iframe `srcDoc`. The browser resolves those relative URLs against the editor route instead of the stored site files.

## Plan

1. Add a regression check that visits a generated site and fails if the editor emits 404s for `/site/styles.css` or `/site/script.js`.
2. Centralize preview document composition so `index.html` is rendered together with stored `styles.css` and `script.js`.
3. Use the composed preview document for both embedded and fullscreen editor iframes.
4. Run lint, typecheck, and the focused Playwright coverage.
