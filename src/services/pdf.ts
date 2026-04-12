import * as pdfjsLib from "pdfjs-dist";

pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;

const pdfCache = new Map<string, pdfjsLib.PDFDocumentProxy>();

export async function getPdfDocument(pdfSource: string | ArrayBuffer): Promise<pdfjsLib.PDFDocumentProxy> {
  const cacheKey = typeof pdfSource === "string" ? pdfSource : "buffer_" + pdfSource.byteLength;
  
  if (pdfCache.has(cacheKey)) {
    return pdfCache.get(cacheKey)!;
  }

  const pdf = await pdfjsLib.getDocument(pdfSource).promise;
  pdfCache.set(cacheKey, pdf);
  return pdf;
}

export async function renderPdfPage(
  pdfSource: string | ArrayBuffer,
  pageNumber: number,
  canvas: HTMLCanvasElement,
  maxWidth = 1200
): Promise<void> {
  const pdf = await getPdfDocument(pdfSource);
  const page = await pdf.getPage(pageNumber);
  
  // High quality rendering
  const viewport = page.getViewport({ scale: 2 }); 
  const scale = maxWidth / viewport.width;
  const scaledViewport = page.getViewport({ scale: 2 * scale });

  canvas.height = scaledViewport.height;
  canvas.width = scaledViewport.width;

  const ctx = canvas.getContext("2d", { alpha: false })!;
  
  // Optional: Add image smoothing
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  await page.render({ 
    canvasContext: ctx, 
    viewport: scaledViewport,
    intent: 'display'
  }).promise;
}

export async function getPdfPageCount(pdfSource: string | ArrayBuffer): Promise<number> {
  const pdf = await getPdfDocument(pdfSource);
  return pdf.numPages;
}

export function clearPdfCache() {
  pdfCache.clear();
}
