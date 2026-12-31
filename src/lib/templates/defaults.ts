import type { Json, TemplateFieldSchema, TemplateRow } from "@/lib/supabase/types";

export type TemplateCategory =
  | "Engineering & Tech"
  | "Humanities & Essays"
  | "Sciences & Labs";

export interface TemplateDefinition extends Omit<TemplateRow, "field_schema"> {
  slug: string;
  category: TemplateCategory;
  formatBadge: "A4" | "Letter";
  description: string;
  sampleInstitution: string;
  sampleTitle: string;
  field_schema: TemplateFieldSchema[];
}

export function toTemplateRow(def: TemplateDefinition): TemplateRow {
  return {
    id: def.id,
    name: def.name,
    preview_image_url: def.preview_image_url,
    field_schema: def.field_schema as unknown as Json,
    html_template: def.html_template,
    created_at: def.created_at,
  };
}

const baseTemplates: TemplateDefinition[] = [
  {
    id: "11111111-1111-1111-1111-111111111111",
    slug: "standard-institutional",
    name: "Standard Institutional A4",
    category: "Engineering & Tech",
    formatBadge: "A4",
    description:
      "Classical bordered layout with crest placement, course details, roll and student IDs, and signature blocks.",
    sampleInstitution: "National Institute of Technology",
    sampleTitle: "Distributed Consensus Protocol Lab Report",
    preview_image_url: "/templates/standard-a4.png",
    created_at: "2026-01-01T00:00:00.000Z",
    field_schema: [
      {
        name: "institutionName",
        label: "Institution Name",
        type: "text",
        required: true,
        placeholder: "e.g. National Institute of Technology",
        section: "personal",
      },
      {
        name: "department",
        label: "Department Name",
        type: "text",
        required: true,
        placeholder: "e.g. Department of Computer Science",
        section: "course",
      },
      {
        name: "submissionType",
        label: "Submission Type",
        type: "text",
        required: true,
        placeholder: "e.g. Lab Report",
        section: "assignment",
      },
      {
        name: "assignmentTitle",
        label: "Assignment Title",
        type: "text",
        required: true,
        placeholder: "e.g. Implementation of Raft Consensus",
        section: "assignment",
      },
      {
        name: "assignmentSubtitle",
        label: "Assignment Subtitle (Optional)",
        type: "text",
        required: false,
        placeholder: "e.g. Lab Session 04",
        section: "assignment",
      },
      {
        name: "subjectCode",
        label: "Course Code",
        type: "text",
        required: true,
        placeholder: "e.g. CS-504",
        section: "course",
      },
      {
        name: "subject",
        label: "Course / Subject Name",
        type: "text",
        required: true,
        placeholder: "e.g. Distributed Systems",
        section: "course",
      },
      {
        name: "session",
        label: "Academic Session",
        type: "text",
        required: false,
        placeholder: "e.g. 2026-2027",
        section: "course",
      },
      {
        name: "semester",
        label: "Class / Semester",
        type: "text",
        required: true,
        placeholder: "e.g. Semester V",
        section: "course",
      },
      {
        name: "fullName",
        label: "Student Full Name",
        type: "text",
        required: true,
        placeholder: "e.g. Priya Sharma",
        section: "personal",
      },
      {
        name: "rollNo",
        label: "Roll Number",
        type: "text",
        required: false,
        placeholder: "e.g. 24",
        section: "personal",
      },
      {
        name: "studentId",
        label: "Student ID",
        type: "text",
        required: true,
        placeholder: "e.g. CS24B1044",
        section: "personal",
      },
      {
        name: "registrationNo",
        label: "Registration No.",
        type: "text",
        required: false,
        placeholder: "e.g. REG-882910",
        section: "personal",
      },
      {
        name: "facultyName",
        label: "Faculty / Instructor Name",
        type: "text",
        required: true,
        placeholder: "e.g. Dr. R. Nair",
        section: "faculty",
      },
      {
        name: "facultyDesignation",
        label: "Faculty Designation",
        type: "text",
        required: true,
        placeholder: "e.g. Associate Professor",
        section: "faculty",
      },
      {
        name: "facultyDepartment",
        label: "Faculty Department",
        type: "text",
        required: false,
        placeholder: "e.g. Dept. of CSE",
        section: "faculty",
      },
      {
        name: "submissionDate",
        label: "Submission Date",
        type: "date",
        required: true,
        placeholder: "",
        section: "assignment",
      },
    ],
    html_template: `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<style>
  @page { size: A4; margin: 0; }
  * { box-sizing: border-box; }
  body {
    font-family: "Times New Roman", Times, serif;
    color: #111827;
    margin: 0;
    padding: 20mm 18mm 18mm 18mm;
    min-height: 297mm;
    display: flex;
    flex-direction: column;
  }
  .header { text-align: center; border-bottom: 2px solid #334155; padding-bottom: 14px; margin-bottom: 24px; }
  .inst { font-size: 18pt; font-weight: bold; text-transform: uppercase; color: #1e293b; letter-spacing: 0.8px; }
  .dept { font-size: 11.5pt; text-transform: uppercase; color: #475569; margin-top: 5px; }
  .sub-type { text-align: center; font-size: 12pt; font-weight: bold; letter-spacing: 2px; color: #475569; margin-top: 24px; text-transform: uppercase; }
  .title-box { text-align: center; margin: 22px 0 36px 0; }
  .title { font-size: 20pt; font-weight: bold; line-height: 1.3; color: #0f172a; }
  .subtitle { font-size: 12.5pt; font-style: italic; color: #475569; margin-top: 10px; }
  .course-box { text-align: center; font-size: 11.5pt; color: #1e293b; margin-bottom: 40px; line-height: 1.6; }
  .grid { display: flex; justify-content: space-between; gap: 20px; margin-top: auto; padding-top: 22px; border-top: 1px solid #cbd5e1; font-family: Arial, sans-serif; font-size: 10pt; }
  .col { width: 48%; }
  .col-right { text-align: right; }
  .label { font-weight: bold; color: #312e81; text-transform: uppercase; font-size: 8.5pt; margin-bottom: 5px; letter-spacing: 0.5px; }
  .val { margin-bottom: 3px; line-height: 1.4; }
  .footer { margin-top: 32px; display: flex; justify-content: space-between; font-size: 8.5pt; font-family: Arial, sans-serif; border-top: 1px dashed #94a3b8; padding-top: 14px; }
  .sig-line { width: 180px; border-top: 1px solid #334155; margin-top: 34px; padding-top: 5px; text-align: center; font-size: 8pt; font-weight: bold; color: #334155; }
</style>
</head>
<body>
  <div class="header">
    {{logoHtml}}
    <div class="inst">{{institutionName}}</div>
    {{#department}}<div class="dept">{{department}}</div>{{/department}}
  </div>
  <div class="sub-type">{{submissionType}}</div>
  <div class="title-box">
    <div class="title">{{assignmentTitle}}</div>
    {{#assignmentSubtitle}}<div class="subtitle">{{assignmentSubtitle}}</div>{{/assignmentSubtitle}}
  </div>
  <div class="course-box">
    <strong>Subject:</strong> {{#subjectCode}}{{subjectCode}} &mdash; {{/subjectCode}}{{subject}}<br>
    {{#semester}}<strong>Semester / Class:</strong> {{semester}}<br>{{/semester}}
    {{#session}}<strong>Academic Session:</strong> {{session}}{{/session}}
  </div>
  <div class="grid">
    <div class="col">
      <div class="label">Submitted By</div>
      <div class="val" style="font-size:11.5pt;font-weight:bold;">{{fullName}}</div>
      {{#studentId}}<div class="val"><strong>Student ID:</strong> {{studentId}}</div>{{/studentId}}
      {{#rollNo}}<div class="val"><strong>Roll No:</strong> {{rollNo}}</div>{{/rollNo}}
      {{#enrollmentNo}}<div class="val"><strong>Enrollment No:</strong> {{enrollmentNo}}</div>{{/enrollmentNo}}
      {{#registrationNo}}<div class="val"><strong>Reg No:</strong> {{registrationNo}}</div>{{/registrationNo}}
    </div>
    <div class="col col-right">
      <div class="label">Submitted To</div>
      {{#facultyHtml}}
        {{facultyHtml}}
      {{/facultyHtml}}
      <div class="val" style="margin-top:8px;"><strong>Date:</strong> {{submissionDate}}</div>
    </div>
  </div>
  <div class="footer">
    <div class="sig-line">STUDENT SIGNATURE</div>
    <div class="sig-line">FACULTY EVALUATION</div>
  </div>
</body>
</html>`,
  },
  {
    id: "22222222-2222-2222-2222-222222222222",
    slug: "academic-minimal",
    name: "Modern Academic Minimal",
    category: "Humanities & Essays",
    formatBadge: "Letter",
    description:
      "Clean, generous white space for essays, term papers, and seminar reports with centered typography.",
    sampleInstitution: "Faculty of Arts & Humanities",
    sampleTitle: "Epistemic Authority in Digital Communities",
    preview_image_url: "/templates/academic-minimal.png",
    created_at: "2026-01-01T00:00:00.000Z",
    field_schema: [
      {
        name: "assignmentTitle",
        label: "Paper / Essay Title",
        type: "text",
        required: true,
        placeholder: "e.g. Epistemic Authority in Digital Communities",
        section: "assignment",
      },
      {
        name: "assignmentSubtitle",
        label: "Subtitle",
        type: "text",
        required: false,
        placeholder: "e.g. A Term Paper in Ethics and Technology",
        section: "assignment",
      },
      {
        name: "fullName",
        label: "Author Full Name",
        type: "text",
        required: true,
        placeholder: "e.g. Ananya Sen",
        section: "personal",
      },
      {
        name: "institutionName",
        label: "Institution",
        type: "text",
        required: true,
        placeholder: "e.g. Presidency University",
        section: "personal",
      },
      {
        name: "subject",
        label: "Course Name",
        type: "text",
        required: true,
        placeholder: "e.g. PHIL-310: Ethics of Technology",
        section: "course",
      },
      {
        name: "facultyName",
        label: "Instructor / Advisor",
        type: "text",
        required: true,
        placeholder: "e.g. Prof. S. Bose",
        section: "faculty",
      },
      {
        name: "submissionDate",
        label: "Submission Date",
        type: "date",
        required: true,
        placeholder: "",
        section: "assignment",
      },
    ],
    html_template: `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<style>
  @page { size: letter; margin: 0; }
  * { box-sizing: border-box; }
  body {
    font-family: Georgia, "Times New Roman", serif;
    color: #1e293b;
    line-height: 1.75;
    margin: 0;
    padding: 22mm 22mm 20mm 22mm;
    min-height: 279mm;
    display: flex;
    flex-direction: column;
  }
  .top-row { display: flex; justify-content: space-between; align-items: center; font-size: 9.5pt; font-family: Arial, sans-serif; color: #64748b; border-bottom: 1px solid #e2e8f0; padding-bottom: 10px; }
  .content { margin: auto 0; text-align: center; padding: 24px 0; }
  .sub-tag { font-family: Arial, sans-serif; font-size: 9pt; letter-spacing: 2px; text-transform: uppercase; color: #4f46e5; font-weight: bold; margin-bottom: 14px; }
  .title { font-size: 22pt; font-weight: bold; line-height: 1.3; margin-bottom: 10px; color: #0f172a; }
  .subtitle { font-size: 13pt; font-style: italic; color: #475569; margin-bottom: 36px; }
  .divider { width: 56px; height: 2px; background: #4f46e5; margin: 0 auto 28px; }
  .meta { font-size: 11pt; color: #334155; }
  .meta-line { margin-bottom: 5px; }
  .faculty-block { margin-top: 20px; font-size: 10.5pt; color: #475569; }
</style>
</head>
<body>
  <div class="top-row">
    <span>{{institutionName}}{{#department}} &bull; {{department}}{{/department}}</span>
    <span>{{#session}}{{session}}{{/session}}</span>
  </div>
  <div class="content">
    {{logoHtml}}
    <div class="sub-tag">{{submissionType}}</div>
    <div class="title">{{assignmentTitle}}</div>
    {{#assignmentSubtitle}}<div class="subtitle">{{assignmentSubtitle}}</div>{{/assignmentSubtitle}}
    <div class="divider"></div>
    <div class="meta">
      <div class="meta-line" style="font-weight:bold;color:#0f172a;">{{fullName}}</div>
      {{#studentId}}<div class="meta-line">ID: {{studentId}}{{#rollNo}} &bull; Roll No: {{rollNo}}{{/rollNo}}</div>{{/studentId}}
      <div class="meta-line">{{#subjectCode}}{{subjectCode}}: {{/subjectCode}}{{subject}}</div>
      {{#semester}}<div class="meta-line">{{semester}}</div>{{/semester}}
      <div class="faculty-block">
        <div style="font-size:9pt;text-transform:uppercase;letter-spacing:1px;color:#64748b;margin-bottom:4px;">Submitted To</div>
        {{facultyHtml}}
      </div>
      <div class="meta-line" style="margin-top:14px;">{{submissionDate}}</div>
    </div>
  </div>
</body>
</html>`,
  },
  {
    id: "33333333-3333-3333-3333-333333333333",
    slug: "technical-laboratory",
    name: "Technical Laboratory Formal",
    category: "Sciences & Labs",
    formatBadge: "A4",
    description:
      "Structured lab report cover sheet with experiment number, bench ID, batch group, and evaluation table.",
    sampleInstitution: "Department of Chemical Physics",
    sampleTitle: "Spectrophotometric Reaction Kinetics",
    preview_image_url: "/templates/technical-lab.png",
    created_at: "2026-01-01T00:00:00.000Z",
    field_schema: [
      {
        name: "institutionName",
        label: "Department / Laboratory",
        type: "text",
        required: true,
        placeholder: "e.g. Department of Chemical Physics",
        section: "personal",
      },
      {
        name: "assignmentTitle",
        label: "Experiment Title",
        type: "text",
        required: true,
        placeholder: "e.g. Spectrophotometric Determination of Kinetics",
        section: "assignment",
      },
      {
        name: "experimentNo",
        label: "Experiment Number",
        type: "text",
        required: true,
        placeholder: "e.g. EXP-08",
        section: "assignment",
      },
      {
        name: "benchNo",
        label: "Bench / Station ID",
        type: "text",
        required: true,
        placeholder: "e.g. Station #12",
        section: "assignment",
      },
      {
        name: "batchGroup",
        label: "Batch / Group",
        type: "text",
        required: true,
        placeholder: "e.g. Batch B2",
        section: "course",
      },
      {
        name: "fullName",
        label: "Lead Investigator",
        type: "text",
        required: true,
        placeholder: "e.g. Rohan Verma",
        section: "personal",
      },
      {
        name: "studentId",
        label: "Student ID",
        type: "text",
        required: true,
        placeholder: "e.g. 2024-ME-091",
        section: "personal",
      },
      {
        name: "rollNo",
        label: "Roll Number",
        type: "text",
        required: false,
        placeholder: "e.g. 19",
        section: "personal",
      },
      {
        name: "facultyName",
        label: "Assigned Supervisor",
        type: "text",
        required: true,
        placeholder: "e.g. Prof. K. Menon",
        section: "faculty",
      },
      {
        name: "submissionDate",
        label: "Performance Date",
        type: "date",
        required: true,
        placeholder: "",
        section: "assignment",
      },
    ],
    html_template: `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<style>
  @page { size: A4; margin: 0; }
  * { box-sizing: border-box; }
  body {
    font-family: Arial, Helvetica, sans-serif;
    color: #1e293b;
    margin: 0;
    padding: 18mm;
    min-height: 297mm;
    display: flex;
    flex-direction: column;
  }
  .lab-shell { border: 1.5px solid #334155; padding: 20px; flex: 1; display: flex; flex-direction: column; justify-content: space-between; }
  .top-bar { display: flex; justify-content: space-between; align-items: center; font-size: 9.5pt; font-family: monospace; border-bottom: 1px solid #cbd5e1; padding-bottom: 10px; gap: 12px; }
  .exp-badge { background: #4f46e5; color: #fff; padding: 4px 10px; font-weight: bold; border-radius: 4px; white-space: nowrap; }
  .center-content { text-align: center; margin: 28px 0; }
  .report-tag { font-size: 10pt; letter-spacing: 2.5px; font-weight: bold; color: #64748b; text-transform: uppercase; margin-top: 8px; }
  .title { font-size: 20pt; font-weight: 800; margin: 12px 0 8px; color: #0f172a; }
  .subtitle { font-size: 11.5pt; color: #475569; }
  .table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 10pt; }
  .table td { border: 1px solid #cbd5e1; padding: 9px 12px; vertical-align: top; }
  .table .label-td { background: #f8fafc; font-weight: bold; width: 32%; color: #334155; }
  .sign-area { display: flex; justify-content: space-between; margin-top: 36px; font-size: 8.5pt; }
  .sign-box { width: 44%; border-top: 1px solid #334155; padding-top: 6px; text-align: center; font-weight: bold; color: #334155; }
</style>
</head>
<body>
  <div class="lab-shell">
    <div class="top-bar">
      <div><strong>{{institutionName}}</strong>{{#department}} &mdash; {{department}}{{/department}}</div>
      <div class="exp-badge">{{#experimentNo}}EXP: {{experimentNo}}{{/experimentNo}}{{^experimentNo}}{{submissionType}}{{/experimentNo}}</div>
    </div>
    <div class="center-content">
      {{logoHtml}}
      <div class="report-tag">{{submissionType}}</div>
      <div class="title">{{assignmentTitle}}</div>
      {{#assignmentSubtitle}}<div class="subtitle">{{assignmentSubtitle}}</div>{{/assignmentSubtitle}}
    </div>
    <table class="table">
      <tr>
        <td class="label-td">Student / Investigator</td>
        <td><strong>{{fullName}}</strong>{{#studentId}} &bull; ID: {{studentId}}{{/studentId}}{{#rollNo}} &bull; Roll: {{rollNo}}{{/rollNo}}</td>
      </tr>
      <tr>
        <td class="label-td">Course &amp; Semester</td>
        <td>{{#subjectCode}}{{subjectCode}} &mdash; {{/subjectCode}}{{subject}}{{#semester}} ({{semester}}){{/semester}}</td>
      </tr>
      <tr>
        <td class="label-td">Lab Station / Batch</td>
        <td>{{#batchGroup}}Batch: {{batchGroup}}{{/batchGroup}}{{#benchNo}} | Bench: {{benchNo}}{{/benchNo}}{{#session}} | Session: {{session}}{{/session}}</td>
      </tr>
      <tr>
        <td class="label-td">Assigned Supervisor</td>
        <td>{{facultyHtml}}</td>
      </tr>
      <tr>
        <td class="label-td">Date</td>
        <td>{{submissionDate}}</td>
      </tr>
    </table>
    <div class="sign-area">
      <div class="sign-box">STUDENT SIGNATURE</div>
      <div class="sign-box">FACULTY VERIFICATION &amp; GRADE</div>
    </div>
  </div>
</body>
</html>`,
  },
];

