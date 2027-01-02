"use client";

import type { ReactNode } from "react";
import type { UnifiedCoverPageData } from "@/lib/types/cover-page";
import { DEFAULT_DEGREE } from "@/lib/templates/institutional";
import { blankFaculty, branchFor, other, semesters, sessions, subjectsFor, submissionTypes, teachersFor } from "@/lib/templates/tcea";
import { branchDepartments, branches, departments, levels } from "@/lib/templates/tcea-data";

interface Props {
  data: UnifiedCoverPageData;
  onChange: (updated: UnifiedCoverPageData) => void;
  errors: Record<string, string>;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="academic-card p-4 sm:p-6 space-y-4">
      <h3 className="border-b border-slate-100 pb-3 font-bold text-slate-900">{title}</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">{children}</div>
    </section>
  );
}

interface FieldProps {
  name: string;
  label: string;
  value?: string;
  options?: readonly string[];
  disabled?: boolean;
  optional?: boolean;
  date?: boolean;
  error?: string;
  onChange?: (value: string) => void;
}

function Field({ name, label, value, options, disabled, optional, date, error, onChange }: FieldProps) {
  const common = {
    id: name, name, value: value || "", disabled, required: !optional && !!onChange,
    "aria-invalid": !!error,
    "aria-describedby": error ? name + "-error" : undefined,
    className: "tool-input min-w-0 max-w-full truncate disabled:bg-slate-50 disabled:text-slate-500 aria-[invalid=true]:border-red-500",
  };
  return (
    <label className="tool-label">
      <span>{label}{common.required && " *"}</span>
      {options ? (
        <select {...common} onChange={(e) => onChange?.(e.target.value)}>
          <option value="" disabled>Select {label.toLowerCase()}</option>
          {options.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
      ) : (
        <input {...common} type={date ? "date" : "text"} maxLength={150} readOnly={!onChange}
          onChange={(e) => onChange?.(e.target.value)} />
      )}
      {error && <span id={name + "-error"} className="text-xs text-red-700">{error}</span>}
    </label>
  );
}

function TeacherFields({ data, onChange, errors, index }: Props & { index: 0 | 1 }) {
  const member = data.facultyDetails[index];
  const key = index ? "secondFaculty" : "faculty";
  const flag = index ? "customSecondFaculty" : "customFaculty";
  const manual = !!data.additionalDetails[flag];
  const teachers = teachersFor(member.department);
  function update(fields: Partial<typeof member>, custom = manual) {
    const facultyDetails = [...data.facultyDetails];
    facultyDetails[index] = { ...member, ...fields };
    onChange({
      ...data, facultyDetails,
      additionalDetails: { ...data.additionalDetails, [flag]: custom ? "yes" : undefined },
    });
  }

  return (
    <>
      <Field name={key + "Department"} label="Department" options={departments}
        value={member.department} error={errors[key + "Department"]}
        onChange={(department) => update({ department, name: "", designation: "" }, false)} />
      <Field name={key + "Name"} label="Faculty Name" options={[...teachers.map((t) => t.name), other]}
        disabled={!member.department} value={manual ? other : member.name}
        error={!manual ? errors[key + "Name"] : undefined}
        onChange={(choice) => {
          const teacher = teachers.find((t) => t.name === choice);
          update({ name: teacher?.name || "", designation: teacher?.designation || "" }, choice === other);
        }} />
      {manual && <Field name={key + "CustomName"} label="Custom Faculty Name" value={member.name}
        error={errors[key + "Name"]} onChange={(name) => update({ name })} />}
      <Field name={key + "Designation"} label="Designation" value={member.designation}
        error={manual ? errors[key + "Designation"] : undefined}
        onChange={manual ? (designation) => update({ designation }) : undefined} />
    </>
  );
}

export function TceaForm(props: Props) {
  const { data, onChange, errors } = props;
  const { studentDetails: student, courseDetails: course, submissionDetails: assignment,
    facultyDetails, additionalDetails } = data;
  const level = course.course === "Diploma" ? "Diploma" : "B.Tech";
  const branch = branchFor(student.department || "");
  const semester = student.classSemester;
  const subjects = subjectsFor(level, branch || "", semester);
  const manual = !!additionalDetails.customSubject;
  const hasSecond = facultyDetails.length > 1;
  const studentField = (fields: Partial<typeof student>) =>
    onChange({ ...data, studentDetails: { ...student, ...fields } });
  const courseField = (fields: Partial<typeof course>) =>
    onChange({ ...data, courseDetails: { ...course, ...fields } });
  const assignmentField = (fields: Partial<typeof assignment>) =>
    onChange({ ...data, submissionDetails: { ...assignment, ...fields } });

  // Invalidate all downstream choices together, including an old manual subject.
  function changeCourse(nextLevel: string, nextBranch = "", nextSemester = "") {
    onChange({
      ...data,
      courseDetails: { course: nextLevel === "Diploma" ? nextLevel : DEFAULT_DEGREE, courseName: "", courseCode: "" },
      studentDetails: { ...student, department: nextBranch, classSemester: nextSemester },
      additionalDetails: { ...additionalDetails, customSubject: undefined },
    });
  }

  return (
    <div className="space-y-5 text-sm">
      <Section title="Personal Information">
        <Field name="studentName" label="Name" value={student.fullName} error={errors.studentName}
          onChange={(fullName) => studentField({ fullName })} />
        <Field name="studentId" label="Student ID" value={student.studentId} error={errors.studentId}
          onChange={(studentId) => studentField({ studentId })} />
        <Field name="tuRollNo" label="T.U. Roll No." optional value={student.rollNo}
          onChange={(rollNo) => studentField({ rollNo })} />
        <Field name="tuRegistrationNo" label="T.U. Registration No." optional value={student.registrationNo}
          onChange={(registrationNo) => studentField({ registrationNo })} />
      </Section>

      <Section title="Course Details">
        <Field name="courseLevel" label="Course Level" options={levels} value={level}
          onChange={(next) => changeCourse(next)} />
        <Field name="branch" label="Branch" options={branches} value={branch} error={errors.branch}
          onChange={(next) => {
            const selected = branches.find((b) => b === next);
            if (selected) changeCourse(level, branchDepartments[selected]);
          }} />
        <Field name="semester" label="Semester" options={semesters(level)} disabled={!branch}
          value={branch ? semester : ""} error={errors.semester}
          onChange={(next) => changeCourse(level, student.department, next)} />
        <Field name="subject" label="Subject" options={[...subjects.map((s) => s.title), other]}
          disabled={!semester || !branch} value={manual ? other : course.courseName}
          error={manual ? undefined : errors.courseTitle}
          onChange={(choice) => {
            const selected = subjects.find((s) => s.title === choice);
            onChange({
              ...data,
              courseDetails: { ...course, courseName: selected?.title || "", courseCode: selected?.code || "" },
              additionalDetails: { ...additionalDetails, customSubject: choice === other ? "yes" : undefined },
            });
          }} />
        {branch && semester && !subjects.length && (
          <p className="sm:col-span-2 text-sm text-slate-600">
            No subjects are listed for this semester. Select Other to enter the subject and code.
          </p>
        )}
        {manual ? (
          <>
            <Field name="courseTitle" label="Custom Subject Name" value={course.courseName} error={errors.courseTitle}
              onChange={(courseName) => courseField({ courseName })} />
            <Field name="courseCode" label="Custom Subject Code" value={course.courseCode} error={errors.courseCode}
              onChange={(courseCode) => courseField({ courseCode })} />
          </>
        ) : (
          <>
            <Field name="courseCode" label="Subject Code" value={course.courseCode} />
            {subjects.some((s) => s.verify && s.title === course.courseName) && (
              <p className="self-end text-sm text-amber-800" role="status">
                Verify this code with your department. The reference and semester syllabus differ.
              </p>
            )}
          </>
        )}
      </Section>

      <Section title="Faculty Information">
        <TeacherFields {...props} index={0} />
        <label className="sm:col-span-2 flex items-center gap-2 font-medium text-slate-700 py-1">
          <input type="checkbox" name="addSecondFaculty" className="h-4 w-4 accent-indigo-600" checked={hasSecond}
            onChange={(e) => onChange({
              ...data,
              facultyDetails: e.target.checked ? [facultyDetails[0], blankFaculty(1)] : [facultyDetails[0]],
              additionalDetails: { ...additionalDetails, customSecondFaculty: undefined },
            })} />
          Add Second Faculty
        </label>
        {hasSecond && (
          <fieldset className="min-w-0 sm:col-span-2 border-t pt-3">
            <legend className="pr-3 font-semibold">Second faculty</legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4"><TeacherFields {...props} index={1} /></div>
          </fieldset>
        )}
      </Section>

      <Section title="Assignment Details">
        <Field name="session" label="Session" value={assignment.session} options={sessions} error={errors.session}
          onChange={(session) => assignmentField({ session })} />
        <Field name="submissionDate" label="Submission Date" date optional value={assignment.submissionDate}
          onChange={(submissionDate) => assignmentField({ submissionDate })} />
        <Field name="submissionType" label="Type" options={submissionTypes}
          value={assignment.submissionType} error={errors.submissionType}
          onChange={(submissionType) => assignmentField({ submissionType })} />
      </Section>
    </div>
  );
}
