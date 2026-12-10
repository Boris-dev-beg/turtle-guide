import "server-only";
import { PDFDocument } from "pdf-lib";

/** Lit un PDF avec une limite en flux, même si le serveur source omet Content-Length. */
export async function readPdfSourceLimited(
  response: Response,
  maxBytes: number,
): Promise<Uint8Array | null> {
  const declaredSize = Number(response.headers.get("content-length") ?? 0);
  if (declaredSize > maxBytes) return null;
  if (!response.body) return new Uint8Array();

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    totalBytes += value.byteLength;
    if (totalBytes > maxBytes) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }

  const source = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    source.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return source;
}

/** Retourne une copie contenant uniquement la première page du PDF source. */
export async function createFirstPagePreview(source: ArrayBuffer | Uint8Array) {
  const pdf = await PDFDocument.load(source, {
    throwOnInvalidObject: true,
    updateMetadata: false,
  });
  const preview = await PDFDocument.create();
  if (pdf.getPageCount() === 0) {
    throw new Error("Le PDF source ne contient aucune page.");
  }
  const [firstPage] = await preview.copyPages(pdf, [0]);
  preview.addPage(firstPage);
  return Buffer.from(await preview.save({ useObjectStreams: false }));
}
