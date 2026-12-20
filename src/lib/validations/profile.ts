import { z } from "zod";

export const profileFormSchema = z.object({
  fullName: z
    .string()
    .min(2, "Full name must be at least 2 characters")
    .max(100, "Name cannot exceed 100 characters"),
  institutionName: z
    .string()
    .min(2, "Institution name is required")
    .max(150, "Institution name cannot exceed 150 characters"),
  courseDetails: z
    .string()
    .min(2, "Course or major is required")
    .max(150, "Course details cannot exceed 150 characters"),
  academicYear: z
    .string()
    .min(4, "Academic year or batch is required")
    .max(30, "Academic year cannot exceed 30 characters"),
  studentId: z.string().max(50).optional().or(z.literal("")),
  rollNo: z.string().max(50).optional().or(z.literal("")),
  enrollmentNo: z.string().max(50).optional().or(z.literal("")),
  registrationNo: z.string().max(50).optional().or(z.literal("")),
  departmentCode: z.string().max(50).optional().or(z.literal("")),
});

export type ProfileFormValues = z.infer<typeof profileFormSchema>;

/**
 * Single source of truth for profile autofill completion percentage (0-100).
 */
export function calculateProfileCompletion(values: Partial<ProfileFormValues>): number {
  let score = 0;
  if (values.fullName?.trim()) score += 25;
  if (values.institutionName?.trim()) score += 25;
  if (values.courseDetails?.trim()) score += 20;
  if (values.academicYear?.trim()) score += 15;
  if (values.studentId?.trim() || values.rollNo?.trim()) score += 10;
  if (values.enrollmentNo?.trim() || values.registrationNo?.trim() || values.departmentCode?.trim()) {
    score += 5;
  }
  return Math.min(score, 100);
}
