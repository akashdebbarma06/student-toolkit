"use client";

import React, { useState } from "react";
import { ChevronDown, ChevronUp, IdCard } from "lucide-react";
import type { ProfileFormValues } from "@/lib/validations/profile";

interface ExtraIdentifiersSectionProps {
  values: ProfileFormValues;
  onChange: (field: keyof ProfileFormValues, value: string) => void;
}

export function ExtraIdentifiersSection({
  values,
  onChange,
}: ExtraIdentifiersSectionProps) {
  const [isOpen, setIsOpen] = useState(true);

  return (
    <div className="academic-card p-6 space-y-4">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between text-left focus:outline-none"
      >
        <div className="flex items-center gap-2.5">
          <IdCard className="w-4 h-4 text-indigo-600" />
          <span className="text-sm font-semibold text-slate-800">
            Optional Student IDs &amp; Department
          </span>
        </div>

        <div className="p-1 rounded text-slate-400 hover:text-slate-600">
          {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </div>
      </button>

      {isOpen && (
        <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="studentId" className="block text-[13px] font-semibold text-slate-700 mb-1.5">
              Student ID
            </label>
            <input
              id="studentId"
              type="text"
              value={values.studentId || ""}
              onChange={(e) => onChange("studentId", e.target.value)}
              placeholder="e.g. CS24B1044"
              className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all"
            />
          </div>

          <div>
            <label htmlFor="rollNo" className="block text-[13px] font-semibold text-slate-700 mb-1.5">
              Roll Number
            </label>
            <input
              id="rollNo"
              type="text"
              value={values.rollNo || ""}
              onChange={(e) => onChange("rollNo", e.target.value)}
              placeholder="e.g. 24"
              className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all"
            />
          </div>

          <div>
            <label htmlFor="enrollmentNo" className="block text-[13px] font-semibold text-slate-700 mb-1.5">
              Enrollment No.
            </label>
            <input
              id="enrollmentNo"
              type="text"
              value={values.enrollmentNo || ""}
              onChange={(e) => onChange("enrollmentNo", e.target.value)}
              placeholder="e.g. ENR-2026-0142"
              className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all"
            />
          </div>

          <div>
            <label htmlFor="registrationNo" className="block text-[13px] font-semibold text-slate-700 mb-1.5">
              Registration No.
            </label>
            <input
              id="registrationNo"
              type="text"
              value={values.registrationNo || ""}
              onChange={(e) => onChange("registrationNo", e.target.value)}
              placeholder="e.g. REG-882910"
              className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="departmentCode" className="block text-[13px] font-semibold text-slate-700 mb-1.5">
              Department
            </label>
            <input
              id="departmentCode"
              type="text"
              value={values.departmentCode || ""}
              onChange={(e) => onChange("departmentCode", e.target.value)}
              placeholder="e.g. Department of Computer Science"
              className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all"
            />
          </div>
        </div>
      )}
    </div>
  );
}
