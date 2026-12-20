import React from "react";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { redirect } from "next/navigation";
import { ProfileFormContainer } from "@/components/profile/profile-form-container";
import { createAdminClient } from "@/lib/supabase/admin";
import { getUserByEmail, getUserProfile, isValidUuid } from "@/lib/supabase/queries";
import { getCurrentAcademicYear } from "@/lib/types/cover-page";
import type { ProfileFormValues } from "@/lib/validations/profile";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Student Profile — Student Toolkit",
  description: "Save your student details for automatic cover page autofill.",
};

export default async function ProfilePage() {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect("/auth/signin?callbackUrl=/profile");
  }

  let userId = session.user.id || "";
  let uniqueUserId = session.user.uniqueUserId || "";
  const sessionName = session.user.name || "";

  let initialValues: ProfileFormValues = {
    fullName: sessionName,
    institutionName: "",
    courseDetails: "",
    academicYear: getCurrentAcademicYear(),
    studentId: "",
    rollNo: "",
    enrollmentNo: "",
    registrationNo: "",
    departmentCode: "",
  };

  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (supabaseUrl && serviceKey) {
      const admin = createAdminClient();
      if (!isValidUuid(userId) && session.user.email) {
        const dbUser = await getUserByEmail(admin, session.user.email);
        if (dbUser) {
          userId = dbUser.id;
          uniqueUserId = dbUser.unique_user_id;
        }
      }

      if (isValidUuid(userId)) {
        const profile = await getUserProfile(admin, userId);
        if (profile) {
          const extra = (profile.extra_fields as Record<string, unknown>) || {};
          initialValues = {
            fullName: profile.full_name || sessionName,
            institutionName: profile.institution_name || "",
            courseDetails: profile.course_details || "",
            academicYear: (extra.academic_year as string) || getCurrentAcademicYear(),
            studentId: (extra.student_id as string) || (extra.studentId as string) || "",
            rollNo: (extra.roll_no as string) || (extra.rollNo as string) || "",
            enrollmentNo: (extra.enrollment_no as string) || "",
            registrationNo: (extra.registration_no as string) || "",
            departmentCode: (extra.department_code as string) || "",
          };
        }
      }
    }
  } catch (err) {
    console.error("ProfilePage load fallback:", err);
  }

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-slate-200">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Student Profile
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Save your name, institution, and IDs once to pre-fill future cover pages.
        </p>
      </div>

      <ProfileFormContainer
        initialValues={initialValues}
        uniqueUserId={uniqueUserId}
      />
    </div>
  );
}
