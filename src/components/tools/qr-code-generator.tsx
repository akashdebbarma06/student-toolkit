"use client";

import { useState } from "react";
import { encode, surface } from "@/lib/images";
import { Workbench } from "./workbench";

export function QrGenerator() {
  const [text, setText] = useState("");
  const [size, setSize] = useState(512);
  const [mode, setMode] = useState("text");

  return (
    <Workbench kind="text" min={0} action="Generate QR code"
      onFiles={async ([file]) => {
        if (!file) return setText("");
        try {
          setText(new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer()));
        } catch {
          throw new Error("Use a UTF-8 plain text file.");
        }
      }}
      process={async (_, report) => {
        const content = mode === "url" ? text.trim() : text;
        if (!content.trim()) throw new Error("Enter text or a URL first.");
        if (mode === "url") {
          let url: URL;
          try {
            url = new URL(content);
          } catch {
            throw new Error("Enter a full URL beginning with https:// or http://.");
          }
          if (!["https:", "http:"].includes(url.protocol)) throw new Error("Only HTTP or HTTPS links are supported.");
        }
        const bytes = new TextEncoder().encode(content);
        if (bytes.length > 2048) throw new Error("Shorten your text to 2048 UTF-8 bytes or fewer.");
        report("Encoding QR code…");
        // Only the browser-compatible matrix encoder is used. It expects byte characters.
        const { default: QRCode } = await import("qrcode-terminal/vendor/QRCode");
        const qr = new QRCode(0, 0); // Auto version, medium error correction
        qr.addData(String.fromCharCode(...Array.from(bytes)));
        qr.make();
        const count = qr.getModuleCount();
        const cell = Math.floor(size / (count + 8));
        if (cell < 2) throw new Error("Choose a larger PNG or shorten your text for a clearer code.");
        const offset = Math.floor((size - count * cell) / 2);
        const ctx = surface(size, size, "#ffffff");
        ctx.fillStyle = "#000000";
        for (let row = 0; row < count; row++) {
          for (let col = 0; col < count; col++) {
            if (qr.isDark(row, col)) ctx.fillRect(offset + col * cell, offset + row * cell, cell, cell);
          }
        }
        return [{ file: await encode(ctx), name: "qr-code.png", note: "Scan to check the contents before sharing." }];
      }}>
      <div className="grid grid-cols-2 gap-3">
        <label className="tool-label">Contents
          <select className="tool-input" value={mode} onChange={(e) => setMode(e.target.value)}>
            <option value="text">Text</option><option value="url">URL</option>
          </select>
        </label>
        <label className="tool-label">PNG size
          <select className="tool-input" value={size} onChange={(e) => setSize(Number(e.target.value))}>
            {[256, 512, 1024, 2048].map((px) => <option value={px} key={px}>{px} × {px}</option>)}
          </select>
        </label>
      </div>
      <label className="tool-label">{mode === "url" ? "Website address" : "Text or URL"}
        <textarea rows={4} className="tool-input" value={text} maxLength={2048} placeholder="https://example.org"
          onChange={(e) => setText(e.target.value)} />
        <span className="text-xs text-slate-500">{new TextEncoder().encode(text).length} / 2048 UTF-8 bytes</span>
      </label>
    </Workbench>
  );
}
