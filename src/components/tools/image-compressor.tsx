"use client";

import { useState } from "react";
import { crop, encode, surface, withImage } from "@/lib/images";
import { sizeLabel, Workbench } from "./workbench";

const presets = [
  { name: "Original dimensions" },
  { name: "Passport · 35 × 45 mm (413 × 531 px)", size: [413, 531] },
  { name: "Passport · 2 × 2 in (600 × 600 px)", size: [600, 600] },
];

export function ImageCompressor() {
  const [original, setOriginal] = useState([0, 0]);
  const [dimensions, setDimensions] = useState([0, 0]);
  const [preset, setPreset] = useState(0);
  const [lock, setLock] = useState(true);
  const [quality, setQuality] = useState(80);

  function change(index: number, value: number) {
    const next = dimensions.slice();
    next[index] = value;
    if (lock && original[index]) {
      next[1 - index] = Math.max(1, Math.round(value * original[1 - index] / original[index]));
    }
    setPreset(-1);
    setDimensions(next);
  }

  return (
    <Workbench kind="image" action="Create JPG"
      onFiles={async ([file]) => {
        const dims = file ? await withImage(file, (image) => [image.width, image.height]) : [0, 0];
        setOriginal(dims);
        setDimensions(presets[preset]?.size || dims);
        if (preset < 0) setPreset(0);
      }}
      process={async ([file], report) => {
        report("Resizing and encoding JPG…");
        const [width, height] = dimensions;
        const result = await withImage(file, (image) => {
          const ctx = surface(width, height, "#ffffff");
          if (preset > 0) crop(ctx, image, 0, 0, width, height);
          else ctx.drawImage(image, 0, 0, width, height);
          return encode(ctx, "image/jpeg", quality / 100);
        });
        return [{ file: result, name: "resized.jpg",
          note: width + " × " + height + " px · " + sizeLabel(file.size) + " → " + sizeLabel(result.size)
            + (result.size >= file.size ? ". This result is no smaller. Reduce the quality or dimensions." : "") }];
      }}>
      <label className="tool-label">Photo preset
        <select className="tool-input" value={preset} onChange={(e) => {
          const index = Number(e.target.value);
          setPreset(index);
          setDimensions(presets[index]?.size || original);
        }}>
          {presets.map(({ name }, i) => <option key={name} value={i}>{name}</option>)}
          <option value={-1}>Custom dimensions</option>
        </select>
      </label>
      <div className="grid grid-cols-2 gap-3">
        {["Width (px)", "Height (px)"].map((name, i) => (
          <label key={name} className="tool-label">{name}
            <input className="tool-input" type="number" min={1} max={8192} value={dimensions[i] || ""}
              readOnly={preset > 0} onChange={(e) => change(i, Number(e.target.value))} />
          </label>
        ))}
      </div>
      {preset > 0 ? (
        <p>Centre crop at a pixel size calculated for 300 ppi. Check your application’s framing and print requirements.</p>
      ) : (
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={lock} onChange={(e) => {
            setLock(e.target.checked);
            if (e.target.checked && original[0]) {
              setDimensions([dimensions[0], Math.max(1, Math.round(dimensions[0] * original[1] / original[0]))]);
            }
          }} /> Keep original aspect ratio
        </label>
      )}
      <label className="tool-label">JPEG quality · {quality}%
        <input type="range" min={10} max={100} value={quality} className="w-full accent-indigo-600"
          onChange={(e) => setQuality(Number(e.target.value))} />
      </label>
      <p className="text-xs text-slate-500">Transparency becomes white. Use up to 24 megapixels per image.</p>
    </Workbench>
  );
}
