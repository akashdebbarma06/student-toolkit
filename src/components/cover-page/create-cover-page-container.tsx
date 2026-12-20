"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import type { TemplateRow, LogoWithSignedUrl } from "@/lib/supabase/types";
import { UnifiedCoverPageForm } from "@/components/forms/unified-cover-page-form";
import {
  initialValuesToUnifiedData,
  unifiedDataToFlatValues,
  validateUnifiedCoverPageData,
  type UnifiedCoverPageData,
} from "@/lib/types/cover-page";
import {
  renderTemplateHtml,
  DEFAULT_MARGIN_OPTIONS,
  type MarginOptions,
  type MarginStyle,
  type MarginThickness,
} from "@/lib/templates/render-html";
import { resolveTemplateSlug } from "@/lib/templates/slugs";
import { LogoPicker } from "@/components/logos/logo-picker";
import { AppLogo } from "@/components/brand/app-logo";
import { saveAutofillDefaultsAction } from "@/actions/profile";
import {
  CheckCircle2,
  ArrowRight,
  BookmarkCheck,
  Loader2,
  Copy,
  Frame,
  AlertCircle,
  Save,
} from "lucide-react";

interface CreateCoverPageContainerProps {
  template: TemplateRow;
  initialValues: Record<string, string>;
  availableLogos: LogoWithSignedUrl[];
  initialLogoId?: string;
  reusedTitle?: string;
  hasProfileAutofill?: boolean;
}

