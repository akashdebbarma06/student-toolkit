import React from "react";
import Link from "next/link";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getAllTemplates } from "@/lib/supabase/queries";
import { DEFAULT_TEMPLATES } from "@/lib/templates/defaults";
import { resolveTemplateSlug } from "@/lib/templates/slugs";
import { TemplateGallery, type GalleryTemplateItem } from "@/components/templates/template-gallery";
import { HelpCircle } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Templates — Student Toolkit",
  description: "Choose a cover page template and customize it in seconds.",
};

export default async function TemplatesPage() {
  let dbTemplates: { id: string; name: string }[] = [];

  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (supabaseUrl) {
      const supabase = createServerSupabaseClient();
      dbTemplates = await getAllTemplates(supabase);
    }
  } catch (err) {
    console.error("Failed to query templates from Supabase:", err);
  }

  const galleryItems: GalleryTemplateItem[] = DEFAULT_TEMPLATES.map((def) => {
    const match = dbTemplates.find((t) => t.id === def.id);
    return {
      id: def.id,
      slug: resolveTemplateSlug(def.id),
      name: match?.name || def.name,
      category: def.category,
      formatBadge: def.formatBadge,
      description: def.description,
      sampleInstitution: def.sampleInstitution,
      sampleTitle: def.sampleTitle,
    };
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Cover Page Templates
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Pick a clean layout for your assignment, essay, or lab report. Works without signing in.
          </p>
        </div>

        <Link
          href="/support"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:underline self-start sm:self-center"
        >
          <HelpCircle className="w-4 h-4" />
          <span>Formatting Help</span>
        </Link>
      </div>

      <TemplateGallery templates={galleryItems} />
    </div>
  );
}
