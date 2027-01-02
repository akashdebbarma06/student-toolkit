import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const root = process.cwd();
const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "student-toolkit-smoke-"));

let passed = 0;
function pass(label) {
  passed += 1;
  console.log(`PASS: ${label}`);
}

async function runUnitChecks() {
  // Compile pure template, type, and validation modules to temp dir
  const tscBin = path.join(root, "node_modules", "typescript", "bin", "tsc");
  const tempTsconfig = path.join(outDir, "tsconfig.smoke.json");
  fs.writeFileSync(
    tempTsconfig,
    JSON.stringify({
      compilerOptions: {
        outDir,
        rootDir: path.join(root, "src"),
        module: "commonjs",
        target: "es2022",
        esModuleInterop: true,
        skipLibCheck: true,
        moduleResolution: "node",
        baseUrl: root,
        paths: { "@/*": ["src/*"] },
      },
      files: [
        path.join(root, "src/lib/rate-limit.ts"),
        path.join(root, "src/lib/templates/custom.ts"),
        path.join(root, "src/lib/templates/merge.ts"),
        path.join(root, "src/lib/templates/tcea.ts"),
        path.join(root, "src/lib/templates/defaults.ts"),
        path.join(root, "src/lib/templates/render-html.ts"),
        path.join(root, "src/lib/templates/slugs.ts"),
        path.join(root, "src/lib/templates/system-logos.ts"),
        path.join(root, "src/lib/types/cover-page.ts"),
        path.join(root, "src/lib/validations/profile.ts"),
      ],
    })
  );
  execFileSync(process.execPath, [tscBin, "-p", tempTsconfig], {
    cwd: root,
    stdio: "inherit",
  });

  // Resolve "@/..." aliases and repo node_modules inside compiled temp JS files
  const Module = require("node:module");
  const origResolve = Module._resolveFilename;
  const repoNodeModules = path.join(root, "node_modules");
  Module._resolveFilename = function (request, parent, isMain, options) {
    if (request.startsWith("@/")) {
      const mapped = path.join(outDir, request.slice(2));
      return origResolve.call(this, mapped, parent, isMain, options);
    }
    try {
      return origResolve.call(this, request, parent, isMain, options);
    } catch {
      const extraOptions = {
        ...options,
        paths: [...(options?.paths || []), repoNodeModules],
      };
      return origResolve.call(this, request, parent, isMain, extraOptions);
    }
  };

  const { DEFAULT_TEMPLATES, getFallbackTemplateByIdOrSlug } = require(
    path.join(outDir, "lib", "templates", "defaults.js")
  );
  const { renderTemplateHtml } = require(
    path.join(outDir, "lib", "templates", "render-html.js")
  );
  const {
    initialValuesToUnifiedData,
    unifiedDataToFlatValues,
  } = require(path.join(outDir, "lib", "types", "cover-page.js"));
  const { calculateProfileCompletion } = require(
    path.join(outDir, "lib", "validations", "profile.js")
  );
  const { InMemoryRateLimiter } = require(
    path.join(outDir, "lib", "rate-limit.js")
  );

  // 0. Rate limiter unit check (10/min)
  const limiter = new InMemoryRateLimiter(10, 60_000);
  const t0 = 1_700_000_000_000;
  for (let i = 0; i < 10; i++) {
    assert.equal(limiter.check("10.0.0.1", t0 + i).allowed, true);
  }
  const blocked = limiter.check("10.0.0.1", t0 + 500);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSeconds >= 1);
  assert.equal(limiter.check("10.0.0.2", t0 + 500).allowed, true);
  pass("InMemoryRateLimiter allows 10 requests/min per IP and blocks the 11th");

  // 1. All five templates switch cleanly
  assert.equal(DEFAULT_TEMPLATES.length, 5);
  assert.equal(getFallbackTemplateByIdOrSlug("standard-institutional").id, "11111111-1111-1111-1111-111111111111");
  assert.equal(getFallbackTemplateByIdOrSlug("academic-minimal").id, "22222222-2222-2222-2222-222222222222");
  assert.equal(getFallbackTemplateByIdOrSlug("technical-laboratory").id, "33333333-3333-3333-3333-333333333333");
  assert.equal(getFallbackTemplateByIdOrSlug("tcea").name, "TCEA Engineering A4");
  assert.equal(getFallbackTemplateByIdOrSlug("tripura-university").name, "Tripura University A4");
  pass("All five fallback templates resolve by slug");

  // 2. Separate rollNo, studentId, session, semester, and faculty department
  const unified = initialValuesToUnifiedData({
    fullName: "Priya Sharma",
    institutionName: "National Institute of Technology",
    studentId: "CS24B1044",
    rollNo: "24",
    classSemester: "Semester V",
    session: "2026-2027",
    courseName: "Distributed Systems",
    courseCode: "CS-504",
    facultyName: "Dr. R. Nair",
    facultyDesignation: "Associate Professor",
    facultyDepartment: "Dept. of CSE",
    assignmentTitle: "Raft Consensus Lab",
    submissionDate: "2026-12-20",
  });
  const flat = unifiedDataToFlatValues(unified);
  assert.equal(flat.studentId, "CS24B1044");
  assert.equal(flat.rollNo, "24");
  assert.equal(flat.semester, "Semester V");
  assert.equal(flat.session, "2026-2027");
  assert.ok(flat.facultyHtml.includes("Dept. of CSE"));
  pass("Field mappings keep studentId/rollNo and semester/session distinct and include faculty department");

  // 3. Render all five templates with logo + margin padding
  for (const tpl of DEFAULT_TEMPLATES) {
    const html = renderTemplateHtml({
      htmlTemplate: tpl.html_template,
      formData: flat,
      logoUrl: "data:image/svg+xml;utf8,%3Csvg%3E%3C/svg%3E",
    });
    assert.ok(html.includes("Priya Sharma"), `${tpl.slug} missing student name`);
    assert.ok(html.includes("Dept. of CSE"), `${tpl.slug} missing faculty department`);
    assert.ok(html.includes("<img src="), `${tpl.slug} missing logo img`);
    assert.ok(html.includes("padding: 20mm"), `${tpl.slug} missing inner border padding`);
  }
  pass("All five templates render HTML with logo, faculty department, and safe margin padding");

  const { customSchema } = require(path.join(outDir, "lib", "templates", "custom.js"));
  const saved = {
    id: "9c25a1e2-331b-4df7-96a6-2b395621a09f",
    slug: "tcea", name: "Lab", logo: null, fields: unified,
    layout: { enabled: true, style: "triple", thickness: "bold", inset: 15, font: "serif" },
  };
  assert.ok(customSchema.safeParse(saved).success);
  for (const invalid of [
    { user_id: "someone-else" }, { html: "<p>Markup</p>" }, { logo: "data:image/png;base64,AA==" },
    { name: "x".repeat(61) }, { slug: "unknown" }, { layout: { ...saved.layout, inset: -1 } },
  ]) {
    assert.equal(customSchema.safeParse({ ...saved, ...invalid }).success, false);
  }
  const renderLayout = (layout) => renderTemplateHtml({
    htmlTemplate: getFallbackTemplateByIdOrSlug("standard-institutional").html_template,
    formData: flat, marginOptions: layout,
  });
  const framed = renderLayout(saved.layout);
  assert.equal(framed.match(/class="academic-margin-frame"/g)?.length, 3);
  assert.ok(framed.includes("padding: 25mm"));
  assert.ok(!renderLayout({ ...saved.layout, enabled: false }).includes('class="academic-margin-frame"'));
  pass("Custom templates restrict sync fields and preserve margin and line settings");

  const { assignmentFields, assignmentValues, validateAssignment, withAssignmentValues } = require(
    path.join(outDir, "lib", "templates", "institutional.js")
  );
  const { mergeProfileWithSchema } = require(path.join(outDir, "lib", "templates", "merge.js"));
  const { TCEA_SAMPLE } = require(path.join(outDir, "lib", "templates", "system-logos.js"));
  const tcea = getFallbackTemplateByIdOrSlug("tcea");
  const tu = getFallbackTemplateByIdOrSlug("tripura-university");
  const values = {
    courseTitle: "Professional Practice, Law and Ethics", courseCode: "HS 501",
    facultyName: "Dr. Sen", facultyDesignation: "Assistant Professor",
    facultyDepartment: "Basic Science and Humanities", studentName: "Sample Student",
    studentId: "CSE-001", tuRollNo: "012345", tuRegistrationNo: "REG-007",
    course: "Bachelor of Technology", department: "Computer Science and Engineering",
    semester: "5", submissionDate: "",
  };
  assert.deepEqual(assignmentFields.map((f) => f.name), Object.keys(values));
  const empty = initialValuesToUnifiedData(mergeProfileWithSchema(tcea.field_schema, null), true);
  assert.equal(assignmentValues(empty).course, values.course);
  assert.equal(assignmentValues(empty).semester, "5");
  assert.equal(assignmentValues(empty).submissionDate, "");
  const edited = withAssignmentValues(empty, values);
  assert.equal(validateAssignment(edited).valid, true, "An unrelated assignment title should not block preview");
  assert.deepEqual(assignmentValues(customSchema.parse({ ...saved, fields: edited }).fields), values);
  const legacy = assignmentValues(customSchema.parse({ ...saved, fields: unified }).fields);
  assert.equal(legacy.tuRollNo, "24");
  assert.equal(legacy.courseTitle, "Distributed Systems");
  assert.equal(legacy.course, "Bachelor of Technology");

  const fromProfile = mergeProfileWithSchema(tcea.field_schema, {
    full_name: values.studentName, course_details: values.course, extra_fields: {
      student_id: values.studentId, roll_no: values.tuRollNo, registration_no: values.tuRegistrationNo,
      course_title: values.courseTitle, course_code: values.courseCode, department_code: values.department,
      faculty_name: values.facultyName, faculty_designation: values.facultyDesignation,
      faculty_department: values.facultyDepartment, semester: values.semester,
    },
  });
  assert.deepEqual(assignmentValues(initialValuesToUnifiedData(fromProfile, true)), values);
  pass("All 13 assignment fields round-trip through new templates, profile autofill and legacy draft mappings");

  const assignmentHtml = (template, formData) => renderTemplateHtml({
    htmlTemplate: template.html_template, formData, logoUrl: TCEA_SAMPLE.signed_url, marginOptions: saved.layout,
  });
  const { branches, courses, faculty, levels } = require(path.join(outDir, "lib", "templates", "tcea-data.js"));
  const { initialTceaData, normalizeTcea, semesters, subjectsFor, teachersFor, tceaValues, validateTcea } =
    require(path.join(outDir, "lib", "templates", "tcea.js"));

  assert.equal(Object.keys(faculty).length, 6);
  assert.equal(Object.values(faculty).flat().length, 76);
  assert.equal(courses.flatMap((group) => group.subjects).length, 384);
  assert.deepEqual(semesters("B.Tech"), ["1", "2", "3", "4", "5", "6", "7", "8"]);
  assert.deepEqual(semesters("Diploma"), ["1", "2", "3", "4", "5", "6"]);
  for (const level of levels) {
    for (const branch of branches) {
      for (const semester of semesters(level)) {
        const list = subjectsFor(level, branch, semester);
        const gap = level === "Diploma" && ["CSE", "ECE"].includes(branch) && Number(semester) > 2;
        assert.equal(list.length === 0, gap, [level, branch, semester].join(" "));
        if (["1", "2"].includes(semester)) assert.deepEqual(list, subjectsFor(level, "Civil", semester));
      }
    }
  }
  assert.deepEqual(subjectsFor("Diploma", "Mechanical", "7"), []);
  pass("TCEA workbook counts, semester limits, common groups and manual-only Diploma gaps");

  const cse = subjectsFor("B.Tech", "CSE", "5");
  assert.equal(cse.find((s) => s.title === "Computer Networks")?.code, "PC CS 502");
  assert.deepEqual(cse.filter((s) => s.verify), [
    { title: "Database Management Systems", code: "PCC-CS501", verify: true },
  ]);
  const dept = "Computer Science & Engineering";
  assert.equal(teachersFor(dept).find((t) => t.name === "Dr. Tutan Nama")?.designation, "Associate Professor & HOD");
  assert.ok(!teachersFor("Civil Engineering").some((t) => t.name === "Dr. Tutan Nama"));
  pass("TCEA subject codes, flagged DBMS reference and teacher lookup stay scoped to the selection");

  const combo = initialTceaData({
    studentName: "Guest", studentId: "001", department: "CSE", semester: "5th",
    courseTitle: "Computer Networks", session: "2026-2027", tceaType: "Assignment-II",
    facultyDepartment: dept, facultyName: "Dr. Tutan Nama",
    secondFacultyDepartment: "Basic Science and Humanities", secondFacultyName: "Dr. Arnab Paul",
  });
  assert.equal(validateTcea(initialTceaData({})).valid, false);
  assert.equal(validateTcea(combo).valid, true);
  const roundTrip = normalizeTcea(customSchema.parse({ ...saved, fields: combo }).fields);
  const comboValues = tceaValues(roundTrip);
  assert.equal(comboValues.courseCode, "PC CS 502");
  assert.equal(comboValues.facultyDesignation, "Associate Professor & HOD");
  assert.equal(comboValues.session, "2026-27");
  const comboHtml = assignmentHtml(tcea, comboValues);
  for (const line of ["ASSIGNMENT-II", "Session:</strong> 2026-27", "Dr. Tutan Nama",
    "Dr. Arnab Paul", "Associate Professor &amp; HOD"]) assert.ok(comboHtml.includes(line), line);
  assert.doesNotMatch(comboHtml, /\{\{/);
  assert.doesNotMatch(assignmentHtml(tu, comboValues), /ASSIGNMENT-II|Session:|Dr. Arnab Paul/);
  pass("TCEA saved selections restore both teachers, session and heading without changing Tripura University");

  const manual = normalizeTcea({
    ...combo, courseDetails: { course: "Diploma", courseName: "Computer Networks", courseCode: "PC CS 502" },
    additionalDetails: { customSubject: "yes", customFaculty: "yes" },
  });
  assert.equal(validateTcea(manual).valid, true);
  assert.equal(tceaValues(manual).courseCode, "PC CS 502");
  manual.courseDetails.courseCode = "";
  manual.facultyDetails[1].designation = "";
  const missing = validateTcea(manual).errors;
  assert.ok(missing.courseCode && missing.secondFacultyDesignation);
  pass("TCEA Other values survive draft loading and incomplete selections block preview");

  const html = assignmentHtml(tcea, values);
  const lines = [
    "ASSIGNMENT", "TECHNO COLLEGE OF ENGINEERING AGARTALA",
    "An engineering college, Approved by AICTE, MHRD, GOVT. of INDIA, Affiliated to TRIPURA UNIVERSITY (A Central University)",
    "Course Title:", values.courseTitle, "Course Code:", values.courseCode, '<img src="data:image/svg+xml',
    "SUBMITTED TO:", values.facultyName, values.facultyDesignation, "Department of " + values.facultyDepartment,
    "Techno College of Engineering Agartala", "SUBMITTED BY:", values.studentName,
    "Student ID:", values.studentId, "T.U. Roll No.:", values.tuRollNo, "T.U. Registration No.:",
    values.tuRegistrationNo, "Course:", values.course, "Department:", values.department, "Semester:",
    "5<sup>th</sup>", "Date of Submission:", "__/__/2026",
  ];
  let offset = html.indexOf("<body>");
  for (const line of lines) {
    const index = html.indexOf(line, offset);
    assert.ok(index >= offset, "Missing or misplaced TCEA content: " + line);
    offset = index + line.length;
  }
  assert.doesNotMatch(html, /academic-margin-frame|SIGNATURE|EVALUATION/);
  assert.match(html, /size: A4/);
  assert.match(html, /Times New Roman/);
  assert.match(assignmentHtml(tcea, { ...values, facultyName: "<b>test</b>" }), /&lt;b&gt;test/);
  pass("Borderless TCEA A4 renders every reference line and centred emblem in order, including superscript");

  const university = assignmentHtml(tu, {
    ...values, semester: "11th", submissionDate: "2026-12-08", facultyDepartment: "Department of Science",
  });
  assert.ok(university.includes("<h1>TRIPURA UNIVERSITY</h1>"));
  assert.ok(university.includes("Department of " + values.department));
  for (const field of ["SUBMITTED TO:", "SUBMITTED BY:", values.tuRollNo, values.tuRegistrationNo,
    values.courseTitle, values.courseCode, "11<sup>th</sup>", "08/12/2026"]) assert.ok(university.includes(field));
  assert.doesNotMatch(university, /TECHNO COLLEGE|Department of Department|academic-margin-frame/);
  assert.match(university, /double var\(--accent\)/);
  pass("Tripura University has a separate ruled layout, both T.U. identifiers and a formatted date");

  // 4. Profile completion score consistency
  assert.equal(calculateProfileCompletion({}), 0);
  assert.equal(
    calculateProfileCompletion({
      fullName: "Priya Sharma",
      institutionName: "NIT",
      courseDetails: "CSE",
      academicYear: "2026-2027",
      studentId: "CS24B1044",
      enrollmentNo: "ENR-1",
    }),
    100
  );
  pass("Profile completion helper computes 0% to 100% consistently");
}

async function checkToolRoutes(port, homeHtml) {
  // Use the rendered grid as the catalogue so new routes get smoke coverage automatically.
  const grid = homeHtml.match(/<section id="tools"[\s\S]*?<\/section>/)?.[0] || "";
  const entries = Array.from(grid.matchAll(/<a\b[^>]*href="(\/[a-z0-9-]+)"[^>]*>([\s\S]*?)<\/a>/g),
    ([, href, card]) => ({
      href,
      name: card.match(/<h3\b[^>]*>([^<]+)<\/h3>/)?.[1] || "",
      description: card.match(/<p\b[^>]*>([^<]+)<\/p>/)?.[1] || "",
    }));
  const paths = new Set(entries.map(({ href }) => href));
  assert.equal(paths.size, entries.length, "Every tool needs its own route");
  for (const required of [
    "/create", "/image-compressor", "/image-converter", "/image-to-pdf",
    "/pdf-merge", "/pdf-split", "/pdf-compress", "/collage-maker", "/qr-code-generator",
  ]) {
    assert.ok(paths.has(required), `Missing tool registration for ${required}`);
  }

  for (const { href, name, description } of entries) {
    assert.ok(name.trim(), `Home grid omits the name for ${href}`);
    const response = await fetch(`http://localhost:${port}${href}`, { redirect: "manual" });
    assert.equal(response.status, 200, `Guest request to ${href} failed or redirected`);
    const html = await response.text();
    const head = html.match(/<head>[\s\S]*?<\/head>/)?.[0] || "";
    const nav = html.match(/<nav[^>]*aria-label="Workspace navigation"[\s\S]*?<\/nav>/)?.[0] || "";
    const main = html.match(/<main[\s\S]*?<\/main>/)?.[0] || "";
    assert.ok(nav.includes(`href="${href}"`), `Sidebar omits ${href}`);
    assert.match(main, /<h1\b[^>]*>[^<]+<\/h1>/, `Missing heading on ${href}`);
    if (href !== "/create") {
      assert.ok(main.includes(name), `Wrong tool at ${href}`);
      assert.match(main, /<input[^>]+type="file"/, `Missing file picker on ${href}`);
    }
    const title = name + " - Student Toolkit";
    assert.ok(description.trim(), `Missing description for ${href}`);
    assert.ok(head.includes(`<title>${title}</title>`), `Wrong title on ${href}`);
    for (const [key, value] of [
      ['name="description"', description],
      ['property="og:title"', title],
      ['property="og:description"', description],
    ]) {
      const tags = head.match(/<meta\b[^>]*>/g) || [];
      assert.ok(tags.some((tag) => tag.includes(key) && tag.includes(`content="${value}"`)),
        `Missing or incorrect ${key} on ${href}`);
    }
    pass(`Guest ${href} renders with navigation, title, description and Open Graph metadata`);
  }
}

async function runHttpChecks() {
  const nextDir = path.join(root, ".next");
  if (!fs.existsSync(nextDir)) {
    console.log("SKIP: .next build directory not present; skipping HTTP/PDF route checks");
    return;
  }

  const port = 3097;
  const nextBin = path.join(root, "node_modules", "next", "dist", "bin", "next");
  const server = spawn(process.execPath, [nextBin, "start", "-p", String(port)], {
    cwd: root,
    stdio: "pipe",
  });

  try {
    let ready = false;
    for (let i = 0; i < 40; i++) {
      await new Promise((r) => setTimeout(r, 300));
      try {
        const res = await fetch(`http://localhost:${port}/`);
        if (res.status === 200) {
          ready = true;
          break;
        }
      } catch {
        // Waiting for server startup
      }
    }
    assert.ok(ready, "Built Next.js server did not become ready on port 3097");

    // Public pages & guest routes
    const home = await fetch(`http://localhost:${port}/`);
    assert.equal(home.status, 200);
    assert.equal(home.headers.get("x-frame-options"), "SAMEORIGIN");
    assert.equal(home.headers.get("x-content-type-options"), "nosniff");
    assert.equal(home.headers.get("referrer-policy"), "strict-origin-when-cross-origin");
    assert.equal(home.headers.get("permissions-policy"), "camera=(), microphone=(), geolocation=()");
    const csp = home.headers.get("content-security-policy-report-only");
    assert.match(csp, /frame-ancestors 'self'/);
    assert.match(csp, /connect-src [^;]*https:\/\/\*\.supabase\.co/);
    const homeHtml = await home.text();
    assert.ok(homeHtml.includes("Free tools for students"));
    pass("GET / returns 200 with clean hero");
    await checkToolRoutes(port, homeHtml);

    for (const route of ["/refund-cancellation", "/about", "/contact", "/privacy", "/terms", "/cookies", "/support", "/templates", "/preview"]) {
      const res = await fetch(`http://localhost:${port}${route}`);
      assert.equal(res.status, 200, `Expected 200 for ${route}`);
    }
    pass("Guest & dedicated info routes (/templates, /preview, /about, /contact, /privacy, /terms, /cookies, /support) return 200");

    // Template switching in guest mode
    for (const [slug, expectedName] of [
      ["tcea", "TCEA Engineering A4"],
      ["tripura-university", "Tripura University A4"],
      ["standard-institutional", "Standard Institutional A4"],
      ["academic-minimal", "Modern Academic Minimal"],
      ["technical-laboratory", "Technical Laboratory Formal"],
    ]) {
      const res = await fetch(`http://localhost:${port}/create?template=${slug}`);
      assert.equal(res.status, 200, `Guest /create?template=${slug} failed`);
      const body = await res.text();
      assert.ok(body.includes(expectedName), `Template ${slug} did not render ${expectedName}`);
    }
    pass("Guest /create switches between all five templates cleanly");

    // Protected routes redirect unauthenticated users
    for (const route of ["/dashboard", "/profile", "/settings"]) {
      const res = await fetch(`http://localhost:${port}${route}`, { redirect: "manual" });
      assert.equal(res.status, 307, `Expected 307 redirect for ${route}`);
    }
    pass("Protected routes (/dashboard, /profile, /settings) redirect unauthenticated requests");

    // Guest stateless PDF render with built-in data:image/svg+xml;utf8 logo
    const sampleSvgLogo =
      "data:image/svg+xml;utf8," +
      encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"/></svg>');
    const pdfRes = await fetch(`http://localhost:${port}/api/pdf/render`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-forwarded-for": "198.51.100.10",
      },
      body: JSON.stringify({
        templateId: "academic-minimal",
        logoUrl: sampleSvgLogo,
        formData: {
          fullName: "Priya Sharma",
          institutionName: "National Institute of Technology",
          subject: "Ethics of Technology",
          facultyName: "Prof. S. Bose",
          assignmentTitle: "Smoke Test Essay",
          submissionType: "Essay",
          submissionDate: "2026-12-20",
        },
      }),
    });
    assert.equal(pdfRes.status, 200, "POST /api/pdf/render failed");
    const pdfBytes = Buffer.from(await pdfRes.arrayBuffer());
    assert.ok(pdfBytes.subarray(0, 5).toString() === "%PDF-", "Response is not a valid PDF");
    pass(`Guest POST /api/pdf/render returned valid PDF (${pdfBytes.length} bytes)`);

    // Reject external http/https logo URLs
    const extLogoRes = await fetch(`http://localhost:${port}/api/pdf/render`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-forwarded-for": "198.51.100.11",
      },
      body: JSON.stringify({
        templateId: "academic-minimal",
        logoUrl: "https://evil.example.com/logo.png",
        formData: { assignmentTitle: "Test" },
      }),
    });
    assert.equal(extLogoRes.status, 400, "Expected 400 for external https logoUrl");

    const metaLogoRes = await fetch(`http://localhost:${port}/api/pdf/render`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-forwarded-for": "198.51.100.11",
      },
      body: JSON.stringify({
        templateId: "academic-minimal",
        logoUrl: "http://169.254.169.254/latest/meta-data",
        formData: { assignmentTitle: "Test" },
      }),
    });
    assert.equal(metaLogoRes.status, 400, "Expected 400 for internal http logoUrl");
    pass("POST /api/pdf/render rejects external/non-Supabase http/https logo URLs");

    // Reject oversized data:image logo (>500KB) and oversized field length (>500 chars)
    const bigBase64Logo =
      "data:image/png;base64," + Buffer.alloc(510 * 1024, 65).toString("base64");
    const bigLogoRes = await fetch(`http://localhost:${port}/api/pdf/render`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-forwarded-for": "198.51.100.12",
      },
      body: JSON.stringify({
        templateId: "academic-minimal",
        logoUrl: bigBase64Logo,
        formData: { assignmentTitle: "Test" },
      }),
    });
    assert.equal(bigLogoRes.status, 413, "Expected 413 for >500KB data:image logo");

    const longFieldRes = await fetch(`http://localhost:${port}/api/pdf/render`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-forwarded-for": "198.51.100.12",
      },
      body: JSON.stringify({
        templateId: "academic-minimal",
        formData: { assignmentTitle: "A".repeat(600) },
      }),
    });
    assert.equal(longFieldRes.status, 400, "Expected 400 for >500 char field");

    const hugeBodyRes = await fetch(`http://localhost:${port}/api/pdf/render`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-forwarded-for": "198.51.100.12",
      },
      body: JSON.stringify({
        templateId: "academic-minimal",
        formData: { assignmentTitle: "Test" },
        extra: "X".repeat(850 * 1024),
      }),
    });
    assert.equal(hugeBodyRes.status, 413, "Expected 413 for >800KB request body");
    pass("POST /api/pdf/render rejects >500KB logo, >500-char fields, and >800KB body");

    // Rate limit enforcement: 11th request from same IP returns friendly 429
    for (let i = 0; i < 10; i++) {
      const r = await fetch(`http://localhost:${port}/api/pdf/render`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-forwarded-for": "198.51.100.77",
        },
        body: JSON.stringify({
          templateId: "academic-minimal",
          logoUrl: "https://blocked.example.com/a.png",
          formData: { assignmentTitle: "Test" },
        }),
      });
      assert.notEqual(r.status, 429, `Request ${i + 1} should not be rate-limited`);
    }
    const limitedRes = await fetch(`http://localhost:${port}/api/pdf/render`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-forwarded-for": "198.51.100.77",
      },
      body: JSON.stringify({
        templateId: "academic-minimal",
        formData: { assignmentTitle: "Test" },
      }),
    });
    assert.equal(limitedRes.status, 429, "Expected 429 on 11th request within 1 minute");
    const limitedJson = await limitedRes.json();
    assert.ok(limitedJson.error.includes("Too many PDF requests"));
    assert.ok(Number(limitedRes.headers.get("retry-after")) >= 1);
    pass("POST /api/pdf/render enforces 10 req/min/IP rate limit with friendly 429");
  } finally {
    server.kill("SIGKILL");
  }
}

(async () => {
  try {
    await runUnitChecks();
    await runHttpChecks();
    console.log(`\nALL SMOKE TESTS PASSED (${passed} checks)`);
  } catch (err) {
    console.error("SMOKE TEST FAILED:", err);
    process.exitCode = 1;
  } finally {
    fs.rmSync(outDir, { recursive: true, force: true });
  }
})();
