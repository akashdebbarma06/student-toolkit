"use client";

import React, { useState } from "react";
import { signOut } from "next-auth/react";
import { Download, Trash2, AlertTriangle, Loader2, CheckCircle2 } from "lucide-react";

interface AccountSettingsClientProps {
  email: string;
  provider?: string;
}

export function AccountSettingsClient({ email, provider }: AccountSettingsClientProps) {
  const [isExporting, setIsExporting] = useState(false);
  const [exportMessage, setExportMessage] = useState<string | null>(null);
  const [confirmText, setConfirmText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleExport = async () => {
    setIsExporting(true);
    setError(null);
    setExportMessage(null);
    try {
      const res = await fetch("/api/account/export");
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Could not export data.");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "student-toolkit-data-export.json";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      setExportMessage("Your data export has been downloaded.");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not export data.");
    } finally {
      setIsExporting(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (confirmText !== "DELETE") return;
    setIsDeleting(true);
    setError(null);
    try {
      const res = await fetch("/api/account/delete", { method: "DELETE" });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Could not delete account.");
      }
      if (typeof window !== "undefined") {
        localStorage.clear();
        sessionStorage.clear();
      }
      await signOut({ callbackUrl: "/" });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not delete account.");
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-900">
          {error}
        </div>
      )}

      {exportMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{exportMessage}</span>
        </div>
      )}

      {/* Account Info */}
      <div className="academic-card p-6 space-y-3">
        <h2 className="text-base font-bold text-slate-900">Account Details</h2>
        <div className="text-sm text-slate-600 space-y-1">
          <p>
            <strong className="text-slate-800">Email:</strong> {email}
          </p>
          {provider && (
            <p>
              <strong className="text-slate-800">Sign-in provider:</strong>{" "}
              <span className="capitalize">{provider}</span>
            </p>
          )}
        </div>
      </div>

      {/* Data Export */}
      <div className="academic-card p-6 space-y-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">Export Your Data</h2>
          <p className="text-sm text-slate-600 mt-1">
            Download a JSON copy of your account details, saved profile, cover page records, and custom logo metadata.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExport}
          disabled={isExporting}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 text-sm font-semibold transition-colors disabled:opacity-50"
        >
          {isExporting ? (
            <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
          ) : (
            <Download className="w-4 h-4 text-indigo-600" />
          )}
          <span>{isExporting ? "Preparing Export..." : "Download Data (JSON)"}</span>
        </button>
      </div>

      {/* Account Deletion */}
      <div className="academic-card p-6 border-red-200 space-y-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div>
            <h2 className="text-base font-bold text-red-950">Delete Account</h2>
            <p className="text-sm text-slate-600 mt-1">
              Permanently delete your account, saved profile, custom logos, and generated PDF files. This cannot be undone.
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <label htmlFor="delete-confirm" className="block text-xs font-semibold text-slate-700">
            Type <span className="font-mono text-red-700">DELETE</span> to confirm
          </label>
          <input
            id="delete-confirm"
            type="text"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            placeholder="DELETE"
            className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
          />
        </div>

        <button
          type="button"
          onClick={handleDeleteAccount}
          disabled={confirmText !== "DELETE" || isDeleting}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-red-600 text-white hover:bg-red-700 text-sm font-semibold transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {isDeleting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Trash2 className="w-4 h-4" />
          )}
          <span>{isDeleting ? "Deleting..." : "Permanently Delete Account"}</span>
        </button>
      </div>
    </div>
  );
}
