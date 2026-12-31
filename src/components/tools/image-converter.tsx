"use client";

import { useState } from "react";
import { encode, surface, withImage } from "@/lib/images";
import { Workbench } from "./workbench";

export function ImageConverter() {
  const [png, setPng] = useState(true);
  return (
    <Workbench kind="image" action={png ? "Convert to PNG" : "Convert to JPG"}
      onFiles={async ([file]) => {
        if (file) setPng(new Uint8Array(await file.slice(0, 1).arrayBuffer())[0] === 255);
      }}
      process={async ([file], report) => {
        report("Converting image…");
        const output = await withImage(file, (image) => {
          const ctx = surface(image.width, image.height, png ? undefined : "#ffffff");
          ctx.drawImage(image, 0, 0);
          return encode(ctx, png ? "image/png" : "image/jpeg", 0.92);
        });
        return [{ name: png ? "converted.png" : "converted.jpg", file: output }];
      }}>
      <label className="tool-label">Output format
        <select className="tool-input" value={png ? "png" : "jpg"} onChange={(e) => setPng(e.target.value === "png")}>
          <option value="png">PNG</option><option value="jpg">JPG · white background</option>
        </select>
      </label>
    </Workbench>
  );
}
