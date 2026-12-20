import { NextResponse } from "next/server";
import { getFallbackTemplateByIdOrSlug } from "@/lib/templates/defaults";
import {
  renderTemplateHtml,
  type MarginOptions,
  type MarginStyle,
  type MarginThickness,
} from "@/lib/templates/render-html";
import { renderHtmlToPdf } from "@/lib/pdf/render-pdf";
import { resolveTemplateId } from "@/lib/templates/slugs";
import { InMemoryRateLimiter, getClientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_LOGO_BYTES = 500 * 1024; // 500 KB decoded limit
const MAX_BODY_BYTES = 800 * 1024; // 800 KB total JSON request cap
const MAX_FIELD_COUNT = 40;
const MAX_FIELD_LENGTH = 500;
const MAX_FACULTY_HTML_LENGTH = 2500;
const MAX_TEMPLATE_ID_LENGTH = 100;

const pdfRateLimiter = new InMemoryRateLimiter(10, 60_000);

const VALID_MARGIN_STYLES = new Set<MarginStyle>(["none", "single", "double", "triple"]);
const VALID_MARGIN_THICKNESS = new Set<MarginThickness>(["narrow", "medium", "bold"]);

type LogoValidationResult =
  | { ok: true; value: string | null }
  | { ok: false; error: string; status: number };

function validateLogoUrl(raw: unknown): LogoValidationResult {
  if (raw === undefined || raw === null) {
    return { ok: true, value: null };
  }
  if (typeof raw !== "string") {
    return { ok: false, error: "Invalid logoUrl format.", status: 400 };
  }

  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: true, value: null };
  }

  // 1. Accept safe data:image URLs up to 500 KB
  const dataMatch = trimmed.match(
    /^data:image\/(png|jpeg|jpg|webp|svg\+xml)(?:;(?:charset=)?[a-z0-9-]+)?(;base64)?,([\s\S]*)$/i
  );
  if (dataMatch) {
    const mimeSubtype = dataMatch[1].toLowerCase();
    const isBase64 = Boolean(dataMatch[2]);
    const payload = dataMatch[3];

    if (trimmed.length > 720_000) {
      return {
        ok: false,
        error: "Logo image exceeds the 500KB maximum size.",
        status: 413,
      };
    }

    let decodedBytes: Buffer;
    try {
      decodedBytes = isBase64
        ? Buffer.from(payload, "base64")
        : Buffer.from(decodeURIComponent(payload), "utf8");
    } catch {
      return { ok: false, error: "Malformed data:image logo payload.", status: 400 };
    }

    if (decodedBytes.byteLength > MAX_LOGO_BYTES) {
      return {
        ok: false,
        error: "Logo image exceeds the 500KB maximum size.",
        status: 413,
      };
    }

    if (mimeSubtype === "svg+xml") {
      const svgText = decodedBytes.toString("utf8");
      if (
        /<script\b/i.test(svgText) ||
        /javascript:/i.test(svgText) ||
        /\bon\w+\s*=/i.test(svgText) ||
        /<iframe|<embed|<object/i.test(svgText)
      ) {
        return {
          ok: false,
          error: "SVG logo contains disallowed active content.",
          status: 400,
        };
      }
    }

    return { ok: true, value: trimmed };
  }

  // 2. Accept only our configured Supabase storage domain
  const supabaseEnvUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (supabaseEnvUrl) {
    try {
      const supabaseUrl = new URL(supabaseEnvUrl);
      const logoParsed = new URL(trimmed);
      const isAllowedProtocol =
        logoParsed.protocol === "https:" ||
        (supabaseUrl.protocol === "http:" && logoParsed.protocol === "http:");

      if (
        isAllowedProtocol &&
        logoParsed.hostname === supabaseUrl.hostname &&
        logoParsed.pathname.startsWith("/storage/v1/object/")
      ) {
        return { ok: true, value: trimmed };
      }
    } catch {
      // Fall through to rejection
    }
  }

  return {
    ok: false,
    error:
      "Invalid logo URL. Only data:image URLs (max 500KB) or this app's Supabase storage domain are allowed.",
    status: 400,
  };
}

