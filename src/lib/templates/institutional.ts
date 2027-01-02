import type { TemplateFieldSchema } from "@/lib/supabase/types";
import type { UnifiedCoverPageData } from "@/lib/types/cover-page";

export const TCEA_NAME = "Techno College of Engineering Agartala";
export const TCEA_AFFILIATION = "An engineering college, Approved by AICTE, MHRD, GOVT. of INDIA, Affiliated to TRIPURA UNIVERSITY (A Central University)";
export const DEFAULT_DEGREE = "Bachelor of Technology";

export function isInstitutional(slug: string) {
  return slug === "tcea" || slug === "tripura-university";
}

export const assignmentFields = [
  { name: "courseTitle", label: "Course Title", section: "course", type: "text", required: true },
  { name: "courseCode", label: "Course Code", section: "course", type: "text", required: false },
  { name: "facultyName", label: "Faculty name", section: "faculty", type: "text", required: true },
  { name: "facultyDesignation", label: "Designation", section: "faculty", type: "text", required: false, defaultValue: "Assistant Professor" },
  { name: "facultyDepartment", label: "Faculty department", section: "faculty", type: "text", required: false },
  { name: "studentName", label: "Student name", section: "personal", type: "text", required: true },
  { name: "studentId", label: "Student ID", section: "personal", type: "text", required: true },
  { name: "tuRollNo", label: "T.U. Roll No.", section: "personal", type: "text", required: false },
  { name: "tuRegistrationNo", label: "T.U. Registration No.", section: "personal", type: "text", required: false },
  { name: "course", label: "Course / degree", section: "personal", type: "text", required: false, defaultValue: DEFAULT_DEGREE },
  { name: "department", label: "Department", section: "personal", type: "text", required: false },
  { name: "semester", label: "Semester", section: "personal", type: "text", required: false, defaultValue: "5" },
  { name: "submissionDate", label: "Date of Submission", section: "assignment", type: "date", required: false },
] satisfies (TemplateFieldSchema & { name: keyof AssignmentFields })[];

export interface AssignmentFields {
  courseTitle: string;
  courseCode: string;
  facultyName: string;
  facultyDesignation: string;
  facultyDepartment: string;
  studentName: string;
  studentId: string;
  tuRollNo: string;
  tuRegistrationNo: string;
  course: string;
  department: string;
  semester: string;
  submissionDate: string;
}

// Keep the existing draft shape. Course title and degree are independent.
// TU numbers reuse the existing roll and registration slots, never student ID.
export function assignmentValues(data: UnifiedCoverPageData): AssignmentFields {
  const student = data.studentDetails;
  const faculty = data.facultyDetails[0];
  return {
    courseTitle: data.courseDetails.courseName,
    courseCode: data.courseDetails.courseCode || "",
    facultyName: faculty?.name || "",
    facultyDesignation: faculty?.designation || "",
    facultyDepartment: faculty?.department || "",
    studentName: student.fullName,
    studentId: student.studentId,
    tuRollNo: student.rollNo || "",
    tuRegistrationNo: student.registrationNo || "",
    course: data.courseDetails.course ?? DEFAULT_DEGREE,
    department: student.department || "",
    semester: student.classSemester,
    submissionDate: data.submissionDetails.submissionDate,
  };
}

export function withAssignmentValues(data: UnifiedCoverPageData, fields: AssignmentFields): UnifiedCoverPageData {
  const [first, ...others] = data.facultyDetails;
  return {
    ...data,
    studentDetails: {
      ...data.studentDetails,
      fullName: fields.studentName,
      studentId: fields.studentId,
      rollNo: fields.tuRollNo,
      registrationNo: fields.tuRegistrationNo,
      department: fields.department,
      classSemester: fields.semester,
    },
    courseDetails: { courseName: fields.courseTitle, courseCode: fields.courseCode, course: fields.course },
    facultyDetails: [{
      id: first?.id || "fac-1", name: fields.facultyName, designation: fields.facultyDesignation,
      department: fields.facultyDepartment,
    }, ...others],
    submissionDetails: { ...data.submissionDetails, submissionDate: fields.submissionDate },
  };
}

export function validateAssignment(data: UnifiedCoverPageData) {
  const values = assignmentValues(data);
  const errors: Record<string, string> = {};
  for (const field of assignmentFields) {
    if (field.required && !values[field.name].trim()) errors[field.name] = field.label + " is required.";
  }
  return { valid: !Object.keys(errors).length, errors };
}

function departmentLine(value = "") {
  const name = value.trim().replace(/,+$/, "");
  return !name || /^(?:department|dept\.?)\s+of\s/i.test(name) ? name : "Department of " + name;
}

// Accept old flat preview records as well as the new field names. Only plain
// values leave this function. The template supplies the superscript markup.
export function printableAssignment(raw: Record<string, string>): Record<string, string> {
  const semester = raw.semester ?? raw.classSemester ?? "5";
  const match = /^(?:sem(?:ester)?\.?\s*)?(\d{1,2})(?:st|nd|rd|th)?$/i.exec(semester.trim());
  const number = Number(match?.[1]);
  const suffix = !match ? "" : number >= 11 && number <= 13 ? "th"
    : ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[number % 10] || "th";
  const date = raw.submissionDate?.trim();
  return {
    ...raw,
    heading: raw.submissionType?.trim().toUpperCase() || "ASSIGNMENT",
    secondFacultyDesignation: raw.secondFacultyDesignation?.trim().replace(/,+$/, "") || "",
    secondFacultyDepartmentLine: departmentLine(raw.secondFacultyDepartment),
    secondDesignationComma: raw.secondFacultyDesignation?.trim() ? "," : "",
    secondDepartmentComma: raw.secondFacultyDepartment?.trim() ? "," : "",
    courseTitle: raw.courseTitle ?? raw.courseName ?? raw.subject ?? "",
    courseCode: raw.courseCode ?? raw.subjectCode ?? "",
    facultyDesignation: raw.facultyDesignation?.trim().replace(/,+$/, "") || "",
    facultyDepartmentLine: departmentLine(raw.facultyDepartment),
    designationComma: raw.facultyDesignation?.trim() ? "," : "",
    departmentComma: raw.facultyDepartment?.trim() ? "," : "",
    studentName: raw.studentName ?? raw.fullName ?? "",
    tuRollNo: raw.tuRollNo ?? raw.rollNo ?? "",
    tuRegistrationNo: raw.tuRegistrationNo ?? raw.registrationNo ?? "",
    course: raw.course ?? DEFAULT_DEGREE,
    departmentLine: departmentLine(raw.department),
    semester: match?.[1] ?? semester,
    suffix,
    submissionDate: date ? date.replace(/^(\d{4})-(\d\d)-(\d\d)$/, "$3/$2/$1") : "__/__/2026",
  };
}
