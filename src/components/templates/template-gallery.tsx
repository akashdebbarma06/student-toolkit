"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { Search, ArrowRight, RotateCcw } from "lucide-react";
import type { TemplateCategory } from "@/lib/templates/defaults";

export interface GalleryTemplateItem {
  id: string;
  slug: string;
  name: string;
  category: TemplateCategory;
  formatBadge: "A4" | "Letter";
  description: string;
  sampleInstitution: string;
  sampleTitle: string;
}

interface TemplateGalleryProps {
  templates: GalleryTemplateItem[];
}

const CATEGORIES: Array<"All" | TemplateCategory> = [
  "All",
  "Engineering & Tech",
  "Humanities & Essays",
  "Sciences & Labs",
];

export function TemplateGallery({ templates }: TemplateGalleryProps) {
  const [selectedCategory, setSelectedCategory] = useState<"All" | TemplateCategory>("All");
  const [searchQuery, setSearchQuery] = useState("");

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return templates.filter((t) => {
      const matchesCat = selectedCategory === "All" || t.category === selectedCategory;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.formatBadge.toLowerCase().includes(q)
      );
    });
  }, [templates, selectedCategory, searchQuery]);

  const clearFilters = () => {
    setSelectedCategory("All");
    setSearchQuery("");
  };

  return (
    <div className="space-y-6">
      {/* Real Categories + Search (wraps cleanly on 390px and 862px) */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                  active
                    ? "bg-indigo-600 text-white shadow-xs"
                    : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
                }`}
              >
                {cat === "All" ? `All (${templates.length})` : cat}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search templates..."
            aria-label="Search templates"
            className="w-full pl-9 pr-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
          />
        </div>
      </div>

      {/* Empty State or Cards Grid */}
      {filtered.length === 0 ? (
        <div className="academic-card p-10 text-center space-y-3">
          <p className="text-base font-semibold text-slate-900">
            No templates match your search
          </p>
          <p className="text-sm text-slate-600">
            Try clearing your search or choosing &ldquo;All&rdquo; categories.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Clear Filters</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((tmpl) => (
            <div
              key={tmpl.id}
              className="academic-card overflow-hidden flex flex-col justify-between hover:shadow-md transition-shadow"
            >
              {/* Visual Preview Card */}
              <div className="p-5 bg-slate-50 border-b border-slate-200 aspect-[1/1.1] flex flex-col justify-between font-serif text-slate-800 select-none">
                <div className="flex items-center justify-between font-sans">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                    {tmpl.category}
                  </span>
                  <span className="px-2 py-0.5 text-xs font-mono rounded bg-white text-slate-700 border border-slate-200">
                    {tmpl.formatBadge}
                  </span>
                </div>

                <div className="text-center my-auto space-y-2 px-2">
                  <p className="font-bold text-slate-900 tracking-wide text-xs uppercase">
                    {tmpl.sampleInstitution}
                  </p>
                  <div className="w-10 h-0.5 bg-indigo-600 mx-auto" />
                  <p className="text-xs text-slate-600 font-sans line-clamp-2">
                    {tmpl.sampleTitle}
                  </p>
                </div>

                <div className="flex justify-between items-center text-xs font-sans text-slate-500 pt-3 border-t border-slate-200">
                  <span>Student Name</span>
                  <span>Date</span>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-5 space-y-3 flex-1 flex flex-col justify-between">
                <div className="space-y-1.5">
                  <h3 className="text-base font-bold text-slate-900">{tmpl.name}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{tmpl.description}</p>
                </div>

                <div className="pt-2">
                  <Link
                    href={`/create?template=${tmpl.slug}`}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition-colors"
                  >
                    <span>Use This Template</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
