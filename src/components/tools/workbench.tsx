"use client";

import { ArrowDown, ArrowUp, Download, Upload, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

export interface Output {
  file: Blob;
  name: string;
  note?: string;
}

export type Report = (message: string) => void;

export function sizeLabel(bytes: number) {
  if (bytes < 1024) return bytes + " B";
  return bytes < 1048576 ? (bytes / 1024).toFixed(1) + " KB" : (bytes / 1048576).toFixed(2) + " MB";
}

const kinds = {
  image: { label: "JPG or PNG", accept: ".jpg,.jpeg,.png,image/jpeg,image/png", max: 12 * 1048576 },
  pdf: { label: "PDF", accept: ".pdf,application/pdf", max: 25 * 1048576 },
  text: { label: "Optional UTF-8 text file", accept: ".txt,text/plain", max: 2048 },
};

interface Props {
  kind: keyof typeof kinds;
  children?: ReactNode;
  action: string;
  limit?: number;
  min?: number;
  onFiles?: (files: File[]) => Promise<void> | void;
  process: (files: File[], report: Report) => Promise<Output[]>;
}

function Result({ output }: { output: Output }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const href = URL.createObjectURL(output.file);
    setUrl(href);
    return () => URL.revokeObjectURL(href);
  }, [output.file]);

  return (
    <div className="space-y-3 p-4 border rounded-xl bg-slate-50">
      <p className="text-xs font-medium text-slate-500">{output.name} · {sizeLabel(output.file.size)}</p>
      {url && output.file.type.startsWith("image/") && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="max-h-80 max-w-full object-contain mx-auto" src={url} alt="Result preview" />
      )}
      {output.note && <p className="text-slate-700">{output.note}</p>}
      {url && (
        <a href={url} download={output.name} className="inline-flex gap-2 items-center text-indigo-700 font-semibold py-1">
          <Download className="w-4 h-4 shrink-0" /> Download {output.name}
        </a>
      )}
    </div>
  );
}

export function Workbench({ kind, children, action, limit = 1, min = 1, onFiles, process }: Props) {
  const [files, setFiles] = useState<File[]>([]);
  const [outputs, setOutputs] = useState<Output[]>([]);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const busy = !!progress;
  const spec = kinds[kind];
  const total = files.reduce((sum, file) => sum + file.size, 0);

  function reset() {
    setOutputs([]);
    setError("");
  }

  async function select(next: File[]) {
    if (busy) return;
    reset();
    if (next.length > limit) return setError("Choose up to " + limit + (limit === 1 ? " file." : " files."));
    if (next.some((file) => !file.size || file.size > spec.max)) {
      return setError("Files must be non-empty and no larger than " + sizeLabel(spec.max) + " each.");
    }
    if (next.reduce((sum, file) => sum + file.size, 0) > 50 * 1048576) {
      return setError("Choose fewer files. Combined size must be at most 50 MB.");
    }
    setProgress("Checking files…");
    try {
      for (const file of next) {
        const header = new Uint8Array(await file.slice(0, 8).arrayBuffer());
        const valid = kind === "image"
          ? (header[0] === 255 && header[1] === 216 && header[2] === 255)
            || header.join(",") === "137,80,78,71,13,10,26,10"
          : kind === "pdf" ? new TextDecoder().decode(header).startsWith("%PDF-") : /\.txt$/i.test(file.name);
        if (!valid) throw new Error("Unsupported file. Choose " + spec.label.toLowerCase() + ".");
      }
      await onFiles?.(next);
      setFiles(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not read that file.");
    } finally {
      setProgress("");
    }
  }

  function add(incoming: File[]) {
    if (incoming.length) void select(limit > 1 ? [...files, ...incoming] : incoming);
  }

  function move(index: number, delta: number) {
    const next = files.slice();
    const [file] = next.splice(index, 1);
    next.splice(index + delta, 0, file);
    reset();
    setFiles(next);
  }

  async function run() {
    if (busy) return;
    reset();
    if (files.length < min) return setError("Choose at least " + min + (min === 1 ? " file." : " files."));
    setProgress("Preparing…");
    try {
      const results = await process(files, setProgress);
      setOutputs(results);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Processing failed. Try smaller files.");
    } finally {
      setProgress("");
    }
  }

  return (
    <section className="tool-panel" aria-busy={busy}>
      <fieldset disabled={busy} className="space-y-5 min-w-0">
        <input type="file" className="hidden" ref={picker} accept={spec.accept} multiple={limit > 1}
          onChange={(event) => {
            add(Array.from(event.target.files || []));
            event.target.value = "";
          }} />
        <button type="button" className={"flex flex-col w-full items-center p-5 gap-2 border-2 border-dashed rounded-xl " +
          (dragging ? "border-indigo-500 bg-indigo-50" : "border-slate-300 hover:border-indigo-400")}
          onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => { event.preventDefault(); setDragging(false); add(Array.from(event.dataTransfer.files)); }}
          onClick={() => picker.current?.click()}>
          <Upload className="text-indigo-600 w-5 h-5" />
          <span className="font-semibold text-indigo-700">
            {limit > 1 ? "Choose files or drop them here" : "Choose a file or drop it here"}
          </span>
          <span className="text-slate-500 text-xs">
            {spec.label} · {sizeLabel(spec.max)} max{limit > 1 && " each · " + limit + " files · 50 MB total"}
          </span>
        </button>

        {files.length > 0 && (
          <ol className="divide-y divide-slate-100">
            {files.map((file, i) => (
              <li key={i} className="flex items-center gap-1 py-1">
                <div className="flex-1 min-w-0">
                  <p className="truncate font-medium" title={file.name}>{i + 1}. {file.name}</p>
                  <p className="text-xs text-slate-500">{sizeLabel(file.size)}</p>
                </div>
                {limit > 1 && (
                  <>
                    <button className="p-2.5 disabled:opacity-30" disabled={i === 0} aria-label={"Move up " + file.name}
                      onClick={() => move(i, -1)}><ArrowUp size={17} /></button>
                    <button className="p-2.5 disabled:opacity-30" disabled={i === files.length - 1} aria-label={"Move down " + file.name}
                      onClick={() => move(i, 1)}><ArrowDown size={17} /></button>
                  </>
                )}
                <button aria-label={"Remove " + file.name} className="p-2.5 text-slate-500"
                  onClick={() => select(files.filter((_, j) => j !== i))}><X size={17} /></button>
              </li>
            ))}
          </ol>
        )}
        <div className="space-y-4 empty:hidden" onChangeCapture={reset}>{children}</div>
        <button type="button" onClick={run} className="tool-action">{action}</button>
      </fieldset>
      {error && <p role="alert" className="text-red-700 bg-red-50 p-3 rounded-lg">{error}</p>}
      <div role="status" className="text-slate-600 empty:hidden">
        {progress ? <span className="flex items-center gap-2"><span className="animate-spin border-2 border-indigo-600 border-r-transparent rounded-full w-4 h-4" />{progress}</span>
          : outputs.length ? "Ready" + (kind !== "text" ? " · Original size " + sizeLabel(total) : "") : null}
      </div>
      {outputs.map((output, i) => <Result key={i} output={output} />)}
    </section>
  );
}