// Share the complete academic schema. Only app-owned CSS and markup enter these layouts.
function institutionTemplate(
  id: string, slug: string, name: string, institution: string,
  description: string, sampleTitle: string, css: string
): TemplateDefinition {
  const standard = baseTemplates[0];
  return {
    ...standard, id, slug, name, description, sampleTitle,
    sampleInstitution: institution,
    preview_image_url: null,
    field_schema: standard.field_schema.map((field) => field.name === "institutionName"
      ? { ...field, defaultValue: institution } : field),
    html_template: standard.html_template.replace("</style>", css + "</style>"),
  };
}

export const DEFAULT_TEMPLATES: TemplateDefinition[] = [
  ...baseTemplates,
  institutionTemplate(
    "44444444-4444-4444-8444-444444444444", "tcea", "TCEA Engineering A4",
    "Techno College of Engineering Agartala",
    "An editable Techno College of Engineering Agartala layout with a navy heading and paired signature lines.",
    "Computer Networks Laboratory",
    `
    body { font-family: Arial, sans-serif; }
    .header { border-block: 3px solid #172554; padding: 18px 0; }
    .inst, .label { color: #172554; }
    .sub-type { align-self: center; color: white; background: #172554; padding: 8px 20px; }
    .title { text-transform: uppercase; }
    .course-box { border-left: 4px solid #172554; padding: 12px; background: #f1f5f9; }
    .grid { border-top: 2px solid #172554; }
    `
  ),
  institutionTemplate(
    "55555555-5555-4555-8555-555555555555", "tripura-university", "Tripura University A4",
    "Tripura University",
    "An editable university cover with a centred title, maroon rules and stacked submission details.",
    "Regional Literature and Society",
    `
    .header { border-bottom: 4px double #881337; padding: 18px 0; }
    .inst, .sub-type, .label { color: #881337; letter-spacing: 2px; }
    .title-box { margin: 18px auto; padding: 20px; border-block: 1px solid #881337; }
    .course-box { margin-bottom: 18px; }
    .grid { display: block; text-align: center; border: none; padding: 0; font-family: Georgia, serif; }
    .col, .col-right { text-align: center; width: 100%; margin: 16px 0; }
    .footer { border-top: 4px double #881337; margin-top: 12px; }
    `
  ),
];

export function getFallbackTemplateByIdOrSlug(idOrSlug?: string | null): TemplateDefinition {
  if (!idOrSlug) return DEFAULT_TEMPLATES[0];
  return (
    DEFAULT_TEMPLATES.find((t) => t.id === idOrSlug || t.slug === idOrSlug) ||
    DEFAULT_TEMPLATES[0]
  );
}
