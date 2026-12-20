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
  if (!options || !options.enabled || options.style === "none") {
    return "";
  }

  const color = options.color || "#334155";
  let borderRule = "";

  if (options.style === "single") {
    const width =
      options.thickness === "narrow"
        ? "1.5px"
        : options.thickness === "medium"
        ? "2.5px"
        : "4px";
    borderRule = `border: ${width} solid ${color};`;
  } else if (options.style === "double") {
    const width =
      options.thickness === "narrow"
        ? "4px"
        : options.thickness === "medium"
        ? "6px"
        : "8px";
    borderRule = `border: ${width} double ${color};`;
  } else if (options.style === "triple") {
    if (options.thickness === "narrow") {
      borderRule = `border: 2.5px solid ${color}; outline: 1px solid ${color}; outline-offset: -5px;`;
    } else if (options.thickness === "medium") {
      borderRule = `border: 3.5px solid ${color}; outline: 1.5px solid ${color}; outline-offset: -7px;`;
    } else {
      borderRule = `border: 5px solid ${color}; outline: 2.5px solid ${color}; outline-offset: -9px;`;
    }
  }

  return `
    <style id="academic-margin-frame-style">
      @page {
        margin: 0 !important;
      }
      html, body {
        box-sizing: border-box !important;
      }
      body {
        padding: 20mm 20mm 18mm 20mm !important;
        margin: 0 !important;
      }
      .academic-margin-frame {
        position: fixed;
        top: 10mm;
        left: 10mm;
        right: 10mm;
        bottom: 10mm;
        pointer-events: none;
        z-index: 99999;
        box-sizing: border-box;
        ${borderRule}
      }
    </style>
    <div class="academic-margin-frame" aria-hidden="true"></div>
  `;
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
  let output = htmlTemplate;

  // 1. Handle logo HTML insertion (omit placeholder block when no logo is chosen)
  const logoMarkup = logoUrl
    ? `<img src="${escapeHtml(
        logoUrl
      )}" alt="Institution Logo" class="logo" style="max-height:68px; max-width:150px; object-fit:contain; margin:0 auto 10px; display:block;" />`
    : "";

  output = output.replace(/\{\{logoHtml\}\}/g, logoMarkup);

  // 2. Handle facultyHtml injection (supports both {{#facultyHtml}}...{{/facultyHtml}} and {{facultyHtml}})
  if (formData.facultyHtml) {
    output = output.replace(
      /\{\{#facultyHtml\}\}([\s\S]*?)\{\{\/facultyHtml\}\}/g,
      formData.facultyHtml
    );
    output = output.replace(/\{\{facultyHtml\}\}/g, formData.facultyHtml);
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
            escapeHtml(val)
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
