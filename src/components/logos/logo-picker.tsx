"use client";

import React, { useState, useRef } from "react";
import { useSession } from "next-auth/react";
import type { LogoWithSignedUrl } from "@/lib/supabase/types";
import { uploadStudentLogoAction, deleteStudentLogoAction } from "@/actions/logos";
import {
  Building,
  Upload,
  CheckCircle2,
  Trash2,
  X,
  FileImage,
  AlertCircle,
  Loader2,
  Ban,
} from "lucide-react";

interface LogoPickerProps {
  availableLogos: LogoWithSignedUrl[];
  selectedLogoId: string | null;
  onSelectLogo: (logoId: string | null, logo: LogoWithSignedUrl | null) => void;
  onLogosUpdated?: (logos: LogoWithSignedUrl[]) => void;
}

const ALLOWED_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "image/svg+xml",
]);

function hasUnsafeSvgMarkup(svg: string): boolean {
  return (
    /<script\b/i.test(svg) ||
    /javascript:/i.test(svg) ||
    /\bon\w+\s*=/i.test(svg) ||
    /<iframe|<embed|<object/i.test(svg)
  );
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read selected file."));
    reader.readAsDataURL(file);
  });
}

export function LogoPicker({
  availableLogos: initialLogos,
  selectedLogoId,
  onSelectLogo,
  onLogosUpdated,
}: LogoPickerProps) {
  const { status } = useSession();
  const isAuthenticated = status === "authenticated";

  const [logos, setLogos] = useState<LogoWithSignedUrl[]>(initialLogos);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadPreviewUrl, setUploadPreviewUrl] = useState<string | null>(null);
  const [customName, setCustomName] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const prepareFile = (file: File) => {
    if (!ALLOWED_TYPES.has(file.type.toLowerCase())) {
      setUploadError("Please choose a PNG, JPG, WEBP, or SVG image.");
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setUploadError("File size exceeds the 3MB limit.");
      return;
    }

    setUploadError(null);
    setUploadFile(file);
    setUploadPreviewUrl(URL.createObjectURL(file));

    if (!customName) {
      setCustomName(file.name.replace(/\.[^/.]+$/, "").replace(/[_-]/g, " "));
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) prepareFile(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) prepareFile(file);
  };

  const addBrowserLocalLogo = async (file: File, name: string) => {
    if (file.type === "image/svg+xml" || file.name.toLowerCase().endsWith(".svg")) {
      const text = await file.text();
      if (hasUnsafeSvgMarkup(text)) {
        throw new Error("SVG files with scripts or event handlers are not allowed.");
      }
    }
    const dataUrl = await readFileAsDataUrl(file);
    const localLogo: LogoWithSignedUrl = {
      id: `local-${Date.now()}`,
      user_id: null,
      name: name || "Custom Logo",
      storage_path: "browser-local",
      is_system: false,
      created_at: new Date().toISOString(),
      signed_url: dataUrl,
    };
    const updated = [localLogo, ...logos];
    setLogos(updated);
    onLogosUpdated?.(updated);
    onSelectLogo(localLogo.id, localLogo);
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile) {
      setUploadError("Please choose an image file.");
      return;
    }

    setIsUploading(true);
    setUploadError(null);

    try {
      const displayName = customName.trim() || uploadFile.name.replace(/\.[^/.]+$/, "");

      if (!isAuthenticated) {
        // Guest mode: keep logo strictly in browser memory (no server upload)
        await addBrowserLocalLogo(uploadFile, displayName);
      } else {
        const formData = new FormData();
        formData.append("file", uploadFile);
        formData.append("name", displayName);

        const res = await uploadStudentLogoAction(formData);
        if (res.success && res.logo) {
          const updated = [res.logo, ...logos];
          setLogos(updated);
          onLogosUpdated?.(updated);
          onSelectLogo(res.logo.id, res.logo);
        } else {
          // Graceful fallback to browser-local preview if cloud storage is unavailable
          await addBrowserLocalLogo(uploadFile, displayName);
        }
      }

      setIsModalOpen(false);
      setUploadFile(null);
      setUploadPreviewUrl(null);
      setCustomName("");
    } catch (err: unknown) {
      setUploadError(err instanceof Error ? err.message : "Could not load image.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteCustomLogo = async (logo: LogoWithSignedUrl, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Remove this custom logo?")) return;

    if (logo.id.startsWith("local-")) {
      const filtered = logos.filter((l) => l.id !== logo.id);
      setLogos(filtered);
      onLogosUpdated?.(filtered);
      if (selectedLogoId === logo.id) onSelectLogo(null, null);
      return;
    }

    setDeletingId(logo.id);
    try {
      const res = await deleteStudentLogoAction(logo.id);
      if (res.success) {
        const filtered = logos.filter((l) => l.id !== logo.id);
        setLogos(filtered);
        onLogosUpdated?.(filtered);
        if (selectedLogoId === logo.id) onSelectLogo(null, null);
      } else {
        setUploadError(res.error || "Failed to delete logo.");
      }
    } catch (err) {
      console.error("Delete logo error:", err);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="academic-card p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Building className="w-4 h-4 text-indigo-600" />
            <span>Institution Logo / Crest</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Optional crest shown at the top of your cover page.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 text-xs font-semibold transition-colors"
        >
          <Upload className="w-3.5 h-3.5 text-indigo-600" />
          <span>Add Custom Logo</span>
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => onSelectLogo(null, null)}
          className={`p-3 rounded-xl border text-center transition-all flex flex-col items-center justify-center gap-2 min-h-[92px] ${
            selectedLogoId === null
              ? "border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600"
              : "border-slate-200 bg-white hover:border-slate-300"
          }`}
        >
          <Ban className="w-5 h-5 text-slate-400" />
          <span className="text-xs font-medium text-slate-700">No Logo</span>
        </button>

        {logos.map((logo) => {
          const isSelected = selectedLogoId === logo.id;
          return (
            <div
              key={logo.id}
              role="button"
              tabIndex={0}
              onClick={() => onSelectLogo(logo.id, logo)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelectLogo(logo.id, logo);
                }
              }}
              className={`relative p-3 rounded-xl border text-center cursor-pointer transition-all flex flex-col items-center justify-between gap-2 min-h-[92px] ${
                isSelected
                  ? "border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600"
                  : "border-slate-200 bg-white hover:border-slate-300"
              }`}
            >
              {isSelected && (
                <CheckCircle2 className="w-4 h-4 text-indigo-600 absolute top-2 right-2" />
              )}

              {!logo.is_system && (
                <button
                  type="button"
                  onClick={(e) => handleDeleteCustomLogo(logo, e)}
                  disabled={deletingId === logo.id}
                  title="Remove custom logo"
                  className="p-1 text-slate-400 hover:text-red-600 absolute top-1.5 left-1.5 rounded"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}

              <div className="w-10 h-10 flex items-center justify-center overflow-hidden">
                {logo.signed_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={logo.signed_url}
                    alt={logo.name}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <Building className="w-5 h-5 text-slate-400" />
                )}
              </div>

              <span className="text-xs font-medium text-slate-700 line-clamp-1 w-full">
                {logo.name}
              </span>
            </div>
          );
        })}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h4 className="text-sm font-bold text-slate-900">Add Institution Logo</h4>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {uploadError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-xs text-red-800">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <div>{uploadError}</div>
              </div>
            )}

            <form onSubmit={handleUploadSubmit} className="space-y-4">
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors ${
                  uploadPreviewUrl
                    ? "border-indigo-400 bg-indigo-50/40"
                    : "border-slate-200 hover:border-indigo-400 hover:bg-slate-50"
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/svg+xml,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />

                {uploadPreviewUrl ? (
                  <div className="flex flex-col items-center space-y-2">
                    <div className="w-20 h-20 rounded-xl bg-white border border-slate-200 p-2 flex items-center justify-center overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={uploadPreviewUrl}
                        alt="Logo preview"
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <p className="text-xs font-semibold text-slate-800">{uploadFile?.name}</p>
                    <p className="text-xs text-slate-500">
                      {((uploadFile?.size || 0) / 1024).toFixed(1)} KB &bull; Click to replace
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center space-y-2">
                    <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center">
                      <FileImage className="w-6 h-6" />
                    </div>
                    <p className="text-sm font-medium text-slate-800">
                      Click to choose or drag &amp; drop
                    </p>
                    <p className="text-xs text-slate-500">
                      SVG, PNG, JPG, or WEBP up to 3MB
                    </p>
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Logo Name</label>
                <input
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="e.g. Department Crest"
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                />
              </div>

              <p className="text-xs text-slate-500">
                {isAuthenticated
                  ? "Logos are saved privately to your account when cloud storage is connected."
                  : "In guest mode, your logo stays inside your browser session and is not uploaded to storage."}
              </p>

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  disabled={isUploading}
                  className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!uploadFile || isUploading}
                  className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors"
                >
                  {isUploading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{isUploading ? "Loading..." : "Use Logo"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
