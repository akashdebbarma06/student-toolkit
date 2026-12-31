"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { PdfJob } from "@/lib/pdf/file-worker";
import { Workbench, type Output, type Report } from "./workbench";

interface Props {
  mode: PdfJob["mode"];
  action: string;
  ranges?: string;
  children: ReactNode;
}

function PdfWorkbench({ mode, action, ranges = "", children }: Props) {
  const running = useRef<Worker | null>(null);
  useEffect(() => () => running.current?.terminate(), []);

  async function process(files: File[], report: Report) {
    const worker = new Worker(new URL("../../lib/pdf/file-worker.ts", import.meta.url));
    running.current = worker;
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await new Promise<Output[]>((resolve, reject) => {
        timer = setTimeout(() => reject(new Error("Processing timed out. Try fewer pages.")), 90000);
        worker.onerror = () => reject(new Error("Could not process this PDF. Reload or try a smaller document."));
        worker.onmessage = ({ data }) => {
          if (data.progress) report(data.progress);
          else if (data.error) reject(new Error(data.error));
          else resolve(data.outputs);
        };
        worker.postMessage({ mode, files, ranges } satisfies PdfJob);
      });
    } finally {
      clearTimeout(timer);
      worker.terminate();
      running.current = null;
    }
  }

  return (
    <Workbench kind="pdf" action={action} process={process}
      limit={mode === "merge" ? 20 : 1} min={mode === "merge" ? 2 : 1}>
      {children}
      <p className="text-xs leading-relaxed text-slate-500">
        Use unlocked PDFs with up to 300 pages total. Results are limited to 80 MB.
        Keep the originals. Signatures, bookmarks and interactive forms may change or be lost.
      </p>
    </Workbench>
  );
}

export function PdfMerge() {
  return (
    <PdfWorkbench mode="merge" action="Merge PDFs">
      <p>Select at least two files. Use the arrows to arrange them from first to last.</p>
    </PdfWorkbench>
  );
}

export function PdfSplit() {
  const [ranges, setRanges] = useState("");
  return (
    <PdfWorkbench mode="split" action="Split PDF" ranges={ranges}>
      <label className="tool-label">Page ranges
        <input className="tool-input" maxLength={240} value={ranges} placeholder="1-3, 4-6, 8"
          onChange={(e) => setRanges(e.target.value)} />
      </label>
      <p>Each comma starts a separate PDF. Leave this blank for one PDF per page, up to 30 files.</p>
    </PdfWorkbench>
  );
}

export function PdfCompress() {
  return (
    <PdfWorkbench mode="compress" action="Compress PDF">
      <p>This uses PDF object streams and leaves image resolution unchanged. Scans and optimised documents may barely change or become larger.</p>
    </PdfWorkbench>
  );
}
