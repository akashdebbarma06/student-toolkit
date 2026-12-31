import { PDFDocument } from "pdf-lib";
import type { Output } from "@/components/tools/workbench";

export interface PdfJob {
  mode: "merge" | "split" | "compress";
  files: File[];
  ranges: string;
}

const pageLimit = 300;
const outputLimit = 80 * 1024 * 1024;

async function open(file: File) {
  try {
    return await PDFDocument.load(await file.arrayBuffer(), { updateMetadata: false });
  } catch {
    throw new Error("Cannot read this PDF. Choose a valid, unlocked document.");
  }
}

function groups(input: string, pages: number) {
  const selections = input.trim() ? input.split(",") : Array.from({ length: pages }, (_, i) => String(i + 1));
  if (selections.length > 30) throw new Error("Use ranges to create up to 30 separate PDFs at a time.");
  let total = 0;
  return selections.map((section) => {
    const match = /^(\d+)(?:\s*-\s*(\d+))?$/.exec(section.trim());
    if (!match) throw new Error("Enter pages like 1-3, 5, 7-9. Use a comma between outputs.");
    const first = Number(match[1]);
    const last = Number(match[2] || match[1]);
    if (first < 1 || last < first || last > pages) {
      throw new Error("This PDF has " + pages + " page(s). Choose ascending ranges within that limit.");
    }
    total += last - first + 1;
    if (total > pageLimit) throw new Error("Select at most 300 output pages.");
    return Array.from({ length: last - first + 1 }, (_, i) => first - 1 + i);
  });
}

async function save(document: PDFDocument, name: string): Promise<Output> {
  const data = await document.save({ useObjectStreams: true, addDefaultPage: false });
  if (data.byteLength > outputLimit) throw new Error("The output exceeds 80 MB. Try fewer pages.");
  return { name, file: new Blob([new Uint8Array(data)], { type: "application/pdf" }) };
}

async function run({ files, mode, ranges }: PdfJob): Promise<Output[]> {
  const merged = mode === "merge" ? await PDFDocument.create() : null;
  let pages = 0;
  for (const [i, file] of Array.from(files.entries())) {
    self.postMessage({ progress: "Reading PDF " + (i + 1) + " of " + files.length + "…" });
    const source = await open(file);
    const count = source.getPageCount();
    pages += count;
    if (!count || pages > pageLimit) throw new Error("Use PDFs with 1 to 300 pages in total.");

    if (merged) {
      const copied = await merged.copyPages(source, source.getPageIndices());
      for (const page of copied) merged.addPage(page);
    } else if (mode === "compress") {
      self.postMessage({ progress: "Rewriting PDF objects…" });
      const result = await save(source, "compressed.pdf");
      const reduction = 100 * (1 - result.file.size / file.size);
      result.note = reduction <= 0
        ? "The re-saved PDF is no smaller. Keep your original."
        : reduction < 1 ? "Less than 1% smaller. Object streams made little difference."
        : reduction.toFixed(1) + "% smaller. Embedded images were not downsampled.";
      return [result];
    } else {
      const parts = groups(ranges, count);
      const results: Output[] = [];
      let bytes = 0;
      for (const [index, selected] of Array.from(parts.entries())) {
        self.postMessage({ progress: "Creating part " + (index + 1) + " of " + parts.length + "…" });
        const target = await PDFDocument.create();
        for (const page of await target.copyPages(source, selected)) target.addPage(page);
        const result = await save(target, "part-" + (index + 1) + ".pdf");
        bytes += result.file.size;
        if (bytes > outputLimit) throw new Error("Results exceed 80 MB. Split fewer pages at a time.");
        result.note = selected.length === 1 ? "Page " + (selected[0] + 1)
          : "Pages " + (selected[0] + 1) + "–" + (selected[selected.length - 1] + 1);
        results.push(result);
      }
      return results;
    }
  }
  if (!merged) throw new Error("Select a PDF first.");
  self.postMessage({ progress: "Writing " + pages + " pages…" });
  const result = await save(merged, "merged.pdf");
  result.note = pages + " pages in the selected order";
  return [result];
}

self.onmessage = async (event: MessageEvent<PdfJob>) => {
  try {
    self.postMessage({ outputs: await run(event.data) });
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : "Unable to process this PDF." });
  }
};
