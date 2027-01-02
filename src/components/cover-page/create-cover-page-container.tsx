"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import type { TemplateRow, LogoWithSignedUrl } from "@/lib/supabase/types";
import { TceaForm } from "@/components/forms/tcea-form";
import { initialTceaData, normalizeTcea, tceaValues, validateTcea } from "@/lib/templates/tcea";
import { AssignmentForm } from "@/components/forms/assignment-form";
import { assignmentValues, isInstitutional, validateAssignment } from "@/lib/templates/institutional";
import { TCEA_SAMPLE } from "@/lib/templates/system-logos";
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
import { Sheet } from "@/components/templates/sheet";
import { SavedTemplates } from "@/components/templates/saved-templates";
import type { CustomTemplate } from "@/lib/templates/custom";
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
  savedId?: string;
  accountId: string;
  initialValues: Record<string, string>;
  availableLogos: LogoWithSignedUrl[];
  initialLogoId?: string;
  defaultLogoId?: string;
  reusedTitle?: string;
  hasProfileAutofill?: boolean;
}

export function CreateCoverPageContainer({
  template,
  savedId,
  accountId,
  initialValues,
  availableLogos,
  initialLogoId,
  defaultLogoId,
  reusedTitle,
  hasProfileAutofill = false,
}: CreateCoverPageContainerProps) {
  const router = useRouter();
  const { status } = useSession();
  const isAuthenticated = status === "authenticated";

  const templateSlug = resolveTemplateSlug(template.id);
  const assignment = isInstitutional(templateSlug);
  const tcea = templateSlug === "tcea";
  const validate = tcea ? validateTcea : assignment ? validateAssignment : validateUnifiedCoverPageData;
  const draftStorageKey = `student_toolkit_draft_${templateSlug}` + (accountId ? "_" + accountId : "");

  const initialData = () => tcea ? initialTceaData(initialValues) : initialValuesToUnifiedData(initialValues, assignment);
  const [unifiedData, setUnifiedData] = useState<UnifiedCoverPageData>(initialData);

  const [logos, setLogos] = useState<LogoWithSignedUrl[]>(availableLogos);
  const [selectedLogoId, setSelectedLogoId] = useState<string | null>(
    initialLogoId ?? defaultLogoId ?? null
  );

  const [marginOptions, setMarginOptions] = useState<MarginOptions>(DEFAULT_MARGIN_OPTIONS);
  const [isSavingDefaults, setIsSavingDefaults] = useState(false);
  const [defaultsMsg, setDefaultsMsg] = useState<string | null>(null);
  const [defaultsError, setDefaultsError] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [autosaveStatus, setAutosaveStatus] = useState<string>("");

  const errorBannerRef = useRef<HTMLDivElement>(null);
  const [templateReady, setTemplateReady] = useState(!savedId);
  const applyTemplate = React.useCallback((item: CustomTemplate) => {
    setTemplateReady(true);
    setUnifiedData(tcea ? normalizeTcea(item.fields) : item.fields);
    setMarginOptions(item.layout);
    setSelectedLogoId(item.logo);
    setValidationErrors({});
  }, [tcea]);

  // Restore browser draft on mount (unless reusing a saved cover page)
  useEffect(() => {
    if (savedId || reusedTitle || typeof window === "undefined") return;
    try {
      const saved = localStorage.getItem(draftStorageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.unifiedData) {
          setUnifiedData((prev) => {
            const restored = {
              ...prev,
              ...parsed.unifiedData,
              courseDetails: {
                ...prev.courseDetails,
                ...parsed.unifiedData.courseDetails,
              },
              studentDetails: {
                ...prev.studentDetails,
                ...parsed.unifiedData.studentDetails,
                fullName: parsed.unifiedData.studentDetails?.fullName || prev.studentDetails.fullName,
                institutionName:
                  parsed.unifiedData.studentDetails?.institutionName ||
                  prev.studentDetails.institutionName,
              },
            };
            return tcea ? normalizeTcea(restored) : restored;
          });
        }
        if (parsed?.marginOptions) {
          setMarginOptions(parsed.marginOptions);
        }
        if (parsed?.selectedLogoId !== undefined && initialLogoId === undefined) {
          const id = parsed.selectedLogoId;
          if (typeof id === "string" && id.startsWith("local-")) {
            // Restore only this tab's local file when returning from preview.
            const active = JSON.parse(sessionStorage.getItem("active_cover_page") || "null");
            if (active?.draftStorageKey === draftStorageKey && active.logoId === id &&
                typeof active.logoUrl === "string" && active.logoUrl.startsWith("data:image/")) {
              setLogos((list) => list.some((logo) => logo.id === id) ? list : [{
                id, user_id: null, name: "Custom logo", storage_path: "browser-local",
                is_system: false, created_at: "", signed_url: active.logoUrl,
              }, ...list]);
              setSelectedLogoId(id);
            } else {
              setSelectedLogoId(null);
              setDefaultsError("Re-select the custom logo. Images are kept in the current tab only.");
            }
          } else {
            setSelectedLogoId(id);
          }
        }
      }
    } catch {
      // Ignore corrupt browser draft
    }
  }, [draftStorageKey, reusedTitle, initialLogoId, savedId, tcea]);

  // Autosave draft to browser localStorage
  useEffect(() => {
    if (!templateReady || typeof window === "undefined") return;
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
  }, [draftStorageKey, unifiedData, marginOptions, selectedLogoId, templateReady]);

  const handleUnifiedChange = (updated: UnifiedCoverPageData) => {
    setTemplateReady(true);
    setUnifiedData(updated);
    if (Object.keys(validationErrors).length > 0) {
      const next = validate(updated);
      setValidationErrors(next.errors);
    }
  };

  const selectedLogo = logos.find((l) => l.id === selectedLogoId);
  const selectedLogoUrl = selectedLogo?.signed_url || null;

  const flatValues = useMemo<Record<string, string>>(
    () => tcea ? tceaValues(unifiedData)
      : assignment ? { ...assignmentValues(unifiedData) } : unifiedDataToFlatValues(unifiedData),
    [unifiedData, assignment, tcea]
  );

  const livePreviewHtml = tcea ? "" : renderTemplateHtml({
    htmlTemplate: template.html_template,
    formData: flatValues,
    logoUrl: selectedLogoUrl,
    marginOptions,
  });

  const handleProceedToPreview = () => {
    const validation = validate(unifiedData);
    if (!validation.valid) {
      setValidationErrors(validation.errors);
      errorBannerRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    setValidationErrors({});

    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(draftStorageKey, JSON.stringify({ unifiedData, marginOptions, selectedLogoId }));
      } catch { /* Tab storage may still work. */ }
      try {
        sessionStorage.setItem("active_cover_page", JSON.stringify({
          templateId: template.id,
          templateName: template.name,
          draftStorageKey,
          formData: flatValues,
          logoId: selectedLogoId,
          logoUrl: selectedLogoUrl,
          marginOptions,
        }));
      } catch {
        setDefaultsError("Could not open the preview. Allow tab storage or choose a smaller logo.");
        return;
      }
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
    setTemplateReady(true);
    setUnifiedData(initialData());
    setValidationErrors({});
    setSelectedLogoId(defaultLogoId ?? null);
    setMarginOptions(DEFAULT_MARGIN_OPTIONS);
    setAutosaveStatus("Draft reset");
  };

  const templateOptions = (
    <>
      <SavedTemplates editor={{
        slug: templateSlug, savedId, layout: marginOptions, fields: unifiedData,
        logo: selectedLogoId, onApply: applyTemplate,
      }} />

      {/* Logo Picker */}
      <LogoPicker
        availableLogos={logos}
        selectedLogoId={selectedLogoId}
        onSelectLogo={(id) => setSelectedLogoId(id)}
        onLogosUpdated={(updated) => setLogos(updated)}
      />

      {selectedLogoId === TCEA_SAMPLE.id && (
        <p className="text-xs text-slate-600">
          This is a sample TCEA emblem. Choose Add Custom Logo to use the official artwork.
        </p>
      )}
    </>
  );

  return (
    <div className={tcea ? "w-full max-w-4xl mx-auto space-y-6" : "grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"}>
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
                Active Template {hasProfileAutofill ? "· Profile Autofilled" : ""}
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

        {tcea && <TceaForm data={unifiedData} onChange={handleUnifiedChange} errors={validationErrors} />}

        {tcea ? (
          <details className="space-y-4">
            <summary className="cursor-pointer text-sm font-semibold text-indigo-700 py-2">
              Logo and saved templates
            </summary>
            <div className="space-y-6">{templateOptions}</div>
          </details>
        ) : templateOptions}

        {/* The institutional assignments have fixed, borderless page layouts. */}
        {!assignment && (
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

            <div className="grid grid-cols-2 gap-3 text-xs font-semibold text-slate-700">
              <label>Text margin
                <select className="mt-1 p-2 border rounded-lg w-full" value={marginOptions.inset ?? 10}
                  onChange={(e) => setMarginOptions({ ...marginOptions, inset: Number(e.target.value) as 8 | 10 | 15 })}>
                  <option value={8}>18 mm</option>
                  <option value={10}>20 mm</option>
                  <option value={15}>25 mm</option>
                </select>
              </label>
              <label>Typeface
                <select className="mt-1 p-2 border rounded-lg w-full" value={marginOptions.font ?? "default"}
                  onChange={(e) => setMarginOptions({ ...marginOptions, font: e.target.value as MarginOptions["font"] })}>
                  <option value="default">Template default</option>
                  <option value="serif">Serif</option>
                  <option value="sans">Sans serif</option>
                </select>
              </label>
            </div>

            {marginOptions.enabled && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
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
        )}

        {tcea ? null : assignment ? (
          <AssignmentForm data={unifiedData} onChange={handleUnifiedChange} errors={validationErrors} />
        ) : (
          <UnifiedCoverPageForm data={unifiedData} onChange={handleUnifiedChange} errors={validationErrors} />
        )}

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

      <div className={tcea ? "" : "lg:col-span-5 space-y-4 lg:sticky lg:top-6 min-w-0"}>
        {!tcea && (
          <>
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
              <span className="flex items-center gap-1.5 text-indigo-600">
                <span className="w-2 h-2 rounded-full bg-indigo-600" />
                Live Sheet Preview
              </span>
              <span className="font-mono text-slate-500">
                {template.id === "22222222-2222-2222-2222-222222222222" ? "US Letter" : "A4"}
              </span>
            </div>

            <Sheet html={livePreviewHtml} title="Cover Page Live Preview" letter={templateSlug === "academic-minimal"} />
          </>
        )}

        <button
          type="button"
          onClick={handleProceedToPreview}
          className="w-full inline-flex items-center justify-center gap-2 py-3 px-6 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 shadow-sm transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
        >
          <span>Preview &amp; Download{!tcea && " PDF"}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
