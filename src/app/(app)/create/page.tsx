import React from "react";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  getUserProfile,
  getUserByEmail,
  getAvailableLogos,
  getCoverPageById,
  isValidUuid,
} from "@/lib/supabase/queries";
import { isInstitutional } from "@/lib/templates/institutional";
import { mergeProfileWithSchema } from "@/lib/templates/merge";
import {
  getFallbackTemplateByIdOrSlug,
  toTemplateRow,
} from "@/lib/templates/defaults";
import { BUILTIN_SYSTEM_LOGOS, TCEA_SAMPLE } from "@/lib/templates/system-logos";
import { tools, toolMetadata } from "@/lib/tools";
import { CreateCoverPageContainer } from "@/components/cover-page/create-cover-page-container";
import type {
  LogoWithSignedUrl,
  TemplateFieldSchema,
  CoverPageRow,
  UserProfileRow,
} from "@/lib/supabase/types";

export const dynamic = "force-dynamic";

export const metadata = toolMetadata(tools.cover);

interface CreatePageProps {
  searchParams: {
    template?: string;
    reuse?: string;
    saved?: string;
  };
}

export default async function CreatePage({ searchParams }: CreatePageProps) {
  const session = await getServerSession(authOptions);

  let userId = session?.user?.id || "";
  let platformUniqueUserId = session?.user?.uniqueUserId;

  let availableLogos: LogoWithSignedUrl[] = [];
  let profile: UserProfileRow | null = null;
  let reusedCover: CoverPageRow | null = null;

  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (session?.user?.email && supabaseUrl && serviceKey) {
      const admin = createAdminClient();

      // Resolve real user UUID from email when NextAuth session user.id isn't a UUID
      if (session?.user?.email && !isValidUuid(userId)) {
        const dbUser = await getUserByEmail(admin, session.user.email);
        if (dbUser) {
          userId = dbUser.id;
          platformUniqueUserId = dbUser.unique_user_id;
        }
      }

      if (searchParams.reuse && isValidUuid(searchParams.reuse) && isValidUuid(userId)) {
        reusedCover = await getCoverPageById(admin, searchParams.reuse, userId);
      }

      if (isValidUuid(userId)) {
        profile = await getUserProfile(admin, userId);
      }

      availableLogos = await getAvailableLogos(
        admin,
        isValidUuid(userId) ? userId : undefined
      );
    }
  } catch {
    // Keep the local editor available if profile storage is offline.
  }

  const definition = getFallbackTemplateByIdOrSlug(searchParams.template || reusedCover?.template_id);
  const resolvedTemplate = toTemplateRow(definition);
  const isTcea = definition.slug === "tcea";
  const builtins = BUILTIN_SYSTEM_LOGOS.filter((logo) => logo.id !== TCEA_SAMPLE.id);
  availableLogos = [...(isTcea ? [TCEA_SAMPLE] : []), ...builtins, ...availableLogos];

  const fieldSchema =
    (resolvedTemplate.field_schema as unknown as TemplateFieldSchema[]) || [];
  const tceaFields: TemplateFieldSchema[] = [
    "session", "tceaType", "secondFacultyName", "secondFacultyDesignation", "secondFacultyDepartment",
  ].map((name) => ({ name, label: name, type: "text", required: false }));
  const profileDefaults = mergeProfileWithSchema(
    isTcea ? [...fieldSchema, ...tceaFields] : fieldSchema,
    profile,
    platformUniqueUserId
  );
  const reusedValues = (reusedCover?.form_data as Record<string, string>) || {};
  const initialValues = {
    ...profileDefaults,
    ...reusedValues,
    // Old saved covers used the generic subject and university ID keys.
    ...(reusedCover && isInstitutional(definition.slug) ? {
      courseTitle: reusedValues.courseTitle ?? reusedValues.courseName ?? reusedValues.subject ?? profileDefaults.courseTitle,
      courseCode: reusedValues.courseCode ?? reusedValues.subjectCode ?? profileDefaults.courseCode,
      tuRollNo: reusedValues.tuRollNo ?? reusedValues.rollNo ?? profileDefaults.tuRollNo,
      tuRegistrationNo: reusedValues.tuRegistrationNo ?? reusedValues.registrationNo ?? profileDefaults.tuRegistrationNo,
    } : {}),
  };

  const hasProfileAutofill = Boolean(
    profile && (profile.full_name || profile.institution_name || profile.course_details)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Cover Page Maker &rsaquo;{" "}
            <span className="text-indigo-600">{resolvedTemplate.name}</span>
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">
            Create Cover Page
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            {reusedCover
              ? "Editing values copied from a previous cover page."
              : hasProfileAutofill
              ? "Your saved profile fields were loaded automatically."
              : session?.user
              ? "Fill in the details below. Save your profile anytime for automatic autofill."
              : "Guest mode — create, preview, and download your PDF without signing in."}
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-center">
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
            {session?.user ? (hasProfileAutofill ? "Profile Linked" : "Signed In") : "Guest Mode"}
          </span>
        </div>
      </div>

      <CreateCoverPageContainer
        key={[resolvedTemplate.id, searchParams.saved, searchParams.reuse, userId].join(":")}
        savedId={searchParams.saved}
        accountId={userId}
        template={resolvedTemplate}
        initialValues={initialValues}
        availableLogos={availableLogos}
        initialLogoId={reusedCover?.logo_id || undefined}
        defaultLogoId={isTcea ? TCEA_SAMPLE.id : undefined}
        reusedTitle={reusedCover ? reusedValues.assignmentTitle || reusedValues.courseTitle || resolvedTemplate.name : undefined}
        hasProfileAutofill={hasProfileAutofill}
      />
    </div>
  );
}
