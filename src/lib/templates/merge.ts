import type { UserProfileRow, TemplateFieldSchema } from "@/lib/supabase/types";
import { getCurrentAcademicYear } from "@/lib/types/cover-page";

/**
 * Merges a student profile with a template field_schema to produce pre-filled form values.
 * Strictly keeps studentId and rollNo distinct, and never injects fake placeholder values.
 */
export function mergeProfileWithSchema(
  fieldSchema: TemplateFieldSchema[],
  profile: UserProfileRow | null,
  platformUniqueUserId?: string
): Record<string, string> {
  const values: Record<string, string> = {};
  const extra = (profile?.extra_fields as Record<string, unknown>) || {};

  const institutionalStudentId =
    (extra.student_id as string) ||
    (extra.studentId as string) ||
    "";

  const institutionalRollNo =
    (extra.roll_no as string) ||
    (extra.rollNo as string) ||
    "";

  const profileColumnMap: Record<string, string | null | undefined> = {
    fullName: profile?.full_name,
    studentName: profile?.full_name,
    institutionName: profile?.institution_name,
    institution: profile?.institution_name,
    courseDetails: profile?.course_details,
    course: profile?.course_details,
    courseTitle: (extra.course_name || extra.courseName || extra.subject) as string | undefined,
    courseCode: (extra.subject_code || extra.subjectCode) as string | undefined,
    semester: (extra.class_semester || extra.classSemester) as string | undefined,
    tuRollNo: institutionalRollNo,
    tuRegistrationNo: (extra.registration_no || extra.registrationNo) as string | undefined,
    studentId: institutionalStudentId || undefined,
    rollNo: institutionalRollNo || undefined,
    registrationNo: (extra.registration_no as string) || (extra.registrationNo as string) || undefined,
    enrollmentNo: (extra.enrollment_no as string) || (extra.enrollmentNo as string) || undefined,
    departmentCode: (extra.department_code as string) || (extra.departmentCode as string) || undefined,
    department: (extra.department as string) || (extra.department_code as string) || undefined,
    academicYear: (extra.academic_year as string) || (extra.academicYear as string) || getCurrentAcademicYear(),
    session: (extra.session as string) || (extra.academic_year as string) || getCurrentAcademicYear(),
    uniqueUserId: platformUniqueUserId || undefined,
    platformId: platformUniqueUserId || undefined,
  };

  for (const field of fieldSchema) {
    const key = field.name;

    if (extra[key] !== undefined && extra[key] !== null && String(extra[key]).trim() !== "") {
      values[key] = String(extra[key]);
      continue;
    }

    const snakeKey = key.replace(/([A-Z])/g, "_$1").toLowerCase();
    if (extra[snakeKey] !== undefined && extra[snakeKey] !== null && String(extra[snakeKey]).trim() !== "") {
      values[key] = String(extra[snakeKey]);
      continue;
    }

    if (
      profileColumnMap[key] !== undefined &&
      profileColumnMap[key] !== null &&
      String(profileColumnMap[key]).trim() !== ""
    ) {
      values[key] = String(profileColumnMap[key]);
      continue;
    }

    values[key] = field.defaultValue || "";
  }

  return values;
}
