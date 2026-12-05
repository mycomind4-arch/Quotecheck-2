# Third-party notices

QuoteCheck 2 incorporates or depends on the following open-source projects. Their licenses remain with the respective projects.

## Lector

- Package: `@anaralabs/lector`
- Source: https://github.com/anaralabs/lector
- License: MIT
- Copyright: Anara (2024)

Lector provides the PDF rendering, page virtualization, text layer, search, and highlight primitives used by the in-app document viewer.

## React PDF Renderer

- Package: `@react-pdf/renderer`
- Source: https://github.com/diegomura/react-pdf
- License: MIT
- Copyright: Diego Muracciole and contributors

React PDF Renderer is used to create downloadable QuoteCheck investigation reports in the browser.

## PDF.js

- Package: `pdfjs-dist`
- Source: https://github.com/mozilla/pdf.js
- License: Apache License 2.0
- Copyright: Mozilla and contributors

PDF.js powers PDF parsing and rendering. Version-matched worker and auxiliary assets are self-hosted under `public/pdfjs`.

## Tesseract.js

- Package: `tesseract.js`
- Source: https://github.com/naptha/tesseract.js
- License: Apache License 2.0
- Copyright: Tesseract.js contributors

Tesseract.js performs local OCR for scanned quote pages. Its worker, WASM files, and English trained data are self-hosted. The runtime assets are synchronized from the original QuoteCheck repository at a pinned commit and verified by SHA-256 during install.
