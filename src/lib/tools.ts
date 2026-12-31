import type { Metadata } from "next";
import { FilePlus, type LucideIcon } from "lucide-react";

interface Tool {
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
} satisfies Record<string, Tool>;

export function toolMetadata({ name, description }: Tool): Metadata {
  const title = name + " - Student Toolkit";
  return { title, description, openGraph: { title, description, type: "website" } };
}
