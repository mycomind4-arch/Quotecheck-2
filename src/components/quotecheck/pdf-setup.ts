import { GlobalWorkerOptions } from "pdfjs-dist/legacy/build/pdf.mjs";
import "@/styles/pdfjs-viewer.css";

// Self-hosted PDF.js worker. This file must be version-matched to pdfjs-dist.
GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs";
