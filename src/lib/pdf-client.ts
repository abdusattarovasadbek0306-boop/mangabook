"use client";

const MAX_SINGLE_IMAGE_BYTES = 2.4 * 1024 * 1024;
const TARGET_PDF_WIDTH = 1200;
const MAX_PDF_SCALE = 2.0;
const MAX_IMAGE_WIDTH = 1600;

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mime: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mime, quality);
  });
}

async function encodeCanvasToFile(
  canvas: HTMLCanvasElement,
  baseName: string,
  quality = 0.85
): Promise<File> {
  let blob = await canvasToBlob(canvas, "image/webp", quality);
  let ext = "webp";
  let mime = "image/webp";

  if (!blob || blob.type !== "image/webp") {
    blob = await canvasToBlob(canvas, "image/jpeg", quality);
    ext = "jpg";
    mime = "image/jpeg";
  }

  if (!blob) {
    throw new Error("Sahifani rasmga o'girishda xatolik yuz berdi");
  }

  // If still larger than 2.4 MB, re-encode with lower quality
  if (blob.size > MAX_SINGLE_IMAGE_BYTES) {
    const smaller = await canvasToBlob(canvas, mime, 0.68);
    if (smaller && smaller.size < blob.size) {
      blob = smaller;
    }
  }

  return new File([blob], `${baseName}.${ext}`, { type: mime });
}

export function isPdfFile(file: File): boolean {
  return (
    file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")
  );
}

export function isImageFile(file: File): boolean {
  if (file.type.startsWith("image/")) return true;
  return /\.(jpe?g|png|webp|gif|avif)$/i.test(file.name);
}

/**
 * Renders every page of a PDF file into optimized WebP/JPEG images in the browser.
 */
export async function convertPdfToImages(
  pdfFile: File,
  onProgress?: (current: number, total: number) => void,
  startIndex = 1
): Promise<File[]> {
  const pdfjsLib = await import("pdfjs-dist");
  pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

  const arrayBuffer = await pdfFile.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) });
  const pdf = await loadingTask.promise;

  const totalPages = pdf.numPages;
  if (totalPages === 0) {
    throw new Error("PDF faylda sahifalar topilmadi");
  }

  const images: File[] = [];

  for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
    onProgress?.(pageNum, totalPages);

    const page = await pdf.getPage(pageNum);
    const baseViewport = page.getViewport({ scale: 1 });
    const desiredScale = Math.min(
      MAX_PDF_SCALE,
      Math.max(1, TARGET_PDF_WIDTH / Math.max(baseViewport.width, 1))
    );
    const viewport = page.getViewport({ scale: desiredScale });

    const canvas = document.createElement("canvas");
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);

    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) {
      throw new Error("Brauzer canvas yaratishni qo'llab-quvvatlamadi");
    }

    // Fill white background so transparent PDF pages don't turn black
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({
      canvasContext: ctx,
      viewport,
      canvas,
    }).promise;

    const seq = String(startIndex + pageNum - 1).padStart(3, "0");
    const file = await encodeCanvasToFile(canvas, `page-${seq}`, 0.85);
    images.push(file);

    // Release memory immediately for large chapters
    page.cleanup();
    canvas.width = 0;
    canvas.height = 0;
  }

  await loadingTask.destroy();
  return images;
}

/**
 * Compresses an oversized single image (> 2.4 MB) so it stays safely under Vercel's 4.5 MB payload limit.
 */
export async function compressOversizedImage(file: File): Promise<File> {
  if (file.size <= MAX_SINGLE_IMAGE_BYTES) return file;

  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`"${file.name}" rasmini o'qib bo'lmadi`));
      el.src = url;
    });

    const scale = Math.min(1, MAX_IMAGE_WIDTH / Math.max(img.naturalWidth, 1));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));

    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const baseName = file.name.replace(/\.[^.]+$/, "");
    const compressed = await encodeCanvasToFile(canvas, baseName, 0.82);
    canvas.width = 0;
    canvas.height = 0;
    return compressed;
  } finally {
    URL.revokeObjectURL(url);
  }
}
