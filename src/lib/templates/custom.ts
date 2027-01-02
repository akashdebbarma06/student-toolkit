import { z } from "zod";
import { TEMPLATE_SLUGS } from "./slugs";

const field = z.string().max(500);
const optional = field.optional();

export const layoutSchema = z.object({
  enabled: z.boolean(),
  style: z.enum(["single", "double", "triple", "none"]),
  thickness: z.enum(["narrow", "medium", "bold"]),
  color: z.string().regex(/^#[a-fA-F0-9]{6}$/).optional(),
  inset: z.union([z.literal(8), z.literal(10), z.literal(15)]).optional(),
  font: z.enum(["default", "serif", "sans"]).optional(),
}).strict();

// Never accept client HTML, file contents, account IDs or storage URLs.
export const customSchema = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(1).max(60),
  slug: z.string().refine((slug) => Object.hasOwn(TEMPLATE_SLUGS, slug)),
  logo: z.string().regex(/^builtin-[a-z-]{1,64}$/).nullable(),
  layout: layoutSchema,
  fields: z.object({
    studentDetails: z.object({
      fullName: field, institutionName: field, studentId: field, rollNo: optional,
      enrollmentId: optional, registrationNo: optional, department: optional, classSemester: field,
    }).strict(),
    courseDetails: z.object({ courseName: field, courseCode: optional, course: optional }).strict(),
    facultyDetails: z.array(z.object({
      id: field, name: field, department: optional, designation: optional,
    }).strict()).min(1).max(10),
    submissionDetails: z.object({ submissionType: field, session: optional, submissionDate: field }).strict(),
    additionalDetails: z.object({
      assignmentTitle: optional, assignmentSubtitle: optional, paperName: optional,
      essayTitle: optional, dueDate: optional, experimentNo: optional,
      benchNo: optional, batchGroup: optional,
      customSubject: z.literal("yes").optional(),
      customFaculty: z.literal("yes").optional(),
      customSecondFaculty: z.literal("yes").optional(),
    }).strict(),
  }).strict(),
}).strict().refine((data) => new TextEncoder().encode(JSON.stringify(data)).length <= 32000);

export type CustomTemplate = z.infer<typeof customSchema>;
export const LOCAL_CUSTOM_KEY = "student_toolkit_custom_templates";

export function localTemplates(): CustomTemplate[] {
  return z.array(customSchema).parse(JSON.parse(localStorage.getItem(LOCAL_CUSTOM_KEY) || "[]"));
}
