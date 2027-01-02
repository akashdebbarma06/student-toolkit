import { TCEA_AFFILIATION, TCEA_NAME } from "./institutional";

const pageStyle = `
  @page { size: A4; margin: 0; }
  * { box-sizing: border-box; }
  html, body { margin: 0; background: white; color: black; }
  body {
    width: 210mm;
    height: 297mm;
    padding: 20mm 14mm;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    text-align: center;
    font: 14pt/1.28 "Times New Roman", Times, serif;
    overflow-wrap: anywhere;
    print-color-adjust: exact;
    -webkit-print-color-adjust: exact;
  }
  h1, h2, p { margin: 0; }
  h1 { color: var(--accent); font-size: 20pt; line-height: 1.15; }
  h2 { font-size: 15pt; text-decoration: underline; color: var(--accent); margin-bottom: 1.5mm; }
  .assignment { font-size: 19pt; line-height: 1.1; font-weight: bold; }
  .subject { line-height: 1.45; }
  .person { font-weight: bold; font-size: 15pt; }
  .faculty p:not(.person) { font-style: italic; }
  .logo { display: block; object-fit: contain; margin: 0 auto; width: 42mm; height: 42mm; }
  sup { font-size: 65%; vertical-align: super; line-height: 0; }
  body.compact { font-size: 12pt; line-height: 1.16; padding-top: 13mm; padding-bottom: 13mm; }
  .compact .person { font-size: 13pt; }
  .compact .logo { width: 32mm; height: 32mm; }
  @media print { body { width: 100%; height: 100vh; } }
`;

function subject(showSession = false) {
  return `<section class="subject">
  <p><strong>Course Title:</strong> {{courseTitle}}</p>
  <p><strong>Course Code:</strong> {{courseCode}}</p>
  ${showSession ? "{{#session}}<p><strong>Session:</strong> {{session}}</p>{{/session}}" : ""}
</section>`;
}

const secondFaculty = `{{#secondFacultyName}}
  <p class="person second">{{secondFacultyName}}</p>
  <p>{{secondFacultyDesignation}}{{secondDesignationComma}}</p>
  <p>{{secondFacultyDepartmentLine}}{{secondDepartmentComma}}</p>
  <p>${TCEA_NAME}</p>
{{/secondFacultyName}}`;

function submissions(institution: string, extraFaculty = "") {
  return `<section class="faculty">
  <h2>SUBMITTED TO:</h2>
  <p class="person">{{facultyName}}</p>
  <p>{{facultyDesignation}}{{designationComma}}</p>
  <p>{{facultyDepartmentLine}}{{departmentComma}}</p>
  <p>${institution}</p>${extraFaculty}
</section>
<section class="student">
  <h2>SUBMITTED BY:</h2>
  <p class="person">{{studentName}}</p>
  <p><strong>Student ID:</strong> {{studentId}}</p>
  <p><strong>T.U. Roll No.:</strong> {{tuRollNo}}</p>
  <p><strong>T.U. Registration No.:</strong> {{tuRegistrationNo}}</p>
  <p><strong>Course:</strong> {{course}}</p>
  <p><strong>Department:</strong> {{department}}</p>
  <p><strong>Semester:</strong> {{semester}}<sup>{{suffix}}</sup></p>
</section>
<footer><strong>Date of Submission:</strong> {{submissionDate}}</footer>`;
}

export const tceaLayout = `<!doctype html>
<html lang="en" data-assignment="tcea">
<head>
<meta charset="utf-8">
<title>Assignment Cover Page — TCEA</title>
<style>
  ${pageStyle}
  body { --accent: #e00000; }
  .second { margin-top: 3mm; }
  h1 { margin: 6mm 0 2mm; }
  .affiliation { text-decoration: underline; font-size: 9pt; line-height: 1.25; }
</style>
</head>
<body>
  <header>
    <p class="assignment">{{heading}}</p>
    <h1>TECHNO COLLEGE OF ENGINEERING AGARTALA</h1>
    <p class="affiliation">${TCEA_AFFILIATION}</p>
  </header>
  ${subject(true)}
  {{logoHtml}}
  ${submissions(TCEA_NAME, secondFaculty)}
</body>
</html>`;

export const tripuraLayout = `<!doctype html>
<html lang="en" data-assignment="tripura-university">
<head>
<meta charset="utf-8">
<title>Assignment Cover Page — Tripura University</title>
<style>
  ${pageStyle}
  body { --accent: #781b34; padding: 20mm; }
  header { border-top: 4pt double var(--accent); border-bottom: 4pt double var(--accent); padding: 5mm 0; }
  h1 { font-size: 25pt; letter-spacing: 1.5pt; }
  .affiliation { font-style: italic; margin: 1mm 0 2mm; }
  .assignment { color: var(--accent); letter-spacing: 2pt; margin-bottom: 3mm; }
  .logo { width: 30mm; height: 30mm; margin-bottom: 3mm; }
  footer { border-top: 3pt double var(--accent); padding-top: 4mm; }
</style>
</head>
<body>
  <header>
    {{logoHtml}}
    <h1>TRIPURA UNIVERSITY</h1>
    <p class="affiliation">(A Central University)</p>
    <p><strong>{{departmentLine}}</strong></p>
  </header>
  <main>
    <p class="assignment">ASSIGNMENT</p>
    ${subject()}
  </main>
  ${submissions("Tripura University")}
</body>
</html>`;
