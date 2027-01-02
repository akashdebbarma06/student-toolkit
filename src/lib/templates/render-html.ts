import { printableAssignment } from "./institutional";

/**
 * Escapes HTML characters to prevent XSS / HTML injection during template interpolation.
 */
export function escapeHtml(unsafe: string): string {
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export type MarginStyle = "none" | "single" | "double" | "triple";
export type MarginThickness = "narrow" | "medium" | "bold";

export interface MarginOptions {
  enabled: boolean;
  style: MarginStyle;
  thickness: MarginThickness;
  color?: string;
  inset?: 8 | 10 | 15;
  font?: "default" | "serif" | "sans";
}

export const DEFAULT_MARGIN_OPTIONS: MarginOptions = {
  enabled: true,
  style: "single",
  thickness: "narrow",
  color: "#334155",
};

interface RenderTemplateOptions {
  htmlTemplate: string;
  formData: Record<string, string>;
  logoUrl?: string | null;
  marginOptions?: MarginOptions;
}

/**
 * Builds CSS border rules and safe inner padding for the institutional margin frame.
 * Padding keeps all text and crests strictly inside the frame in both screen iframe previews and PDF exports.
 */
function buildMarginFrameCss(options?: MarginOptions): string {
  const inset = options?.inset === 15 || options?.inset === 8 ? options.inset : 10;
  const color = options?.color && /^#[0-9a-f]{6}$/i.test(options.color) ? options.color : "#334155";
  const weight = options?.thickness === "bold" ? 3 : options?.thickness === "medium" ? 2 : 1;
  const count = !options?.enabled || options.style === "none" ? 0
    : options.style === "triple" ? 3 : options.style === "double" ? 2 : 1;
  const font = options?.font === "sans" ? "Arial, sans-serif"
    : options?.font === "serif" ? "Georgia, serif" : null;
  // Explicit rules work in print and canvas (CSS outlines are not rasterised reliably).
  const lines = Array.from({ length: count }, (_, i) =>
    `<div class="academic-margin-frame" aria-hidden="true"
      style="position:absolute;inset:${inset + i * 1.6}mm;border:${weight}px solid ${color};pointer-events:none"></div>`
  ).join("");
  return `<style id="academic-margin-frame-style">
    html, body { margin: 0; box-sizing: border-box; print-color-adjust: exact; -webkit-print-color-adjust: exact; }
    body { position: relative; padding: ${inset + 10}mm !important; }
    .lab-shell { border: none; padding: 0; }
    ${font ? "body, body * { font-family: " + font + " !important; }" : ""}
    @media print { body { min-height: 0 !important; height: 100vh; } }
    .lab-shell .table { table-layout: fixed; }
  </style>${lines}`;
}

/**
 * Generates dynamic font scaling and word-wrapping CSS to prevent overflow or truncation.
 */
function buildLayoutSafetyCss(formData: Record<string, string>): string {
  const instLength = (formData.institutionName || "").length;
  const titleLength = (formData.assignmentTitle || "").length;

  let instFontSize = "18pt";
  if (instLength > 75) {
    instFontSize = "12.5pt";
  } else if (instLength > 55) {
    instFontSize = "14.5pt";
  } else if (instLength > 40) {
    instFontSize = "16pt";
  }

  let titleFontSize = "20pt";
  if (titleLength > 110) {
    titleFontSize = "14pt";
  } else if (titleLength > 80) {
    titleFontSize = "16pt";
  } else if (titleLength > 55) {
    titleFontSize = "18pt";
  }

  return `
    <style id="academic-layout-safety-style">
      body, .inst, .dept, .title, .subtitle, .course-box, .grid, .col, .val, .meta, table, td, h1, h2, h3 {
        overflow-wrap: break-word !important;
        word-break: break-word !important;
      }
      .inst {
        font-size: ${instFontSize} !important;
        max-width: 100% !important;
        line-height: 1.25 !important;
      }
      .title {
        font-size: ${titleFontSize} !important;
        max-width: 100% !important;
        line-height: 1.3 !important;
      }
      .faculty-item, .faculty-entry {
        display: block;
        page-break-inside: avoid;
        margin-bottom: 6px;
      }
      .grid {
        align-items: flex-start !important;
      }
      .logo {
        max-height: 68px;
        max-width: 150px;
        object-fit: contain;
        margin: 0 auto 10px;
        display: block;
      }
    </style>
  `;
}

/**
 * Renders an institutional HTML template with validated, sanitized form data and optional margin borders.
 */
export function renderTemplateHtml({
  htmlTemplate,
  formData,
  logoUrl,
  marginOptions = DEFAULT_MARGIN_OPTIONS,
}: RenderTemplateOptions): string {
  // Assignment sheets own their typography and page boundaries. Ignore saved
  // generic borders and never inject preformatted faculty markup here.
  if (htmlTemplate.includes("data-assignment=")) {
    const fields = printableAssignment(formData);
    // Leave more space for wrapped names, course titles and identifiers.
    const longFields = ["studentName", "studentId", "tuRollNo", "tuRegistrationNo", "course",
      "courseTitle", "courseCode", "facultyName", "facultyDesignation", "facultyDepartmentLine", "department"];
    const compact = longFields.some((key) => fields[key]?.length > 45) ||
      (htmlTemplate.includes('data-assignment="tcea"') && !!fields.secondFacultyName);
    const layout = compact ? htmlTemplate.replace("<body>", '<body class="compact">') : htmlTemplate;
    const sections = layout.replace(/\{\{#(session|secondFacultyName)\}\}([\s\S]*?)\{\{\/\1\}\}/g,
      (_, key: string, content: string) => fields[key]?.trim() ? content : "");
    return sections.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
      if (key === "logoHtml") {
        return logoUrl ? `<img src="${escapeHtml(logoUrl)}" class="logo" alt="Institution logo">` : "";
      }
      return escapeHtml(fields[key] || "");
    });
  }

  let output = htmlTemplate;

  // 1. Handle logo HTML insertion (omit placeholder block when no logo is chosen)
  const logoMarkup = logoUrl
    ? `<img src="${escapeHtml(
        logoUrl
      )}" alt="Institution Logo" class="logo" style="max-height:68px; max-width:150px; object-fit:contain; margin:0 auto 10px; display:block;" />`
    : "";

  output = output.replace(/\{\{logoHtml\}\}/g, () => logoMarkup);

  // 2. Handle facultyHtml injection (supports both {{#facultyHtml}}...{{/facultyHtml}} and {{facultyHtml}})
  if (formData.facultyHtml) {
    output = output.replace(
      /\{\{#facultyHtml\}\}([\s\S]*?)\{\{\/facultyHtml\}\}/g,
      () => formData.facultyHtml
    );
    output = output.replace(/\{\{facultyHtml\}\}/g, () => formData.facultyHtml);
  } else {
    output = output.replace(/\{\{#facultyHtml\}\}[\s\S]*?\{\{\/facultyHtml\}\}/g, "");
    output = output.replace(/\{\{facultyHtml\}\}/g, "");
  }

  // 3. Process conditional blocks (multiple passes handle one level of nesting cleanly)
  for (let pass = 0; pass < 2; pass++) {
    output = output.replace(
      /\{\{#([a-zA-Z0-9_]+)\}\}([\s\S]*?)\{\{\/\1\}\}/g,
      (_, key: string, innerContent: string) => {
        const val = formData[key];
        if (val && val.trim().length > 0) {
          return innerContent.replace(
            new RegExp(`\\{\\{${key}\\}\\}`, "g"),
            () => escapeHtml(val)
          );
        }
        return "";
      }
    );

    // Inverse conditional blocks: {{^key}}content{{/key}}
    output = output.replace(
      /\{\{\^([a-zA-Z0-9_]+)\}\}([\s\S]*?)\{\{\/\1\}\}/g,
      (_, key: string, innerContent: string) => {
        const val = formData[key];
        if (!val || val.trim().length === 0) {
          return innerContent;
        }
        return "";
      }
    );
  }

  // 4. Process remaining regular variable substitutions: {{key}}
  output = output.replace(/\{\{([a-zA-Z0-9_]+)\}\}/g, (_, key: string) => {
    const val = formData[key];
    return val ? escapeHtml(val) : "";
  });

  // 5. Inject Layout Safety CSS
  const safetyCss = buildLayoutSafetyCss(formData);
  if (output.includes("</head>")) {
    output = output.replace("</head>", `${safetyCss}</head>`);
  } else {
    output = `${safetyCss}${output}`;
  }

  // 6. Inject institutional margin border if enabled
  const marginHtml = buildMarginFrameCss(marginOptions);
  if (marginHtml) {
    if (output.includes("</body>")) {
      output = output.replace("</body>", `${marginHtml}</body>`);
    } else {
      output += marginHtml;
    }
  }

  return output;
}
