"use client";

import React from "react";
import { ArrowRight, Loader2, Shield } from "lucide-react";

interface AutofillReadinessGaugeProps {
  percentage: number;
  isSaving: boolean;
  onSave: (redirectAfter: boolean) => void;
}

export function AutofillReadinessGauge({
  percentage,
  isSaving,
  onSave,
}: AutofillReadinessGaugeProps) {
  return (
    <div className="space-y-5">
      <div className="academic-card p-5 bg-white flex items-center gap-4 border border-slate-200">
        <div className="relative w-12 h-12 shrink-0 flex items-center justify-center">
          <svg className="w-12 h-12 -rotate-90" viewBox="0 0 36 36">
            <path
              className="text-slate-200"
              strokeWidth="3"
              stroke="currentColor"
              fill="none"
              d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
            />
            <path
              className="text-indigo-600"
              strokeDasharray={`${percentage}, 100`}
              strokeWidth="3"
              strokeLinecap="round"
              stroke="currentColor"
              fill="none"
              d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
            />
          </svg>
          <span className="absolute text-xs font-bold text-slate-800 font-mono">
            {percentage}%
          </span>
        </div>

        <div>
          <p className="text-sm font-bold text-slate-900">
            {percentage}% Profile Complete
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            Filled fields automatically pre-populate your cover page forms.
          </p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-3">
        <button
          type="button"
          onClick={() => onSave(false)}
          disabled={isSaving}
          className="w-full sm:w-auto px-5 py-3 border border-slate-300 rounded-lg text-sm font-semibold text-slate-700 bg-white hover:bg-slate-50 transition-colors disabled:opacity-60"
        >
          {isSaving ? "Saving..." : "Save Profile"}
        </button>

        <button
          type="button"
          onClick={() => onSave(true)}
          disabled={isSaving}
          className="w-full sm:flex-1 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition-colors disabled:opacity-60"
        >
          {isSaving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Saving...</span>
            </>
          ) : (
            <>
              <span>Save &amp; Go to Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </div>

      <div className="flex items-center justify-center gap-2 text-xs text-slate-500">
        <Shield className="w-3.5 h-3.5 text-slate-400" />
        <span>Stored securely for your account only.</span>
      </div>
    </div>
  );
}