function validateFormData(
  raw: unknown
): { ok: true; data: Record<string, string> } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, error: "formData must be an object." };
  }

  const entries = Object.entries(raw as Record<string, unknown>);
  if (entries.length > MAX_FIELD_COUNT) {
    return {
      ok: false,
      error: `Too many form fields (maximum ${MAX_FIELD_COUNT}).`,
    };
  }

  const sanitized: Record<string, string> = {};
  for (const [key, val] of entries) {
    if (key.length > 64) {
      return { ok: false, error: "Field name is too long." };
    }
    if (val === undefined || val === null) {
      sanitized[key] = "";
      continue;
    }
    if (typeof val !== "string") {
      return { ok: false, error: `Field "${key}" must be a string.` };
    }

    if (key === "facultyHtml") {
      if (val.length > MAX_FACULTY_HTML_LENGTH) {
        return {
          ok: false,
          error: `Field "facultyHtml" exceeds ${MAX_FACULTY_HTML_LENGTH} characters.`,
        };
      }
      if (
        /<script\b|<iframe|<object|<embed|<img|https?:\/\/|javascript:|\bon\w+\s*=/i.test(
          val
        )
      ) {
        return { ok: false, error: "Invalid markup in facultyHtml." };
      }
      sanitized[key] = val;
      continue;
    }

    if (val.length > MAX_FIELD_LENGTH) {
      return {
        ok: false,
        error: `Field "${key}" exceeds the ${MAX_FIELD_LENGTH}-character limit.`,
      };
    }

    sanitized[key] = val;
  }

  return { ok: true, data: sanitized };
}

function sanitizeMarginOptions(raw: unknown): MarginOptions | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const obj = raw as Record<string, unknown>;
  const style = VALID_MARGIN_STYLES.has(obj.style as MarginStyle)
    ? (obj.style as MarginStyle)
    : "single";
  const thickness = VALID_MARGIN_THICKNESS.has(obj.thickness as MarginThickness)
    ? (obj.thickness as MarginThickness)
    : "narrow";
  const color =
    typeof obj.color === "string" && /^#[0-9a-fA-F]{6}$/.test(obj.color)
      ? obj.color
      : "#334155";

  return {
    enabled: typeof obj.enabled === "boolean" ? obj.enabled : true,
    style,
    thickness,
    color,
  };
}

/**
 * Stateless PDF render endpoint for Guest Mode and offline/fallback downloads.
 * Enforces IP rate limiting, body/field length caps, and strict logo origin checks.
 */
export async function POST(req: Request) {
  const clientIp = getClientIp(req);
  const rate = pdfRateLimiter.check(clientIp);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error:
          "Too many PDF requests. Please wait a minute and try again.",
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(rate.retryAfterSeconds),
        },
      }
    );
  }

  const contentLengthHeader = req.headers.get("content-length");
  if (contentLengthHeader) {
    const declaredSize = Number(contentLengthHeader);
    if (Number.isFinite(declaredSize) && declaredSize > MAX_BODY_BYTES) {
      return NextResponse.json(
        { error: "Request payload exceeds the 800KB maximum size." },
        { status: 413 }
      );
    }
  }

  let rawBody: string;
  try {
    rawBody = await req.text();
  } catch {
    return NextResponse.json({ error: "Unable to read request body." }, { status: 400 });
  }

  if (Buffer.byteLength(rawBody, "utf8") > MAX_BODY_BYTES) {
    return NextResponse.json(
      { error: "Request payload exceeds the 800KB maximum size." },
      { status: 413 }
    );
  }

  let body: Record<string, unknown>;
  try {
    const parsed = JSON.parse(rawBody);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  if (
    typeof body.templateId !== "string" ||
    !body.templateId.trim() ||
    body.templateId.length > MAX_TEMPLATE_ID_LENGTH
  ) {
    return NextResponse.json(
      { error: "Missing or invalid templateId." },
      { status: 400 }
    );
  }

  const formCheck = validateFormData(body.formData);
  if (!formCheck.ok) {
    return NextResponse.json({ error: formCheck.error }, { status: 400 });
  }

  const logoCheck = validateLogoUrl(body.logoUrl);
  if (!logoCheck.ok) {
    return NextResponse.json(
      { error: logoCheck.error },
      { status: logoCheck.status }
    );
  }

  try {
    const canonicalId = resolveTemplateId(body.templateId.trim());
    const template = getFallbackTemplateByIdOrSlug(canonicalId);
    const format: "A4" | "Letter" =
      template.formatBadge === "Letter" ? "Letter" : "A4";

    const compiledHtml = renderTemplateHtml({
      htmlTemplate: template.html_template,
      formData: formCheck.data,
      logoUrl: logoCheck.value,
      marginOptions: sanitizeMarginOptions(body.marginOptions),
    });

    const pdfBuffer = await renderHtmlToPdf({
      html: compiledHtml,
      format,
    });

    const rawTitle = formCheck.data.assignmentTitle || template.name || "cover-page";
    const safeName =
      rawTitle
        .toLowerCase()
        .replace(/[^a-z0-9_-]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 60) || "cover-page";

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${safeName}.pdf"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    const errorInfo =
      err instanceof Error
        ? {
            name: err.name,
            message: err.message,
            stack: err.stack?.slice(0, 600),
          }
        : { message: String(err) };
    console.error("Stateless PDF render error:", {
      ...errorInfo,
      platform: process.platform,
      node: process.versions.node,
      vercel: Boolean(process.env.VERCEL),
    });
    return NextResponse.json(
      { error: "Could not compile PDF right now. Please try Direct Print or retry." },
      { status: 500 }
    );
  }
}
