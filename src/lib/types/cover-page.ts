import { escapeHtml } from "@/lib/templates/render-html";

export interface FacultyMember {
  id: string;
  name: string;
  department?: string;
  designation?: string;
}

export interface StudentDetails {
  fullName: string;
  institutionName: string;
  studentId: string;
  rollNo?: string;
  enrollmentId?: string;
  registrationNo?: string;
  department?: string;
  classSemester: string;
}

export interface CourseDetails {
  courseName: string;
  course?: string;
  courseCode?: string;
}

export interface SubmissionDetails {
  submissionType: string;
  session?: string;
  submissionDate: string;
}

export interface AdditionalDetails {
  assignmentTitle?: string;
  assignmentSubtitle?: string;
  paperName?: string;
  essayTitle?: string;
  dueDate?: string;
  experimentNo?: string;
  benchNo?: string;
  batchGroup?: string;
  [key: string]: string | undefined;
}

export interface UnifiedCoverPageData {
  studentDetails: StudentDetails;
  courseDetails: CourseDetails;
  facultyDetails: FacultyMember[];
  submissionDetails: SubmissionDetails;
  additionalDetails: AdditionalDetails;
}

export const SUBMISSION_TYPES = [
  "Assignment",
  "Lab Report",
  "Project Report",
  "Term Paper",
  "Essay",
  "Dissertation / Thesis",
  "Practical Record",
  "Seminar Presentation",
] as const;

export type SubmissionType = (typeof SUBMISSION_TYPES)[number];

export const COMMON_FACULTY_DESIGNATIONS = [
  "Professor & Head of Department",
  "Professor",
  "Associate Professor",
  "Assistant Professor",
  "Senior Lecturer",
  "Lecturer",
  "Lab Instructor / Technical Officer",
  "Teaching Assistant",
  "Research Supervisor",
] as const;

/**
 * Computes the current academic year string (e.g. "2026-2027").
 */
export function getCurrentAcademicYear(date = new Date()): string {
  const year = date.getFullYear();
  const month = date.getMonth(); // 0 = Jan, 6 = July
  const startYear = month >= 6 ? year : year - 1;
  return `${startYear}-${startYear + 1}`;
}

/**
 * Initializes a structured UnifiedCoverPageData object from incoming flat key-value pairs.
 */
export function initialValuesToUnifiedData(
  initial: Record<string, string>,
  assignment = false
): UnifiedCoverPageData {
  const today = new Date().toISOString().split("T")[0];

  const facultyList: FacultyMember[] = [];
  const primaryFacultyName = initial.facultyName || "";
  if (primaryFacultyName || initial.facultyDesignation || initial.facultyDepartment) {
    facultyList.push({
      id: "fac-1",
      name: primaryFacultyName,
      department: initial.facultyDepartment || (assignment ? "" : initial.department) || "",
      designation: initial.facultyDesignation || "Assistant Professor",
    });
  } else {
    facultyList.push({
      id: "fac-1",
      name: "",
      department: "",
      designation: "Assistant Professor",
    });
  }

  if (initial.secondFacultyName) {
    facultyList.push({
      id: "fac-2",
      name: initial.secondFacultyName,
      department: initial.secondFacultyDepartment || "",
      designation: initial.secondFacultyDesignation || "Assistant Professor",
    });
  }

  let subType = initial.submissionType || "Assignment";
  const lowerSub = subType.toLowerCase();
  if (lowerSub.includes("lab") || lowerSub.includes("practical") || initial.experimentNo) {
    subType = "Lab Report";
  } else if (lowerSub.includes("project") || lowerSub.includes("capstone")) {
    subType = "Project Report";
  } else if (lowerSub.includes("paper")) {
    subType = "Term Paper";
  } else if (lowerSub.includes("essay")) {
    subType = "Essay";
  } else if (lowerSub.includes("thesis") || lowerSub.includes("dissertation")) {
    subType = "Dissertation / Thesis";
  }

  return {
    studentDetails: {
      fullName: initial.fullName || initial.studentName || "",
      institutionName: initial.institutionName || initial.institution || "",
      studentId: initial.studentId || "",
      rollNo: initial.tuRollNo || initial.rollNo || "",
      enrollmentId: initial.enrollmentId || initial.enrollmentNo || "",
      registrationNo: initial.tuRegistrationNo || initial.registrationNo || "",
      department: initial.department || initial.departmentCode || initial.branch || "",
      classSemester: initial.classSemester || initial.semester || "",
    },
    courseDetails: {
      courseName: initial.courseTitle || initial.courseName || initial.subject || "",
      ...(assignment ? { course: initial.course } : {}),
      courseCode: initial.courseCode || initial.subjectCode || "",
    },
    facultyDetails: facultyList,
    submissionDetails: {
      submissionType: subType,
      session: initial.session || initial.academicYear || getCurrentAcademicYear(),
      submissionDate: initial.submissionDate || (assignment ? "" : today),
    },
    additionalDetails: {
      assignmentTitle:
        initial.assignmentTitle ||
        initial.paperName ||
        initial.essayTitle ||
        "",
      assignmentSubtitle: initial.assignmentSubtitle || "",
      paperName: initial.paperName || initial.assignmentTitle || "",
      essayTitle: initial.essayTitle || initial.assignmentTitle || "",
      dueDate: initial.dueDate || "",
      experimentNo: initial.experimentNo || "",
      benchNo: initial.benchNo || "",
      batchGroup: initial.batchGroup || "",
    },
  };
}

