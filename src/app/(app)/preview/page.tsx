"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  ArrowLeft,
  Download,
  Printer,
  CheckCircle2,
  Frame,
  Info,
  FilePlus,
} from "lucide-react";
import {
  renderTemplateHtml,
  DEFAULT_MARGIN_OPTIONS,
  type MarginOptions,
  type MarginStyle,
  type MarginThickness,
} from "@/lib/templates/render-html";
import { Sheet } from "@/components/templates/sheet";
import { getFallbackTemplateByIdOrSlug } from "@/lib/templates/defaults";
import { BUILTIN_SYSTEM_LOGOS } from "@/lib/templates/system-logos";
import { isInstitutional } from "@/lib/templates/institutional";
import { resolveTemplateSlug } from "@/lib/templates/slugs";
import { renderHtmlToPdfBlobInBrowser } from "@/lib/pdf/client-pdf";

interface ActiveCoverDraft {
  templateId: string;
  templateName: string;
  draftStorageKey?: string;
  formData: Record<string, string>;
  logoId: string | null;
  logoUrl: string | null;
  marginOptions?: MarginOptions;
}

export default function DocumentPreviewPage() {
  const { status } = useSession();
  const isAuthenticated = status === "authenticated";

  const [draft, setDraft] = useState<ActiveCoverDraft | null>(null);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [marginOptions, setMarginOptions] = useState<MarginOptions>(DEFAULT_MARGIN_OPTIONS);
  const activeHtml = draft ? renderTemplateHtml({
    htmlTemplate: getFallbackTemplateByIdOrSlug(draft.templateId).html_template,
    formData: draft.formData, logoUrl: draft.logoUrl, marginOptions,
  }) : "";

  useEffect(() => {
    if (typeof window !== "undefined") {
      const raw = sessionStorage.getItem("active_cover_page");
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          setDraft(parsed);
          if (parsed.marginOptions) {
            setMarginOptions(parsed.marginOptions);
          }
        } catch (e) {
          console.error("Failed to parse draft from sessionStorage:", e);
        }
      }
      setHasLoaded(true);
    }
  }, []);

  const updateMargins = (next: MarginOptions) => {
    if (!draft) return;
    setMarginOptions(next);
    try {
      sessionStorage.setItem("active_cover_page", JSON.stringify({ ...draft, marginOptions: next }));
      const key = draft.draftStorageKey;
      if (key?.startsWith("student_toolkit_draft_")) {
        const saved = localStorage.getItem(key);
        if (saved) localStorage.setItem(key, JSON.stringify({ ...JSON.parse(saved), marginOptions: next }));
      }
    } catch {
      setErrorMessage("Layout updated for this preview only. Browser storage is full or disabled.");
    }
  };

  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [offerFallback, setOfferFallback] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const triggerBlobDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  };

  const handleGenerateAndDownloadPdf = async (server = false) => {
    if (!draft) return;

    setIsGeneratingPdf(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    const rawTitle = draft.formData.courseTitle || draft.formData.assignmentTitle || draft.templateName || "cover-page";
    const safeName =
      rawTitle
        .toLowerCase()
        .replace(/[^a-z0-9_-]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 60) || "cover-page";

    try {
      setOfferFallback(false);
      if (!server) {
        const blob = await renderHtmlToPdfBlobInBrowser({
          html: activeHtml, format: isLetter ? "Letter" : "A4",
        });
        triggerBlobDownload(blob, safeName + ".pdf");
        setSuccessMessage("PDF created in your browser. Download started.");
        return;
      }

      // Reconstruct built-ins from the catalogue. Never forward a user-supplied image.
      const builtin = BUILTIN_SYSTEM_LOGOS.find((logo) => logo.id === draft.logoId);
      if (draft.logoUrl && !builtin) throw new Error("Use Direct Print to keep your logo on this device.");
      const response = await fetch("/api/pdf/render", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          templateId: draft.templateId, formData: draft.formData,
          logoUrl: builtin?.signed_url, marginOptions,
        }),
      });
      if (!response.ok) {
        const reason = await response.json().catch(() => ({}));
        throw new Error(reason.error || "Server export failed. Try Direct Print.");
      }
      triggerBlobDownload(await response.blob(), safeName + ".pdf");
      setSuccessMessage("Server export complete. Download started.");
    } catch (err) {
      if (!server) {
        setOfferFallback(!draft.logoUrl || BUILTIN_SYSTEM_LOGOS.some((logo) => logo.id === draft.logoId));
        setErrorMessage("Browser export failed. Try Direct Print to save a PDF on this device.");
      } else {
        setErrorMessage(err instanceof Error ? err.message : "Try Direct Print.");
      }
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handlePrint = () => {
    if (!draft) return;
    const htmlToPrint = activeHtml;
    if (!htmlToPrint) return;

    let printFrame = document.getElementById("print-cover-frame") as HTMLIFrameElement;
    if (!printFrame) {
      printFrame = document.createElement("iframe");
      printFrame.id = "print-cover-frame";
      printFrame.setAttribute("sandbox", "allow-same-origin allow-modals");
      printFrame.style.position = "fixed";
      printFrame.style.right = "0";
      printFrame.style.bottom = "0";
      printFrame.style.width = "0";
      printFrame.style.height = "0";
      printFrame.style.border = "0";
      printFrame.style.visibility = "hidden";
      document.body.appendChild(printFrame);
    }

    const frameDoc = printFrame.contentWindow?.document;
    if (frameDoc) {
      frameDoc.open();
      frameDoc.write(htmlToPrint);
      frameDoc.close();

      setTimeout(() => {
        printFrame.contentWindow?.focus();
        printFrame.contentWindow?.print();
      }, 300);
    }
  };

  const templateSlug = resolveTemplateSlug(draft?.templateId);
  const isLetter = draft?.templateId === "22222222-2222-2222-2222-222222222222";

  return (
    <div className="space-y-6">
      {successMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMessage}</span>
          </div>

        </div>
      )}

      {errorMessage && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-900 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-red-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            className="text-red-700 font-semibold text-xs hover:underline ml-4 shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {offerFallback && errorMessage && (
        <div className="academic-card p-4 text-sm space-y-2">
          <p>Optional server export sends your cover text and layout to our PDF service for this request.</p>
          <button type="button" className="font-semibold text-indigo-700" disabled={isGeneratingPdf}
            onClick={() => handleGenerateAndDownloadPdf(true)}>Send cover details and download PDF</button>
        </div>
      )}

      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <Link
            href={draft ? `/create?template=${templateSlug}` : "/create"}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-indigo-600 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Editor</span>
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handlePrint}
            disabled={!draft}
            className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 flex items-center gap-1.5 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Direct Print</span>
          </button>

          <button
            type="button"
            onClick={() => handleGenerateAndDownloadPdf()}
            disabled={!draft || isGeneratingPdf}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            {isGeneratingPdf ? (
              <>
                <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Generating PDF...</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>Download PDF</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Empty State when no document draft exists */}
      {hasLoaded && !draft ? (
        <div className="academic-card p-10 text-center max-w-xl mx-auto space-y-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
            <FilePlus className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">No cover page to preview yet</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Fill out a cover page first, then click <strong>Preview &amp; Download PDF</strong> to inspect and export it.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <Link
              href="/create"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition-colors"
            >
              <span>Create Cover Page</span>
            </Link>
            <Link
              href="/templates"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors"
            >
              <span>Browse Templates</span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Document Canvas */}
          <div className="lg:col-span-8 flex flex-col items-center min-w-0">
            <div className="w-full flex items-center justify-between text-xs text-slate-500 mb-2 px-1">
              <span className="font-medium text-slate-700">
                {draft?.templateName || "Loading preview..."}
              </span>
              <span className="font-mono text-slate-500">
                {isLetter ? "US Letter (8.5 × 11 in)" : "A4 (210 × 297 mm)"}
              </span>
            </div>

            <div className="max-w-2xl w-full">
              <Sheet html={activeHtml} letter={isLetter} title="Rendered Cover Page Document" />
            </div>
          </div>

          {/* Right Sidebar */}
          <div className="lg:col-span-4 space-y-5 min-w-0">
            {!isInstitutional(templateSlug) && (
              <div className="academic-card p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <Frame className="w-4 h-4 text-indigo-600" />
                    <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                      Page Border
                    </h3>
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold">
                    <input
                      type="checkbox"
                      checked={marginOptions.enabled}
                      onChange={(e) =>
                        updateMargins({ ...marginOptions, enabled: e.target.checked })
                      }
                      className="rounded text-indigo-600 focus:ring-indigo-500/20 w-4 h-4"
                    />
                    <span className={marginOptions.enabled ? "text-slate-900" : "text-slate-400"}>
                      {marginOptions.enabled ? "On" : "Off"}
                    </span>
                  </label>
                </div>

                {marginOptions.enabled && (
                  <div className="space-y-3 pt-1">
                    <div>
                      <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Line Style
                      </span>
                      <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-lg text-xs font-medium text-center">
                        {(["single", "double", "triple"] as MarginStyle[]).map((style) => (
                          <button
                            key={style}
                            type="button"
                            onClick={() => updateMargins({ ...marginOptions, style })}
                            className={`py-1.5 px-2 rounded-md capitalize transition-all ${
                              marginOptions.style === style
                                ? "bg-white text-slate-900 font-bold shadow-xs"
                                : "text-slate-600 hover:text-slate-900"
                            }`}
                          >
                            {style}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Thickness
                      </span>
                      <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-lg text-xs font-medium text-center">
                        {(["narrow", "medium", "bold"] as MarginThickness[]).map((thk) => (
                          <button
                            key={thk}
                            type="button"
                            onClick={() => updateMargins({ ...marginOptions, thickness: thk })}
                            className={`py-1.5 px-2 rounded-md capitalize transition-all ${
                              marginOptions.thickness === thk
                                ? "bg-white text-slate-900 font-bold shadow-xs"
                                : "text-slate-600 hover:text-slate-900"
                            }`}
                          >
                            {thk}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Color
                      </span>
                      <div className="flex items-center gap-2">
                        {[
                          { label: "Slate", hex: "#334155" },
                          { label: "Indigo", hex: "#4f46e5" },
                          { label: "Navy", hex: "#1e3a8a" },
                          { label: "Black", hex: "#111827" },
                        ].map((c) => (
                          <button
                            key={c.hex}
                            type="button"
                            title={c.label}
                            onClick={() => updateMargins({ ...marginOptions, color: c.hex })}
                            className={`w-7 h-7 rounded-full border-2 transition-transform ${
                              marginOptions.color === c.hex
                                ? "border-indigo-600 ring-2 ring-indigo-600/30 scale-110"
                                : "border-transparent hover:scale-105"
                            }`}
                            style={{ backgroundColor: c.hex }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="academic-card p-5 space-y-3">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-2">
                Document Details
              </h3>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Paper Size</span>
                  <span className="font-semibold text-slate-900">
                    {isLetter ? "US Letter" : "ISO A4"}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Mode</span>
                  <span className="font-semibold text-slate-900">
                    {isAuthenticated ? "Signed-in Export" : "Guest Export (No Upload)"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
