"use client";

import { useState } from "react";
import { crop, encode, surface, withImage } from "@/lib/images";
import { Workbench } from "./workbench";

export function CollageMaker() {
  const [columns, setColumns] = useState(2);
  const [height, setHeight] = useState(1600);
  const [gap, setGap] = useState(16);
  const [background, setBackground] = useState("#ffffff");

  return (
    <Workbench kind="image" limit={12} min={2} action="Create collage" process={async (files, report) => {
      const width = 1600;
      const cols = Math.min(columns, files.length);
      const rows = Math.ceil(files.length / cols);
      const ctx = surface(width, height, background);
      const h = (height - gap * (rows + 1)) / rows;
      for (const [i, file] of Array.from(files.entries())) {
        report("Placing photo " + (i + 1) + " of " + files.length + "…");
        const row = Math.floor(i / cols);
        const count = Math.min(cols, files.length - row * cols);
        const w = (width - gap * (count + 1)) / count;
        await withImage(file, (image) => crop(ctx, image, gap + (i % cols) * (w + gap), gap + row * (h + gap), w, h));
      }
      return [{ file: await encode(ctx), name: "collage.png", note: width + " × " + height + " px" }];
    }}>
      <div className="grid grid-cols-2 gap-3">
        <label className="tool-label">Grid
          <select className="tool-input" value={columns} onChange={(e) => setColumns(Number(e.target.value))}>
            {[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n} {n === 1 ? "column" : "columns"}</option>)}
          </select>
        </label>
        <label className="tool-label">Shape
          <select className="tool-input" value={height} onChange={(e) => setHeight(Number(e.target.value))}>
            <option value={1600}>Square 1:1</option>
            <option value={2000}>Portrait 4:5</option>
            <option value={900}>Wide 16:9</option>
          </select>
        </label>
      </div>
      <label className="tool-label">Spacing · {gap} px
        <input type="range" min={0} max={48} value={gap} className="accent-indigo-600"
          onChange={(e) => setGap(Number(e.target.value))} />
      </label>
      <label className="tool-label">Background colour
        <input type="color" className="w-24 h-10" value={background} onChange={(e) => setBackground(e.target.value)} />
      </label>
      <p className="text-xs text-slate-600">Choose at least two photos. Each cell uses a centre crop. Reorder files to change their positions.</p>
    </Workbench>
  );
}
