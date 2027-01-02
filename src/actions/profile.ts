"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { profileFormSchema, type ProfileFormValues } from "@/lib/validations/profile";
import { createAdminClient } from "@/lib/supabase/admin";
import { generateUniqueUserId } from "@/lib/auth/unique-id";
import { revalidatePath } from "next/cache";
import type { AuthProvider } from "@/lib/supabase/types";

export interface ProfileActionResult {
  success: boolean;
  uniqueUserId?: string;
  error?: string;
}

function toFriendlyDatabaseError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();
  if (
    lower.includes("fetch failed") ||
    lower.includes("enotfound") ||
    lower.includes("econnrefused") ||
    lower.includes("network") ||
    lower.includes("missing next_public_supabase_url")
  ) {
    return "Could not connect to the database right now. Check your Supabase connection or try again later.";
  }
  return "Unable to save your profile right now. Please try again.";
}

/**
 * Server action to save or update the signed-in student's baseline profile.
 */
export async function saveStudentProfileAction(
  data: ProfileFormValues
): Promise<ProfileActionResult> {
  const session = await getServerSession(authOptions);

  if (!session?.user?.email) {
    return {
      success: false,
      error: "Please sign in to save your profile.",
    };
  }

  const validationResult = profileFormSchema.safeParse(data);
  if (!validationResult.success) {
    const errorMsg = validationResult.error.issues
      .map((issue) => issue.message)
      .join(", ");
    return {
      success: false,
      error: errorMsg,
    };
  }

  const values = validationResult.data;

  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceKey) {
      return {
        success: false,
        error: "Database is not configured yet. Please set Supabase environment variables.",
      };
    }

    const adminClient = createAdminClient();
    const authProvider: AuthProvider =
      session.user.authProvider === "github" ? "github" : "google";

    const userRow = await adminClient
      .from("users")
      .select("id, unique_user_id")
      .eq("email", session.user.email)
      .maybeSingle();

    if (userRow.error) {
      throw userRow.error;
    }

    let userId = userRow.data?.id;
    let uniqueUserId = userRow.data?.unique_user_id;

    if (!userId) {
      uniqueUserId = await generateUniqueUserId(adminClient);
      const { data: newUser, error: createError } = await adminClient
        .from("users")
        .insert({
          email: session.user.email,
          auth_provider: authProvider,
          auth_provider_id: session.user.id || session.user.email,
          unique_user_id: uniqueUserId,
        })
        .select("id, unique_user_id")
        .single();

      if (createError || !newUser) {
        throw createError || new Error("Failed to initialize user identity record.");
      }
      userId = newUser.id;
      uniqueUserId = newUser.unique_user_id;
    } else if (!uniqueUserId) {
      uniqueUserId = await generateUniqueUserId(adminClient);
      await adminClient
        .from("users")
        .update({ unique_user_id: uniqueUserId })
        .eq("id", userId);
    }

    // A profile edit should keep cover-only defaults saved from the editor.
    const { data: current, error: readError } = await adminClient
      .from("user_profiles").select("extra_fields").eq("user_id", userId).maybeSingle();
    if (readError) throw readError;
    const extraFields = {
      ...(current?.extra_fields as Record<string, string> || {}),
      academic_year: values.academicYear,
      student_id: values.studentId || null,
      roll_no: values.rollNo || null,
      enrollment_no: values.enrollmentNo || null,
      registration_no: values.registrationNo || null,
      department_code: values.departmentCode || null,
    };

    const { error: profileError } = await adminClient.from("user_profiles").upsert({
      user_id: userId,
      full_name: values.fullName,
      institution_name: values.institutionName,
      course_details: values.courseDetails,
      extra_fields: extraFields,
      updated_at: new Date().toISOString(),
    });

    if (profileError) {
      throw profileError;
    }

    revalidatePath("/profile");
    revalidatePath("/create");
    revalidatePath("/dashboard");

    return {
      success: true,
      uniqueUserId,
    };
  } catch (err: unknown) {
    console.error("Save profile error:", err);
    return {
      success: false,
      error: toFriendlyDatabaseError(err),
    };
  }
}

/**
 * Saves current cover page form values as persistent autofill defaults for signed-in users.
 */
export async function saveAutofillDefaultsAction(
  formData: Record<string, string>
): Promise<{ success: boolean; error?: string }> {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.email) {
      return {
        success: false,
        error: "Sign in to save defaults across devices. Your draft is still saved in this browser.",
      };
    }

    const adminClient = createAdminClient();

    const { data: userRow, error: userErr } = await adminClient
      .from("users")
      .select("id")
      .eq("email", session.user.email)
      .maybeSingle();

    if (userErr) {
      throw userErr;
    }

    if (!userRow?.id) {
      return { success: false, error: "Please save your profile on the Profile page first." };
    }

    const userId = userRow.id;

    const { data: currentProfile, error: readError } = await adminClient
      .from("user_profiles")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();

    if (readError) throw readError;
    const assignment = Object.hasOwn(formData, "courseTitle");
    const existingExtra = (currentProfile?.extra_fields as Record<string, string>) || {};
    const mergedExtra = {
      ...existingExtra,
      student_id: formData.studentId || existingExtra.student_id || "",
      roll_no: formData.tuRollNo ?? (formData.rollNo || existingExtra.roll_no || ""),
      enrollment_no: formData.enrollmentNo || existingExtra.enrollment_no || "",
      registration_no: formData.tuRegistrationNo ?? (formData.registrationNo || existingExtra.registration_no || ""),
      department_code: formData.department || existingExtra.department_code || "",
      academic_year: formData.session || existingExtra.academic_year || "",
      ...(assignment ? {
        course_title: formData.courseTitle,
        course_code: formData.courseCode,
        faculty_name: formData.facultyName,
        faculty_designation: formData.facultyDesignation,
        faculty_department: formData.facultyDepartment,
        semester: formData.semester,
        submission_date: formData.submissionDate,
        ...(formData.submissionType ? {
          tcea_type: formData.submissionType,
          second_faculty_name: formData.secondFacultyName || "",
          second_faculty_designation: formData.secondFacultyDesignation || "",
          second_faculty_department: formData.secondFacultyDepartment || "",
        } : {}),
      } : {}),
    };

    const { error: upsertError } = await adminClient.from("user_profiles").upsert({
      user_id: userId,
      full_name: formData.studentName || formData.fullName || currentProfile?.full_name || null,
      institution_name: formData.institutionName || currentProfile?.institution_name || null,
      course_details: assignment
        ? formData.course || currentProfile?.course_details || null
        : formData.courseName || formData.subject || currentProfile?.course_details || null,
      extra_fields: mergedExtra,
      updated_at: new Date().toISOString(),
    });

    if (upsertError) {
      throw upsertError;
    }

    revalidatePath("/profile");
    revalidatePath("/create");
    revalidatePath("/dashboard");

    return { success: true };
  } catch (err: unknown) {
    console.error("Save autofill defaults error:", err);
    return { success: false, error: toFriendlyDatabaseError(err) };
  }
}