export function CreateCoverPageContainer({
  template,
  initialValues,
  availableLogos,
  initialLogoId,
  reusedTitle,
  hasProfileAutofill = false,
}: CreateCoverPageContainerProps) {
  const router = useRouter();
  const { status } = useSession();
  const isAuthenticated = status === "authenticated";

  const templateSlug = resolveTemplateSlug(template.id);
  const draftStorageKey = `student_toolkit_draft_${templateSlug}`;

  const [unifiedData, setUnifiedData] = useState<UnifiedCoverPageData>(() =>
    initialValuesToUnifiedData(initialValues)
  );

  const [logos, setLogos] = useState<LogoWithSignedUrl[]>(availableLogos);
  const [selectedLogoId, setSelectedLogoId] = useState<string | null>(
    initialLogoId !== undefined ? initialLogoId : null
  );

  const [marginOptions, setMarginOptions] = useState<MarginOptions>(DEFAULT_MARGIN_OPTIONS);
  const [isSavingDefaults, setIsSavingDefaults] = useState(false);
  const [defaultsMsg, setDefaultsMsg] = useState<string | null>(null);
  const [defaultsError, setDefaultsError] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [autosaveStatus, setAutosaveStatus] = useState<string>("");

  const previewContainerRef = useRef<HTMLDivElement>(null);
  const errorBannerRef = useRef<HTMLDivElement>(null);
  const [previewScale, setPreviewScale] = useState<number>(0.48);

  // Restore browser draft on mount (unless reusing a saved cover page)
  useEffect(() => {
    if (reusedTitle || typeof window === "undefined") return;
    try {
      const saved = localStorage.getItem(draftStorageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.unifiedData) {
          setUnifiedData((prev) => ({
            ...prev,
            ...parsed.unifiedData,
            studentDetails: {
              ...prev.studentDetails,
              ...parsed.unifiedData.studentDetails,
              fullName: parsed.unifiedData.studentDetails?.fullName || prev.studentDetails.fullName,
              institutionName:
                parsed.unifiedData.studentDetails?.institutionName ||
                prev.studentDetails.institutionName,
            },
          }));
        }
        if (parsed?.marginOptions) {
          setMarginOptions(parsed.marginOptions);
        }
        if (parsed?.selectedLogoId !== undefined && initialLogoId === undefined) {
          setSelectedLogoId(parsed.selectedLogoId);
        }
      }
    } catch {
      // Ignore corrupt browser draft
    }
  }, [draftStorageKey, reusedTitle, initialLogoId]);

  // Autosave draft to browser localStorage
  useEffect(() => {
    if (typeof window === "undefined") return;
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(
          draftStorageKey,
          JSON.stringify({ unifiedData, marginOptions, selectedLogoId })
        );
        setAutosaveStatus("Draft saved in this browser");
      } catch {
        // Ignore storage quota errors
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [draftStorageKey, unifiedData, marginOptions, selectedLogoId]);

  useEffect(() => {
    const updateScale = () => {
      if (previewContainerRef.current) {
        const containerWidth = previewContainerRef.current.clientWidth;
        if (containerWidth > 0) {
          setPreviewScale(containerWidth / 794);
        }
      }
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    if (previewContainerRef.current) {
      observer.observe(previewContainerRef.current);
    }
    window.addEventListener("resize", updateScale);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateScale);
    };
  }, []);

  const handleUnifiedChange = (updated: UnifiedCoverPageData) => {
    setUnifiedData(updated);
    if (Object.keys(validationErrors).length > 0) {
      const next = validateUnifiedCoverPageData(updated);
      setValidationErrors(next.errors);
    }
  };

  const selectedLogo = logos.find((l) => l.id === selectedLogoId);
  const selectedLogoUrl = selectedLogo?.signed_url || null;

  const flatValues = useMemo(
    () => unifiedDataToFlatValues(unifiedData),
    [unifiedData]
  );

  const livePreviewHtml = renderTemplateHtml({
    htmlTemplate: template.html_template,
    formData: flatValues,
    logoUrl: selectedLogoUrl,
    marginOptions,
  });

  const handleProceedToPreview = () => {
    const validation = validateUnifiedCoverPageData(unifiedData);
    if (!validation.valid) {
      setValidationErrors(validation.errors);
      errorBannerRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    setValidationErrors({});

    if (typeof window !== "undefined") {
      sessionStorage.setItem(
        "active_cover_page",
        JSON.stringify({
          templateId: template.id,
          templateName: template.name,
          rawHtmlTemplate: template.html_template,
          unifiedData,
          formData: flatValues,
          logoId: selectedLogoId,
          logoUrl: selectedLogoUrl,
          marginOptions,
          html: livePreviewHtml,
        })
      );
    }
    router.push(`/preview?template=${templateSlug}`);
  };

  const handleSaveDefaults = async () => {
    setIsSavingDefaults(true);
    setDefaultsMsg(null);
    setDefaultsError(null);
    try {
      const res = await saveAutofillDefaultsAction(flatValues);
      if (res.success) {
        setDefaultsMsg("Profile defaults saved to your account.");
        setTimeout(() => setDefaultsMsg(null), 5000);
      } else {
        setDefaultsError(res.error || "Could not save defaults right now.");
      }
    } catch {
      setDefaultsError("Could not save defaults right now.");
    } finally {
      setIsSavingDefaults(false);
    }
  };

  const handleResetForm = () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem(draftStorageKey);
    }
    setUnifiedData(initialValuesToUnifiedData(initialValues));
    setValidationErrors({});
    setAutosaveStatus("Draft reset");
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left Column: Form, Logo, Margins */}
      <div className="lg:col-span-7 space-y-6 min-w-0">
        {reusedTitle && (
          <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-200 text-sm text-indigo-950 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Copy className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>
                Duplicating: <strong>&ldquo;{reusedTitle}&rdquo;</strong>
              </span>
            </div>
            <button
              type="button"
              onClick={handleResetForm}
              className="text-indigo-700 hover:underline font-semibold text-xs"
            >
              Reset Form
            </button>
          </div>
        )}

        {defaultsMsg && (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{defaultsMsg}</span>
          </div>
        )}

        {defaultsError && (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900 flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{defaultsError}</span>
          </div>
        )}

        {Object.keys(validationErrors).length > 0 && (
          <div
            ref={errorBannerRef}
            className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-900 flex items-start gap-3"
          >
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Please complete the highlighted required fields</p>
              <p className="text-red-700 text-xs mt-0.5">
                {Object.values(validationErrors).length} required field
                {Object.values(validationErrors).length === 1 ? "" : "s"} missing below.
              </p>
            </div>
          </div>
        )}

        {/* Active Template Toolbar */}
        <div className="p-4 bg-white border border-slate-200 rounded-xl flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <AppLogo size="sm" />
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500">
                Active Template {hasProfileAutofill ? "• Profile Autofilled" : ""}
              </p>
              <h2 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                {template.name}
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isAuthenticated && (
              <button
                type="button"
                onClick={handleSaveDefaults}
                disabled={isSavingDefaults}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 text-xs font-semibold transition-colors disabled:opacity-50"
              >
                {isSavingDefaults ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-600" />
                ) : (
                  <BookmarkCheck className="w-3.5 h-3.5 text-indigo-600" />
                )}
                <span>Save Defaults</span>
              </button>
            )}

            <Link
              href="/templates"
              className="inline-flex items-center px-3 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-xs font-semibold transition-colors"
            >
              Change Template
            </Link>
          </div>
        </div>

        {/* Logo Picker */}
        <LogoPicker
          availableLogos={logos}
          selectedLogoId={selectedLogoId}
          onSelectLogo={(id) => setSelectedLogoId(id)}
          onLogosUpdated={(updated) => setLogos(updated)}
        />

        {/* Page Border Controls */}
        <div className="academic-card p-5 bg-white space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Frame className="w-4 h-4 text-indigo-600" />
              <h3 className="text-sm font-bold text-slate-900">Page Border</h3>
            </div>
            <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold">
              <input
                type="checkbox"
                checked={marginOptions.enabled}
                onChange={(e) =>
                  setMarginOptions((prev) => ({ ...prev, enabled: e.target.checked }))
                }
                className="rounded text-indigo-600 focus:ring-indigo-500/20 w-4 h-4"
              />
              <span className={marginOptions.enabled ? "text-slate-900" : "text-slate-400"}>
                {marginOptions.enabled ? "Border On" : "No Border"}
              </span>
            </label>
          </div>

          {marginOptions.enabled && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Style
                </label>
                <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg text-xs font-medium text-center">
                  {(["single", "double", "triple"] as MarginStyle[]).map((style) => (
                    <button
                      key={style}
                      type="button"
                      onClick={() => setMarginOptions((prev) => ({ ...prev, style }))}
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
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Thickness
                </label>
                <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg text-xs font-medium text-center">
                  {(["narrow", "medium", "bold"] as MarginThickness[]).map((thk) => (
                    <button
                      key={thk}
                      type="button"
                      onClick={() => setMarginOptions((prev) => ({ ...prev, thickness: thk }))}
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
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Color
                </label>
                <div className="flex items-center gap-2 pt-1">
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
                      onClick={() => setMarginOptions((prev) => ({ ...prev, color: c.hex }))}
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

        {/* Cover Page Form */}
        <UnifiedCoverPageForm
          data={unifiedData}
          onChange={handleUnifiedChange}
          errors={validationErrors}
        />

        {autosaveStatus && (
          <div className="flex items-center justify-between text-xs text-slate-500 px-1">
            <span className="inline-flex items-center gap-1.5">
              <Save className="w-3.5 h-3.5 text-slate-400" />
              {autosaveStatus}
            </span>
            <button
              type="button"
              onClick={handleResetForm}
              className="text-slate-500 hover:text-slate-800 underline"
            >
              Clear draft
            </button>
          </div>
        )}
      </div>

      {/* Right Column: Live Preview */}
      <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-6 min-w-0">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
          <span className="flex items-center gap-1.5 text-indigo-600">
            <span className="w-2 h-2 rounded-full bg-indigo-600" />
            Live Sheet Preview
          </span>
          <span className="font-mono text-slate-500">
            {template.id === "22222222-2222-2222-2222-222222222222" ? "US Letter" : "A4"}
          </span>
        </div>

        <div
          ref={previewContainerRef}
          className="w-full bg-white rounded-xl border border-slate-300 shadow-lg overflow-hidden aspect-[1/1.414] relative"
        >
          <div
            style={{
              width: "794px",
              height: "1123px",
              transform: `scale(${previewScale})`,
              transformOrigin: "top left",
            }}
            className="absolute top-0 left-0 bg-white"
          >
            <iframe
              srcDoc={livePreviewHtml}
              title="Cover Page Live Preview"
              className="w-[794px] h-[1123px] border-0 pointer-events-none select-none bg-white"
              sandbox="allow-same-origin"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={handleProceedToPreview}
          className="w-full inline-flex items-center justify-center gap-2 py-3 px-6 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 shadow-sm transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
        >
          <span>Preview &amp; Download PDF</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
