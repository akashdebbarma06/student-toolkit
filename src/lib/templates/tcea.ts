import { initialValuesToUnifiedData, type FacultyMember, type UnifiedCoverPageData } from "../types/cover-page";
import { assignmentValues, DEFAULT_DEGREE } from "./institutional";
import { branches, branchDepartments, courses, departments, faculty, type Subject } from "./tcea-data";

export const sessions = ["2024-25", "2025-26", "2026-27", "2027-28", "2028-29", "2029-30"];
export const submissionTypes = ["Assignment-I", "Assignment-II", "Lab Copy", "Report", "Laboratory Record Book"];
export const other = "Other";

export function semesters(level: string) {
  const length = level === "B.Tech" ? 8 : level === "Diploma" ? 6 : 0;
  return Array.from({ length }, (_, i) => String(i + 1));
}

const canonical = (name: string) => name.toLowerCase().replace(/\band\b|[^a-z]/g, "");

export function branchFor(value: string) {
  const key = canonical(value);
  return branches.find((b) => [b, branchDepartments[b]].some((name) => canonical(name) === key)
    || (b === "Electrical" && key === "ee") || (b === "Mechanical" && key === "me")
    || (b === "Civil" && key === "ce"));
}

export function subjectsFor(level: string, branch: string, semester: string): readonly Subject[] {
  if (!branches.some((b) => b === branch) || !semesters(level).includes(semester)) return [];
  const group = Number(semester) <= 2 ? "Common (all branches)" : branch;
  return courses.find((row) => row.level === level && row.branch === group &&
    row.semester === Number(semester))?.subjects ?? [];
}

export function teachersFor(department = "") {
  const key = departments.find((d) => d === department);
  return key ? faculty[key] : [];
}

export function blankFaculty(index: number): FacultyMember {
  return { id: "fac-" + (index + 1), name: "", designation: "", department: "" };
}

// Upgrade old free-text drafts without dropping hand-entered titles or teacher names.
export function normalizeTcea(data: UnifiedCoverPageData): UnifiedCoverPageData {
  const student = data.studentDetails;
  const branch = branchFor(student.department || "");
  const level = /diploma/i.test(data.courseDetails.course || "") ? "Diploma" : "B.Tech";
  const sem = student.classSemester?.match(/\b([1-8])(?:st|nd|rd|th)?\b/i)?.[1] || "";
  const semester = branch && semesters(level).includes(sem) ? sem : "";
  const assignment = data.submissionDetails;
  const year = (assignment.session || "").replace(/^(\d{4})-20(\d\d)$/, "$1-$2");
  const details = { ...data.additionalDetails };
  const subject = subjectsFor(level, branch || "", semester).find((s) => s.title === data.courseDetails.courseName);
  const code = data.courseDetails.courseCode;
  if (data.courseDetails.courseName && (!subject || (code && code !== subject.code))) {
    details.customSubject = "yes";
  }

  const members = data.facultyDetails.slice(0, 2).map((member, index) => {
    const raw = member.department || "";
    const deptBranch = branchFor(raw);
    const department = deptBranch ? branchDepartments[deptBranch] :
      departments.find((d) => canonical(d) === canonical(raw)) || "";
    const teacher = teachersFor(department).find((t) => t.name === member.name);
    const flag = index ? "customSecondFaculty" : "customFaculty";
    if (member.name && !teacher) details[flag] = "yes";
    const designation = details[flag] ? member.designation : teacher?.designation;
    return { ...member, department, designation: designation || "" };
  });

  return {
    ...data,
    studentDetails: { ...student, department: branch ? branchDepartments[branch] : "", classSemester: semester },
    courseDetails: {
      ...data.courseDetails, course: level === "Diploma" ? level : DEFAULT_DEGREE,
      courseCode: details.customSubject ? code : subject?.code || "",
    },
    facultyDetails: members.length ? members : [blankFaculty(0)],
    additionalDetails: details,
    submissionDetails: {
      ...assignment,
      session: sessions.includes(year) ? year : "",
      submissionType: submissionTypes.includes(assignment.submissionType) ? assignment.submissionType : submissionTypes[0],
    },
  };
}

export function initialTceaData(values: Record<string, string>) {
  const data = initialValuesToUnifiedData(values, true);
  data.submissionDetails.submissionType = values.submissionType || values.tceaType || submissionTypes[0];
  return normalizeTcea(data);
}

export function tceaValues(data: UnifiedCoverPageData) {
  const second = data.facultyDetails[1];
  return {
    ...assignmentValues(data),
    session: data.submissionDetails.session || "",
    submissionType: data.submissionDetails.submissionType,
    secondFacultyName: second?.name || "",
    secondFacultyDesignation: second?.designation || "",
    secondFacultyDepartment: second?.department || "",
  };
}

export function validateTcea(data: UnifiedCoverPageData) {
  const values = tceaValues(data);
  const errors: Record<string, string> = {};
  const need = (key: string, value?: string) => {
    if (!value?.trim()) errors[key] = "Required";
  };
  need("studentName", values.studentName);
  need("studentId", values.studentId);
  need("branch", branchFor(values.department));
  need("semester", values.semester);
  need("courseTitle", values.courseTitle);
  need("courseCode", values.courseCode);
  data.facultyDetails.forEach((member, i) => {
    const key = i ? "secondFaculty" : "faculty";
    need(key + "Department", member.department);
    need(key + "Name", member.name);
    need(key + "Designation", member.designation);
  });
  need("session", values.session);
  need("submissionType", values.submissionType);
  return { valid: !Object.keys(errors).length, errors };
}
