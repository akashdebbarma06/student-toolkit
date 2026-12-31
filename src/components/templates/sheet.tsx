"use client";

import { useEffect, useRef, useState } from "react";
import { getFallbackTemplateByIdOrSlug } from "@/lib/templates/defaults";
import { renderTemplateHtml } from "@/lib/templates/render-html";
import { BUILTIN_SYSTEM_LOGOS } from "@/lib/templates/system-logos";

interface SheetProps {
  html: string;
  title: string;
  letter?: boolean;
}

export function Sheet({ html, title, letter }: SheetProps) {
  const frame = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  const [width, height] = letter ? [816, 1056] : [794, 1123];

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / width));
    if (frame.current) observer.observe(frame.current);
    return () => observer.disconnect();
  }, [width]);

  return (
    <div ref={frame} className="relative overflow-hidden bg-white shadow-md ring-1 ring-slate-200 w-full"
      style={{ aspectRatio: width + " / " + height }}>
      <iframe title={title} srcDoc={html} sandbox="" tabIndex={-1}
        className="absolute inset-0 origin-top-left pointer-events-none border-0"
        style={{ width, height, transform: "scale(" + scale + ")" }} />
    </div>
  );
}

export function TemplateSample({ id }: { id: string }) {
  const template = getFallbackTemplateByIdOrSlug(id);
  const html = renderTemplateHtml({
    htmlTemplate: template.html_template,
    formData: {
      institutionName: template.sampleInstitution,
      department: "Department of Computer Science",
      assignmentTitle: template.sampleTitle,
      fullName: "Student Name",
      studentId: "Student ID",
      subject: "Course Name",
      submissionType: template.slug === "technical-laboratory" ? "Lab Report" : "Assignment",
      facultyHtml: "Faculty Name",
      submissionDate: "Submission Date",
      semester: "Semester",
      session: "Academic Year",
    },
    logoUrl: BUILTIN_SYSTEM_LOGOS[0].signed_url,
  });
  return (
    <div className="bg-slate-50 p-4 rounded-lg">
      <div className="mb-3 flex justify-between text-xs text-slate-600">
        <span>{template.category}</span><span>{template.formatBadge}</span>
      </div>
      <div className="max-w-[215px] mx-auto">
        <Sheet html={html} title={template.name + " sample"} letter={template.formatBadge === "Letter"} />
      </div>
    </div>
  );
}