/**
 * Transforms unified structured data into flat key-value pairs for template rendering.
 * Keeps studentId, rollNo, classSemester, and session distinct.
 */
export function unifiedDataToFlatValues(
  data: UnifiedCoverPageData
): Record<string, string> {
  const flat: Record<string, string> = {};

  flat.fullName = data.studentDetails.fullName;
  flat.studentName = data.studentDetails.fullName;
  flat.institutionName = data.studentDetails.institutionName;
  flat.institution = data.studentDetails.institutionName;
  flat.studentId = data.studentDetails.studentId;
  flat.rollNo = data.studentDetails.rollNo || "";
  flat.id = data.studentDetails.studentId;
  flat.enrollmentId = data.studentDetails.enrollmentId || "";
  flat.enrollmentNo = data.studentDetails.enrollmentId || "";
  flat.registrationNo = data.studentDetails.registrationNo || "";
  flat.department = data.studentDetails.department || "";
  flat.departmentCode = data.studentDetails.department || "";
  flat.branch = data.studentDetails.department || "";
  flat.classSemester = data.studentDetails.classSemester;
  flat.semester = data.studentDetails.classSemester;

  flat.courseName = data.courseDetails.courseName;
  flat.subject = data.courseDetails.courseName;
  flat.courseCode = data.courseDetails.courseCode || "";
  flat.subjectCode = data.courseDetails.courseCode || "";

  flat.submissionType = data.submissionDetails.submissionType;
  flat.session = data.submissionDetails.session || "";
  flat.submissionDate = data.submissionDetails.submissionDate;

  const title =
    data.additionalDetails.assignmentTitle ||
    data.additionalDetails.paperName ||
    data.additionalDetails.essayTitle ||
    "";
  flat.assignmentTitle = title;
  flat.assignmentSubtitle = data.additionalDetails.assignmentSubtitle || "";
  flat.paperName = data.additionalDetails.paperName || title;
  flat.essayTitle = data.additionalDetails.essayTitle || title;
  flat.dueDate = data.additionalDetails.dueDate || "";
  flat.experimentNo = data.additionalDetails.experimentNo || "";
  flat.benchNo = data.additionalDetails.benchNo || "";
  flat.batchGroup = data.additionalDetails.batchGroup || "";

  if (data.facultyDetails.length > 0) {
    const f1 = data.facultyDetails[0];
    flat.facultyName = f1.name;
    flat.facultyDesignation = f1.designation || "";
    flat.facultyDepartment = f1.department || "";
  } else {
    flat.facultyName = "";
    flat.facultyDesignation = "";
    flat.facultyDepartment = "";
  }

  if (data.facultyDetails.length > 1) {
    const f2 = data.facultyDetails[1];
    flat.secondFacultyName = f2.name;
    flat.secondFacultyDesignation = f2.designation || "";
    flat.secondFacultyDepartment = f2.department || "";
  } else {
    flat.secondFacultyName = "";
    flat.secondFacultyDesignation = "";
    flat.secondFacultyDepartment = "";
  }

  flat.facultyHtml = data.facultyDetails
    .filter((f) => f.name.trim().length > 0)
    .map((f, idx) => {
      const safeName = escapeHtml(f.name.trim());
      const parts = [f.designation?.trim(), f.department?.trim()]
        .filter(Boolean)
        .map((p) => escapeHtml(p!));
      const metaLine = parts.join(" &bull; ");
      return `
      <div class="faculty-item" style="margin-top:${idx === 0 ? "0" : "8px"};">
        <div class="val" style="font-size:11pt;font-weight:bold;">${safeName}</div>
        ${metaLine ? `<div class="val" style="font-size:9.5pt;color:#475569;">${metaLine}</div>` : ""}
      </div>`;
    })
    .join("");

  return flat;
}

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

/**
 * Validates required fields for cover page creation.
 */
export function validateUnifiedCoverPageData(
  data: UnifiedCoverPageData
): ValidationResult {
  const errors: Record<string, string> = {};

  if (!data.studentDetails.fullName.trim()) {
    errors["studentDetails.fullName"] = "Student full name is required.";
  }
  if (!data.studentDetails.institutionName.trim()) {
    errors["studentDetails.institutionName"] = "Institution name is required.";
  }
  if (!data.studentDetails.studentId.trim()) {
    errors["studentDetails.studentId"] = "Student ID is required.";
  }
  if (!data.studentDetails.classSemester.trim()) {
    errors["studentDetails.classSemester"] = "Class or Semester is required.";
  }
  if (!data.courseDetails.courseName.trim()) {
    errors["courseDetails.courseName"] = "Course or Subject name is required.";
  }

  const primaryFaculty = data.facultyDetails[0];
  if (!primaryFaculty || !primaryFaculty.name.trim()) {
    errors["facultyDetails.0.name"] = "Primary faculty or instructor name is required.";
  }

  if (!data.submissionDetails.submissionType.trim()) {
    errors["submissionDetails.submissionType"] = "Submission type is required.";
  }
  if (!data.submissionDetails.submissionDate.trim()) {
    errors["submissionDetails.submissionDate"] = "Submission date is required.";
  }

  const title =
    data.additionalDetails.assignmentTitle ||
    data.additionalDetails.paperName ||
    data.additionalDetails.essayTitle ||
    "";
  if (!title.trim()) {
    errors["additionalDetails.assignmentTitle"] = "Title is required.";
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}
