import { cp, mkdir } from 'node:fs/promises';

await mkdir(new URL('../vendor/', import.meta.url), { recursive: true });
await cp(
  new URL('../node_modules/pdf-lib/dist/pdf-lib.min.js', import.meta.url),
  new URL('../vendor/pdf-lib.min.js', import.meta.url),
);
await cp(
  new URL('../node_modules/pdfjs-dist/build/pdf.min.mjs', import.meta.url),
  new URL('../vendor/pdf.min.mjs', import.meta.url),
);
await cp(
  new URL('../node_modules/pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url),
  new URL('../vendor/pdf.worker.min.mjs', import.meta.url),
);
console.log('Bundled pdf-lib for offline browser use.');
