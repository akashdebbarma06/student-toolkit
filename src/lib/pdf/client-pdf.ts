"use client";

interface ClientPdfOptions {
  html: string;
  format?: "A4" | "Letter";
}

/** Render the cover locally without sending the draft or logo to a server. */
export async function renderHtmlToPdfBlobInBrowser({
  html,
  format = "A4",
}: ClientPdfOptions): Promise<Blob> {
  const widthPx = format === "Letter" ? 816 : 794;
  const heightPx = format === "Letter" ? 1056 : 1123;

  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.position = "fixed";
  iframe.style.left = "-10000px";
  iframe.style.top = "0";
  iframe.style.width = `${widthPx}px`;
  iframe.style.height = `${heightPx}px`;
  iframe.style.border = "0";
  iframe.style.background = "#ffffff";
  iframe.setAttribute("sandbox", "allow-same-origin");
  document.body.appendChild(iframe);

  try {
    const frameDoc = iframe.contentWindow?.document;
    if (!frameDoc) {
      throw new Error("Unable to initialize browser PDF renderer.");
    }

    frameDoc.open();
    frameDoc.write(html);
    frameDoc.close();

    // Wait briefly for images (e.g. data:image SVG/PNG crests) to decode
    const images = Array.from(frameDoc.images || []);
    if (images.length > 0) {
      await Promise.all(
        images.map(
          (img) =>
            img.complete
              ? Promise.resolve()
              : new Promise<void>((resolve) => {
                  const timer = setTimeout(resolve, 2500);
                  img.onload = () => {
                    clearTimeout(timer);
                    resolve();
                  };
                  img.onerror = () => {
                    clearTimeout(timer);
                    resolve();
                  };
                })
        )
      );
    }

    if (frameDoc.fonts?.ready) {
      await Promise.race([
        frameDoc.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 1000)),
      ]);
    }

    const [{ jsPDF }, { default: html2canvas }] = await Promise.all([
      import("jspdf"),
      import("html2canvas"),
    ]);

    const targetEl = frameDoc.body || frameDoc.documentElement;
    const canvas = await html2canvas(targetEl, {
      scale: 2,
      useCORS: true,
      allowTaint: false,
      backgroundColor: "#ffffff",
      width: widthPx,
      height: heightPx,
      windowWidth: widthPx,
      windowHeight: heightPx,
    });

    if (images.some((img) => !img.naturalWidth)) {
      throw new Error("The logo could not be loaded. Re-select it or try Direct Print.");
    }
    const imgData = canvas.toDataURL("image/png");
    const pdf = new jsPDF({
      orientation: "portrait",
      compress: true,
      unit: "mm",
      format: format === "Letter" ? "letter" : "a4",
    });

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    pdf.addImage(imgData, "PNG", 0, 0, pageWidth, pageHeight);

    return pdf.output("blob");
  } finally {
    iframe.remove();
  }
}
