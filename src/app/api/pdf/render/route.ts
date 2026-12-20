import { NextResponse } from "next/server";
import { getFallbackTemplateByIdOrSlug } from "@/lib/templates/defaults";
import { renderTemplateHtml, type MarginOptions } from "@/lib/templates/render-html";
import { renderHtmlToPdf } from "@/lib/pdf/render-pdf";
import { resolveTemplateId } from "@/lib/templates/slugs";

export const dynamic = "force-dynamic";

function sanitizeLogoUrl(raw?: unknown): string | null {
  if (typeof raw !== "string" || !raw.trim()) return null;
  const trimmed = raw.trim();
  if (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    /^data:image\/(png|jpeg|jpg|webp|svg\+xml)[;,]/i.test(trimmed)
  ) {
    return trimmed;
  }
  return null;
}

/**
 * Stateless PDF render endpoint for Guest Mode and offline/fallback downloads.
 * Compiles template HTML and streams a PDF binary directly without storing files in Supabase.
 */
export async function POST(req: Request) {
  try {
    const body = await req.json();

    if (!body?.templateId || !body?.formData || typeof body.formData !== "object") {
      return NextResponse.json(
        { error: "Missing required fields: templateId and formData." },
        { status: 400 }
      );
    }

    const canonicalId = resolveTemplateId(String(body.templateId));
    const template = getFallbackTemplateByIdOrSlug(canonicalId);
    const format: "A4" | "Letter" =
      template.formatBadge === "Letter" ? "Letter" : "A4";

    const compiledHtml = renderTemplateHtml({
      htmlTemplate: template.html_template,
      formData: body.formData as Record<string, string>,
      logoUrl: sanitizeLogoUrl(body.logoUrl),
      marginOptions: body.marginOptions as MarginOptions | undefined,
    });

    const pdfBuffer = await renderHtmlToPdf({
      html: compiledHtml,
      format,
    });

    const rawTitle = String(
      body.formData.assignmentTitle || template.name || "cover-page"
    );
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
    console.error("Stateless PDF render error:", err);
    return NextResponse.json(
      { error: "Could not compile PDF right now. Please try Direct Print or retry." },
      { status: 500 }
    );
  }
}
