# Paperdesk local PDF workspace

A self-contained, browser-based PDF tool interface inspired by the clarity of modern PDF-tool websites. It does not use a CDN, an account, analytics, or a remote processing service.

## Run locally

From this folder, run:

```powershell
node .\server.mjs
```

Or double-click `start-paperdesk.cmd`. Do not open `index.html` directly: PDF compression and PDF-to-image need the local server URL to load their offline browser modules.

Then open <http://127.0.0.1:4173>. To choose a different port:

```powershell
$env:PORT=8080; node .\server.mjs
```

## What works now

All tools work locally: Image to PDF (JPG, PNG, and WebP), Merge PDF, Extract pages, Organize/reorder/rotate pages, Compress PDF, Watermark PDF, Page numbers, and PDF to PNG images. No selected file leaves the browser.

Compression creates a smaller, image-based PDF. It preserves the visual pages but intentionally removes selectable text, form fields, links, and searchability.

`pdf-lib` is bundled in `vendor/` for browser use, so the tool keeps working after you disconnect from the internet. Developers who change the dependency can run `npm install` and `npm run bundle:vendor` to refresh that local bundle.
