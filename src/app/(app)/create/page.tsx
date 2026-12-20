import React from "react";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  getAllTemplates,
  getTemplateById,
  getUserProfile,
  getUserByEmail,
  getAvailableLogos,
  getCoverPageById,
  isValidUuid,
} from "@/lib/supabase/queries";
import { mergeProfileWithSchema } from "@/lib/templates/merge";
import {
  DEFAULT_TEMPLATES,
  getFallbackTemplateByIdOrSlug,
  toTemplateRow,
} from "@/lib/templates/defaults";
import { BUILTIN_SYSTEM_LOGOS } from "@/lib/templates/system-logos";
import { resolveTemplateId } from "@/lib/templates/slugs";
import { CreateCoverPageContainer } from "@/components/cover-page/create-cover-page-container";
import type {
  TemplateRow,
  LogoWithSignedUrl,
  TemplateFieldSchema,
  CoverPageRow,
  UserProfileRow,
} from "@/lib/supabase/types";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Cover Page Maker — Student Toolkit",
  description: "Create, preview, and download clean academic cover pages.",
};

interface CreatePageProps {
  searchParams: {
    template?: string;
    reuse?: string;
  };
}

export default async function CreatePage({ searchParams }: CreatePageProps) {
  const session = await getServerSession(authOptions);

  let userId = session?.user?.id || "";
  let platformUniqueUserId = session?.user?.uniqueUserId;

  let template: TemplateRow | null = null;
  let allTemplates: TemplateRow[] = [];
  let availableLogos: LogoWithSignedUrl[] = [];
  let profile: UserProfileRow | null = null;
  let reusedCover: CoverPageRow | null = null;

  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (supabaseUrl && serviceKey) {
      const admin = createAdminClient();

      // Resolve real user UUID from email when NextAuth session user.id isn't a UUID
      if (session?.user?.email && !isValidUuid(userId)) {
        const dbUser = await getUserByEmail(admin, session.user.email);
        if (dbUser) {
          userId = dbUser.id;
          platformUniqueUserId = dbUser.unique_user_id;
        }
      }

      allTemplates = await getAllTemplates(admin);

      if (searchParams.reuse && isValidUuid(userId)) {
        reusedCover = await getCoverPageById(admin, searchParams.reuse, userId);
        if (reusedCover && !searchParams.template && reusedCover.template_id) {
          template = allTemplates.find((t) => t.id === reusedCover?.template_id) || null;
        }
      }

      if (!template && searchParams.template) {
        const canonicalId = resolveTemplateId(searchParams.template);
        template =
          allTemplates.find((t) => t.id === canonicalId) ||
          (await getTemplateById(admin, canonicalId));
      }

      if (!template && allTemplates.length > 0) {
        template = allTemplates[0];
      }

      if (isValidUuid(userId)) {
        profile = await getUserProfile(admin, userId);
      }

      availableLogos = await getAvailableLogos(
        admin,
        isValidUuid(userId) ? userId : undefined
      );
    }
  } catch (err) {
    console.error("CreatePage Supabase lookup fallback:", err);
  }

  // Always respect ?template= with full local fallback definitions for all 3 templates
  const resolvedTemplate: TemplateRow =
    template || toTemplateRow(getFallbackTemplateByIdOrSlug(searchParams.template));
  if (allTemplates.length === 0) {
    allTemplates = DEFAULT_TEMPLATES.map(toTemplateRow);
  }

  // Ensure built-in crests are always available even offline / unseeded
  if (availableLogos.length === 0) {
    availableLogos = BUILTIN_SYSTEM_LOGOS;
  }

  const fieldSchema =
    (resolvedTemplate.field_schema as unknown as TemplateFieldSchema[]) || [];
  const profileDefaults = mergeProfileWithSchema(
    fieldSchema,
    profile,
    platformUniqueUserId
  );
  const reusedValues = (reusedCover?.form_data as Record<string, string>) || {};
  const initialValues = {
    ...profileDefaults,
    ...reusedValues,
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
        template={resolvedTemplate}
        initialValues={initialValues}
        availableLogos={availableLogos}
        initialLogoId={reusedCover?.logo_id || undefined}
        reusedTitle={reusedValues.assignmentTitle}
        hasProfileAutofill={hasProfileAutofill}
      />
    </div>
  );
}
