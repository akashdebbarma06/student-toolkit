import React from "react";
import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  getUserByEmail,
  getUserCoverPages,
  getUserProfile,
  isValidUuid,
} from "@/lib/supabase/queries";
import type { EnrichedCoverPageRow, UserProfileRow } from "@/lib/supabase/types";
import {
  FileText,
  Plus,
  BookOpen,
  UserCircle,
  Download,
  Copy,
  Eye,
  Clock,
} from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Dashboard — Student Toolkit",
  description: "Quick start tools and your saved cover pages.",
};

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect("/auth/signin?callbackUrl=/dashboard");
  }

  let userId = session.user.id || "";
  const studentName = session.user.name || "";
  const firstName = studentName.split(" ")[0] || "";

  let coverPages: EnrichedCoverPageRow[] = [];
  let profile: UserProfileRow | null = null;

  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (supabaseUrl && serviceKey) {
      const admin = createAdminClient();
      if (!isValidUuid(userId) && session.user.email) {
        const dbUser = await getUserByEmail(admin, session.user.email);
        if (dbUser) userId = dbUser.id;
      }

      if (isValidUuid(userId)) {
        [coverPages, profile] = await Promise.all([
          getUserCoverPages(admin, userId),
          getUserProfile(admin, userId),
        ]);
      }
    }
  } catch (err) {
    console.error("Dashboard data load fallback:", err);
  }

  const hasCoverPages = coverPages.length > 0;
  const isProfileComplete = Boolean(
    profile?.full_name && profile?.institution_name && profile?.course_details
  );

  return (
    <div className="space-y-8">
      {/* Greeting Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {firstName ? `Welcome back, ${firstName}` : "Welcome back"}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Start a new cover page or re-download your saved documents.
          </p>
        </div>

        <Link
          href="/create"
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>New Cover Page</span>
        </Link>
      </div>

      {/* Quick-Start Cards (No zero-stat cards, no inflated labels) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <Link
          href="/create"
          className="academic-card p-5 flex items-start gap-4 hover:border-indigo-300 transition-colors"
        >
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <Plus className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-slate-900">Create Cover Page</h2>
            <p className="text-xs text-slate-600 mt-1">
              Build a clean assignment, essay, or lab report cover page.
            </p>
          </div>
        </Link>

        <Link
          href="/templates"
          className="academic-card p-5 flex items-start gap-4 hover:border-indigo-300 transition-colors"
        >
          <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
            <BookOpen className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-slate-900">Browse Templates</h2>
            <p className="text-xs text-slate-600 mt-1">
              Pick from Institutional A4, Minimal Letter, or Lab Formal.
            </p>
          </div>
        </Link>

        <Link
          href="/profile"
          className="academic-card p-5 flex items-start gap-4 hover:border-indigo-300 transition-colors sm:col-span-2 lg:col-span-1"
        >
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <UserCircle className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-slate-900">
              {isProfileComplete ? "Edit Student Profile" : "Set Up Autofill Profile"}
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              {isProfileComplete
                ? "Update your saved institution, course, and student IDs."
                : "Save your details once to pre-fill future cover pages."}
            </p>
          </div>
        </Link>
      </div>

      {/* Recent Work */}
      {hasCoverPages ? (
        <div className="academic-card overflow-hidden rounded-2xl border border-slate-200">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">Recent Work</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Reuse details or download a saved PDF.
              </p>
            </div>
            <span className="text-xs font-mono font-medium text-slate-600 bg-slate-100 px-2.5 py-1 rounded-full shrink-0">
              {coverPages.length} saved
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            {coverPages.map((cp) => {
              const formData = (cp.form_data as Record<string, string>) || {};
              const title =
                formData.assignmentTitle || formData.subject || "Untitled Cover Page";
              const subtitle = formData.assignmentSubtitle || formData.subjectCode || "";
              const date =
                formData.submissionDate || new Date(cp.created_at).toLocaleDateString();

              return (
                <div
                  key={cp.id}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-slate-900 truncate">{title}</h3>
                      <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5 flex-wrap">
                        {cp.template_name && (
                          <span className="font-medium text-slate-700">{cp.template_name}</span>
                        )}
                        {subtitle && <span>&bull; {subtitle}</span>}
                        <span>&bull; {date}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Link
                      href={`/create?reuse=${cp.id}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 text-xs font-semibold transition-colors"
                    >
                      <Copy className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Reuse</span>
                    </Link>

                    <a
                      href={`/api/pdf/download?id=${cp.id}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 text-xs font-semibold transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download</span>
                    </a>

                    <a
                      href={`/api/pdf/download?id=${cp.id}&inline=true`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors"
                      title="Open PDF"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="academic-card p-10 text-center border-dashed border-2 border-slate-200 rounded-2xl space-y-3">
          <div className="w-11 h-11 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <Clock className="w-5 h-5" />
          </div>
          <h2 className="text-base font-semibold text-slate-900">No saved cover pages yet</h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Create your first cover page to see it saved here for quick re-downloads.
          </p>
          <div className="pt-2">
            <Link
              href="/create"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-xl hover:bg-indigo-700 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Create Cover Page</span>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
