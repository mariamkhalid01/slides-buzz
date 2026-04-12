import * as pdfjsLib from "pdfjs-dist";

pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;

export async function renderPdfPage(
  pdfSource: string | ArrayBuffer,
  pageNumber: number,
  canvas: HTMLCanvasElement,
  maxWidth = 800
): Promise<void> {
  const pdf = await pdfjsLib.getDocument(pdfSource).promise;
  const page = await pdf.getPage(pageNumber);
  const viewport = page.getViewport({ scale: 1 });
  const scale = maxWidth / viewport.width;
  const scaledViewport = page.getViewport({ scale });

  canvas.height = scaledViewport.height;
  canvas.width = scaledViewport.width;

  const ctx = canvas.getContext("2d")!;
  await page.render({ canvasContext: ctx, viewport: scaledViewport }).promise;
}

export async function getPdfPageCount(pdfSource: string | ArrayBuffer): Promise<number> {
  const pdf = await pdfjsLib.getDocument(pdfSource).promise;
  return pdf.numPages;
}
