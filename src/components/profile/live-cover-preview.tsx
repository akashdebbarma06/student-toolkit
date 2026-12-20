"use client";

import React from "react";
import type { ProfileFormValues } from "@/lib/validations/profile";
import { AppLogo } from "@/components/brand/app-logo";

interface LiveCoverPreviewProps {
  values: ProfileFormValues;
  uniqueUserId?: string;
}

export function LiveCoverPreview({ values, uniqueUserId }: LiveCoverPreviewProps) {
  const institution = values.institutionName || "Your Institution";
  const fullName = values.fullName || "Your Name";
  const course = values.courseDetails || "Your Course / Program";
  const academicYear = values.academicYear || "Academic Session";
  const studentId = values.studentId || "";
  const rollNo = values.rollNo || "";
  const dept = values.departmentCode || "Department";

  return (
    <div className="lg:sticky lg:top-6 space-y-3">
      <div className="flex items-center justify-between px-1">
        <span className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
          Profile Preview
        </span>
        <span className="text-xs px-2 py-0.5 rounded bg-slate-200/80 text-slate-700 font-mono">
          A4
        </span>
      </div>

      <div className="w-full bg-white rounded-xl border border-slate-300 shadow-sm overflow-hidden aspect-[1/1.414] p-6 sm:p-8 flex flex-col justify-between select-none font-serif text-slate-900">
        <div className="flex justify-between items-start gap-2 text-xs font-sans text-slate-500 border-b border-slate-100 pb-2">
          <div className="min-w-0">
            <span className="font-semibold text-indigo-700 uppercase">Assignment</span>
            <div className="text-xs text-slate-700 font-medium truncate">
              {institution}
            </div>
          </div>
          <div className="text-right font-mono text-xs text-slate-500 shrink-0">
            {academicYear}
          </div>
        </div>

        <div className="my-auto text-center space-y-3 py-4">
          <div className="flex justify-center">
            <AppLogo size="md" />
          </div>
          <div className="space-y-1 max-w-sm mx-auto">
            <h3 className="text-base font-bold text-slate-900 leading-snug">
              Assignment Cover Sheet Title
            </h3>
            <p className="text-xs text-slate-500 italic">
              Course &amp; submission details appear here
            </p>
          </div>
        </div>

        <div className="space-y-3 pt-4 border-t border-slate-100 font-sans">
          <div className="text-center space-y-1">
            <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
              Submitted By
            </p>
            <p className="text-sm font-bold text-slate-900 truncate">{fullName}</p>
            <p className="text-xs text-slate-600 truncate">{course}</p>

            {(studentId || rollNo || uniqueUserId) && (
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                {studentId && (
                  <span className="text-xs font-mono text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                    ID: {studentId}
                  </span>
                )}
                {rollNo && (
                  <span className="text-xs font-mono text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                    Roll: {rollNo}
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="flex justify-between items-center text-xs text-slate-500 pt-2 border-t border-slate-100">
            <span className="truncate">{dept}</span>
            <span className="shrink-0">Submission Date</span>
          </div>
        </div>
      </div>
    </div>
  );
}
