"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  getTemplateById,
  getLogoById,
  getLogoSignedUrl,
  createCoverPageRecord,
  getUserByEmail,
  upsertUserProfile,
  getUserProfile,
  isValidUuid,
} from "@/lib/supabase/queries";
import { renderTemplateHtml, type MarginOptions } from "@/lib/templates/render-html";
import { getFallbackTemplateByIdOrSlug, toTemplateRow } from "@/lib/templates/defaults";
import { resolveTemplateId } from "@/lib/templates/slugs";
import { renderHtmlToPdf } from "@/lib/pdf/render-pdf";
import { revalidatePath } from "next/cache";
import type { Json, TemplateRow } from "@/lib/supabase/types";

export interface GeneratePdfPayload {
  templateId: string;
  formData: Record<string, string>;
  logoId?: string | null;
  logoUrl?: string | null;
  marginOptions?: MarginOptions;
}

export interface GeneratePdfResult {
  success: boolean;
  error?: string;
  downloadUrl?: string;
  coverPageId?: string;
  pdfStoragePath?: string;
}

/**
 * Compiles template HTML, generates a PDF via Puppeteer, archives it in Supabase Storage
 * for signed-in users, and records the cover_pages entry.
 */
export async function generateCoverPagePdfAction(
  payload: GeneratePdfPayload
): Promise<GeneratePdfResult> {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return { success: false, error: "Sign in required for cloud archive." };
    }

    const adminSupabase = createAdminClient();

    let userId = session.user.id;
    if (!isValidUuid(userId) && session.user.email) {
      const dbUser = await getUserByEmail(adminSupabase, session.user.email);
      if (dbUser) {
        userId = dbUser.id;
      }
    }

    if (!isValidUuid(userId)) {
      return {
        success: false,
        error: "Account record not initialized in database yet.",
      };
    }

    const canonicalTemplateId = resolveTemplateId(payload.templateId);
    const dbTemplate = await getTemplateById(adminSupabase, canonicalTemplateId).catch(
      () => null
    );
    const template: TemplateRow =
      dbTemplate || toTemplateRow(getFallbackTemplateByIdOrSlug(canonicalTemplateId));

    let resolvedLogoUrl: string | null = payload.logoUrl || null;
    if (payload.logoId && isValidUuid(payload.logoId)) {
      const logo = await getLogoById(adminSupabase, payload.logoId).catch(() => null);
      if (logo) {
        resolvedLogoUrl = await getLogoSignedUrl(adminSupabase, logo.storage_path, 3600);
      }
    }

    const compiledHtml = renderTemplateHtml({
      htmlTemplate: template.html_template,
      formData: payload.formData,
      logoUrl: resolvedLogoUrl,
      marginOptions: payload.marginOptions,
    });

    const format: "A4" | "Letter" =
      canonicalTemplateId === "22222222-2222-2222-2222-222222222222" ? "Letter" : "A4";

    const pdfBuffer = await renderHtmlToPdf({
      html: compiledHtml,
      format,
    });

    const timestamp = Date.now();
    const safeTemplateSlug = template.name.toLowerCase().replace(/[^a-z0-9]/g, "_");
    const storagePath = `generated/${userId}/${timestamp}-${safeTemplateSlug}.pdf`;

    const { error: uploadError } = await adminSupabase.storage
      .from("cover-pages")
      .upload(storagePath, pdfBuffer, {
        contentType: "application/pdf",
        upsert: true,
      });

    if (uploadError) {
      return {
        success: false,
        error: `Storage upload failed: ${uploadError.message}`,
      };
    }

    const coverPageRecord = await createCoverPageRecord(adminSupabase, {
      user_id: userId,
      template_id: template.id,
      logo_id: payload.logoId && isValidUuid(payload.logoId) ? payload.logoId : null,
      form_data: payload.formData,
      pdf_storage_path: storagePath,
    });

    try {
      const currentProfile = await getUserProfile(adminSupabase, userId);
      const existingExtra = (currentProfile?.extra_fields as Record<string, unknown>) || {};
      const updatedExtra: Record<string, Json | undefined> = {
        ...(existingExtra as Record<string, Json | undefined>),
        student_id: payload.formData.studentId || (existingExtra.student_id as Json) || null,
        roll_no: payload.formData.rollNo || (existingExtra.roll_no as Json) || null,
        enrollment_no: payload.formData.enrollmentNo || (existingExtra.enrollment_no as Json) || null,
        registration_no: payload.formData.registrationNo || (existingExtra.registration_no as Json) || null,
        department_code: payload.formData.department || (existingExtra.department_code as Json) || null,
        academic_year: payload.formData.session || (existingExtra.academic_year as Json) || null,
      };

      await upsertUserProfile(adminSupabase, {
        user_id: userId,
        full_name: payload.formData.fullName || currentProfile?.full_name || null,
        institution_name:
          payload.formData.institutionName || currentProfile?.institution_name || null,
        course_details:
          payload.formData.courseName ||
          payload.formData.subject ||
          currentProfile?.course_details ||
          null,
        extra_fields: updatedExtra as Json,
      });
    } catch (writeBackErr) {
      console.warn("Autofill write-back warning:", writeBackErr);
    }

    revalidatePath("/dashboard");
    revalidatePath("/create");

    return {
      success: true,
      downloadUrl: `/api/pdf/download?id=${coverPageRecord.id}`,
      coverPageId: coverPageRecord.id,
      pdfStoragePath: storagePath,
    };
  } catch (err: unknown) {
    console.error("generateCoverPagePdfAction error:", err);
    return { success: false, error: "Could not archive PDF to cloud storage." };
  }
}
