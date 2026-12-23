"use client";

const MAX_SINGLE_IMAGE_BYTES = 1.8 * 1024 * 1024;
const OPTIMIZE_IMAGE_THRESHOLD_BYTES = 350 * 1024;
const TARGET_PDF_WIDTH = 900;
const MAX_PDF_SCALE = 1.75;
const MAX_IMAGE_WIDTH = 960;
const MAX_SLICE_HEIGHT = 1800;
const SLICE_TRIGGER_HEIGHT = 2400;
const WEBP_QUALITY = 0.76;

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
  quality = WEBP_QUALITY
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

  if (blob.size > MAX_SINGLE_IMAGE_BYTES) {
    const smaller = await canvasToBlob(canvas, mime, 0.62);
    if (smaller && smaller.size < blob.size) {
      blob = smaller;
    }
  }

  return new File([blob], `${baseName}.${ext}`, { type: mime });
}

/**
 * Slices an ultra-tall canvas (e.g., long-strip webtoon page) into seamless vertical strips
 * so the reader loads the first screen almost instantly without altering visual format.
 */
async function sliceCanvasToFiles(
  sourceCanvas: HTMLCanvasElement,
  startIndex: number
): Promise<File[]> {
  const { width, height } = sourceCanvas;
  if (height <= SLICE_TRIGGER_HEIGHT) {
    const seq = String(startIndex).padStart(3, "0");
    const file = await encodeCanvasToFile(sourceCanvas, `page-${seq}`);
    return [file];
  }

  const files: File[] = [];
  let y = 0;
  let idx = startIndex;

  while (y < height) {
    const remaining = height - y;
    const sliceH =
      remaining <= MAX_SLICE_HEIGHT + 300 ? remaining : MAX_SLICE_HEIGHT;
    const sliceCanvas = document.createElement("canvas");
    sliceCanvas.width = width;
    sliceCanvas.height = sliceH;

    const sctx = sliceCanvas.getContext("2d", { alpha: false });
    if (!sctx) {
      throw new Error("Brauzer canvas yaratishni qo'llab-quvvatlamadi");
    }
    sctx.fillStyle = "#ffffff";
    sctx.fillRect(0, 0, width, sliceH);
    sctx.drawImage(sourceCanvas, 0, y, width, sliceH, 0, 0, width, sliceH);

    const seq = String(idx).padStart(3, "0");
    files.push(await encodeCanvasToFile(sliceCanvas, `page-${seq}`));

    sliceCanvas.width = 0;
    sliceCanvas.height = 0;
    y += sliceH;
    idx++;
  }

  return files;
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
 * Renders every page of a PDF file into lightweight, sharp WebP/JPEG images in the browser,
 * automatically slicing ultra-tall webtoon pages for fast progressive loading.
 */
export async function convertPdfToImages(
  pdfFile: File,
  onProgress?: (current: number, total: number) => void,
  startIndex = 1
): Promise<File[]> {
  const pdfjsLib = await import("pdfjs-dist");
  pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

  const arrayBuffer = await pdfFile.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(arrayBuffer),
  });
  const pdf = await loadingTask.promise;

  const totalPages = pdf.numPages;
  if (totalPages === 0) {
    throw new Error("PDF faylda sahifalar topilmadi");
  }

  const images: File[] = [];
  let nextSeq = startIndex;

  for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
    onProgress?.(pageNum, totalPages);

    const page = await pdf.getPage(pageNum);
    const baseViewport = page.getViewport({ scale: 1 });
    const desiredScale = Math.min(
      MAX_PDF_SCALE,
      Math.max(0.75, TARGET_PDF_WIDTH / Math.max(baseViewport.width, 1))
    );
    const viewport = page.getViewport({ scale: desiredScale });

    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(viewport.width));
    canvas.height = Math.max(1, Math.round(viewport.height));

    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) {
      throw new Error("Brauzer canvas yaratishni qo'llab-quvvatlamadi");
    }

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({
      canvasContext: ctx,
      viewport,
      canvas,
    }).promise;

    const sliced = await sliceCanvasToFiles(canvas, nextSeq);
    images.push(...sliced);
    nextSeq += sliced.length;

    page.cleanup();
    canvas.width = 0;
    canvas.height = 0;
  }

  await loadingTask.destroy();
  return images;
}

/**
 * Optimizes uploaded images into lightweight WebP (<= 960px wide) and slices ultra-tall webtoon strips
 * so chapters open fast without breaking layout or quality.
 */
export async function optimizeUploadedImage(
  file: File,
  startIndex: number
): Promise<File[]> {
  // Already tiny WebP image? Keep as-is without re-encoding
  if (
    file.type === "image/webp" &&
    file.size <= OPTIMIZE_IMAGE_THRESHOLD_BYTES
  ) {
    return [file];
  }

  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () =>
        reject(new Error(`"${file.name}" rasmini o'qib bo'lmadi`));
      el.src = url;
    });

    const needsResize = img.naturalWidth > MAX_IMAGE_WIDTH;
    const needsSlice = img.naturalHeight > SLICE_TRIGGER_HEIGHT;
    const needsCompress = file.size > OPTIMIZE_IMAGE_THRESHOLD_BYTES;

    if (!needsResize && !needsSlice && !needsCompress) {
      return [file];
    }

    const scale = Math.min(1, MAX_IMAGE_WIDTH / Math.max(img.naturalWidth, 1));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));

    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return [file];

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const out = await sliceCanvasToFiles(canvas, startIndex);
    canvas.width = 0;
    canvas.height = 0;
    return out;
  } finally {
    URL.revokeObjectURL(url);
  }
}
