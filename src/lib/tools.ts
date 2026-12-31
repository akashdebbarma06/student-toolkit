import type { Metadata } from "next";
import { FilePlus, Scaling, ImageIcon, FileImage, Files, Scissors, FileDown, LayoutGrid, QrCode, type LucideIcon } from "lucide-react";

export interface Tool {
  name: string;
  href: string;
  description: string;
  icon: LucideIcon;
}

export const tools = {
  cover: {
    name: "Cover Page Maker",
    href: "/create",
    description: "Customise an academic cover, preview your layout and download a print-ready PDF.",
    icon: FilePlus,
  },
  compressImage: {
    name: "Compress & Resize Image",
    href: "/image-compressor",
    description: "Adjust JPEG quality and dimensions or crop to a passport photo size. Compare file sizes before you download.",
    icon: Scaling,
  },
  convertImage: {
    name: "JPG ↔ PNG",
    href: "/image-converter",
    description: "Convert a JPG image to PNG or flatten a transparent PNG onto white for a JPG.",
    icon: ImageIcon,
  },
  imagePdf: {
    name: "Images to PDF",
    href: "/image-to-pdf",
    description: "Arrange JPG and PNG images on portrait A4 pages and download one PDF.",
    icon: FileImage,
  },
  mergePdf: {
    name: "Merge PDFs",
    href: "/pdf-merge",
    description: "Combine multiple PDFs in your chosen order, directly in this browser.",
    icon: Files,
  },
  splitPdf: {
    name: "Split PDF",
    href: "/pdf-split",
    description: "Extract pages or split a document into smaller PDFs by page range.",
    icon: Scissors,
  },
  compressPdf: {
    name: "Compress PDF",
    href: "/pdf-compress",
    description: "Re-save a PDF with object streams and compare the result with the original.",
    icon: FileDown,
  },
  collage: {
    name: "Collage Maker",
    href: "/collage-maker",
    description: "Arrange photos in a grid, adjust the gaps and background, then save a PNG.",
    icon: LayoutGrid,
  },
  qr: {
    name: "QR Code Generator",
    href: "/qr-code-generator",
    description: "Turn text or a URL into a downloadable QR code in PNG format.",
    icon: QrCode,
  },
} satisfies Record<string, Tool>;

export function toolMetadata({ name, description }: Tool): Metadata {
  const title = name + " - Student Toolkit";
  return { title, description, openGraph: { title, description, type: "website" } };
}
