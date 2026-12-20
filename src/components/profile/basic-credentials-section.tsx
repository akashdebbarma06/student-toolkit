"use client";

import React from "react";
import { User, Building2, GraduationCap, Hash } from "lucide-react";
import type { ProfileFormValues } from "@/lib/validations/profile";

interface BasicCredentialsSectionProps {
  values: ProfileFormValues;
  onChange: (field: keyof ProfileFormValues, value: string) => void;
  uniqueUserId?: string;
}

export function BasicCredentialsSection({
  values,
  onChange,
  uniqueUserId,
}: BasicCredentialsSectionProps) {
  return (
    <div className="academic-card p-6 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-indigo-600 font-semibold text-sm">
            <User className="w-4 h-4 shrink-0" />
            <span>Basic Student Details</span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Used to pre-fill new cover pages when you are signed in.
          </p>
        </div>

        {uniqueUserId && (
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-100 rounded-lg border border-slate-200 text-xs font-mono text-slate-700 shrink-0 whitespace-nowrap">
            <span className="text-slate-500">ID:</span>
            <span className="font-semibold text-indigo-700">{uniqueUserId}</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <label htmlFor="fullName" className="block text-[13px] font-semibold text-slate-700 mb-1.5">
            Full Name <span className="text-indigo-600">*</span>
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
              <User className="w-4 h-4" />
            </div>
            <input
              id="fullName"
              type="text"
              required
              value={values.fullName}
              onChange={(e) => onChange("fullName", e.target.value)}
              placeholder="e.g. Priya Sharma"
              className="w-full pl-9 pr-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all"
            />
          </div>
        </div>

        <div>
          <label htmlFor="academicYear" className="block text-[13px] font-semibold text-slate-700 mb-1.5">
            Academic Session / Year <span className="text-indigo-600">*</span>
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
              <Hash className="w-4 h-4" />
            </div>
            <input
              id="academicYear"
              type="text"
              required
              value={values.academicYear}
              onChange={(e) => onChange("academicYear", e.target.value)}
              placeholder="e.g. 2026-2027"
              className="w-full pl-9 pr-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all"
            />
          </div>
        </div>

        <div className="md:col-span-2">
          <label htmlFor="institutionName" className="block text-[13px] font-semibold text-slate-700 mb-1.5">
            School / College / University <span className="text-indigo-600">*</span>
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
              <Building2 className="w-4 h-4" />
            </div>
            <input
              id="institutionName"
              type="text"
              required
              value={values.institutionName}
              onChange={(e) => onChange("institutionName", e.target.value)}
              placeholder="e.g. National Institute of Technology"
              className="w-full pl-9 pr-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all"
            />
          </div>
        </div>

        <div className="md:col-span-2">
          <label htmlFor="courseDetails" className="block text-[13px] font-semibold text-slate-700 mb-1.5">
            Course / Program <span className="text-indigo-600">*</span>
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
              <GraduationCap className="w-4 h-4" />
            </div>
            <input
              id="courseDetails"
              type="text"
              required
              value={values.courseDetails}
              onChange={(e) => onChange("courseDetails", e.target.value)}
              placeholder="e.g. B.Tech Computer Science"
              className="w-full pl-9 pr-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
