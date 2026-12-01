// The parts of pdf.js used here, named so callers do not lean on the whole of its types. Each caller says which
// parts of an opened document it uses.
type PdfLoadingTask<TDocument> = { promise: Promise<TDocument>; destroy: () => Promise<void> };
type PdfJs<TDocument> = { getDocument: (source: Record<string, unknown>) => PdfLoadingTask<TDocument> };

/** Loads pdf.js so that it works from a bundle as well as from node_modules. */
export const loadPdfJs = async <TDocument>(): Promise<PdfJs<TDocument>> => {
  // pdf.js does its parsing in a "worker". Outside a browser it runs that worker in this same thread, and finds it
  // by importing a file path it works out at run time, which a bundler cannot follow. Handing it the worker here,
  // by a plain import, is what lets this run from a bundle.
  // @ts-expect-error pdf.js ships no types for its worker file.
  const worker = await import('pdfjs-dist/legacy/build/pdf.worker.mjs');
  (globalThis as { pdfjsWorker?: unknown }).pdfjsWorker = worker;

  return (await import('pdfjs-dist/legacy/build/pdf.mjs')) as unknown as PdfJs<TDocument>;
};
