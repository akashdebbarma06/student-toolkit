"use client";

import { assignmentFields, assignmentValues, withAssignmentValues } from "@/lib/templates/institutional";
import type { UnifiedCoverPageData } from "@/lib/types/cover-page";

const sections = [
  ["course", "Course details"],
  ["faculty", "Submitted to"],
  ["personal", "Submitted by"],
  ["assignment", "Submission"],
] as const;

interface Props {
  data: UnifiedCoverPageData;
  onChange: (updated: UnifiedCoverPageData) => void;
  errors: Record<string, string>;
}

export function AssignmentForm({ data, onChange, errors }: Props) {
  const fields = assignmentValues(data);
  return (
    <div className="space-y-5">
      {sections.map(([section, title]) => (
        <section key={section} className="academic-card p-5 space-y-4">
          <h3 className="font-bold text-sm border-b pb-3">{title}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {assignmentFields.filter((field) => field.section === section).map((field) => (
              <label key={field.name} className={"tool-label " +
                (["courseTitle", "facultyDepartment", "studentName", "submissionDate"].includes(field.name)
                  ? "sm:col-span-2" : "")}>
                <span>{field.label}{field.required ? " *" : ""}</span>
                <input className="tool-input" type={field.type} name={field.name} id={field.name}
                  maxLength={150} required={field.required} aria-invalid={!!errors[field.name]}
                  value={fields[field.name]}
                  onChange={(event) => onChange(withAssignmentValues(data, {
                    ...fields, [field.name]: event.target.value,
                  }))} />
                {field.name === "submissionDate" && (
                  <span className="font-normal text-xs text-slate-500">Leave blank for __/__/2026.</span>
                )}
                {errors[field.name] && <span className="text-red-700 text-xs">{errors[field.name]}</span>}
              </label>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
