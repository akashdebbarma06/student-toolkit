"use client";

import { encode, surface, withImage } from "@/lib/images";
import { Workbench } from "./workbench";

export function ImageToPdf() {
  return (
    <Workbench kind="image" limit={20} action="Create A4 PDF" process={async (files, report) => {
      const { jsPDF } = await import("jspdf");
      const pdf = new jsPDF({ format: "a4", unit: "mm", compress: true });
      for (const [index, file] of Array.from(files.entries())) {
        report("Fitting page " + (index + 1) + " of " + files.length + "…");
        await withImage(file, async (image) => {
          const scale = Math.min(190 / image.width, 277 / image.height);
          const w = image.width * scale;
          const h = image.height * scale;
          const factor = Math.min(1, 2400 / Math.max(image.width, image.height));
          const ctx = surface(Math.max(1, Math.round(image.width * factor)), Math.max(1, Math.round(image.height * factor)), "#ffffff");
          ctx.drawImage(image, 0, 0, ctx.canvas.width, ctx.canvas.height);
          const jpg = await encode(ctx, "image/jpeg", 0.92);
          if (index) pdf.addPage();
          pdf.addImage(new Uint8Array(await jpg.arrayBuffer()), "JPEG", (210 - w) / 2, (297 - h) / 2, w, h);
        });
      }
      return [{ file: pdf.output("blob"), name: "images.pdf", note: files.length + (files.length === 1 ? " A4 page" : " A4 pages") }];
    }}>
      <p>Move files up or down to set page order. Each image fits inside 10 mm margins without cropping. Large images are reduced to 2400 px on the longest side.</p>
    </Workbench>
  );
}
