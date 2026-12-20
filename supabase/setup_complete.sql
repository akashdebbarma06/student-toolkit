-- ==============================================================================
-- STUDENT COVER PAGE MAKER: COMPLETE DATABASE & TEMPLATE SETUP
-- Run this script once in your Supabase SQL Editor (Dashboard > SQL Editor > New Query)
-- ==============================================================================

-- 1. Enable UUID Extension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. Core Identity Table (Linked to NextAuth)
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  unique_user_id CHAR(10) UNIQUE NOT NULL,  -- generated once, immutable
  email TEXT UNIQUE NOT NULL,
  auth_provider TEXT NOT NULL,              -- 'google' | 'github'
  auth_provider_id TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE (auth_provider, auth_provider_id)
);

-- 3. Editable User Profiles Table (Separate from immutable identity)
CREATE TABLE IF NOT EXISTS user_profiles (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  full_name TEXT,
  dob DATE,
  institution_name TEXT,
  course_details TEXT,
  phone TEXT,
  -- flexible bag for institution-specific fields (roll no, dept, semester, etc.)
  extra_fields JSONB DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 4. Logos Table (Custom uploaded logos and system-provided institutional crests)
CREATE TABLE IF NOT EXISTS logos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE, -- NULL = system library
  name TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  is_system BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 5. Templates Table (Defines institutional styles and dynamic field requirements)
CREATE TABLE IF NOT EXISTS templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  preview_image_url TEXT,
  -- defines which fields this template needs, in order — drives form rendering
  field_schema JSONB NOT NULL,
  html_template TEXT NOT NULL,  -- the Puppeteer-rendered template
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 6. Cover Pages Table (Generated cover page snapshots & autofill source of truth)
CREATE TABLE IF NOT EXISTS cover_pages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  template_id UUID REFERENCES templates(id),
  logo_id UUID REFERENCES logos(id),
  form_data JSONB NOT NULL,     -- exact values used for this cover page
  pdf_storage_path TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 7. High-Performance Indexes
CREATE INDEX IF NOT EXISTS idx_users_unique_user_id ON users(unique_user_id);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_user_profiles_user_id ON user_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_logos_user_id ON logos(user_id);
CREATE INDEX IF NOT EXISTS idx_logos_is_system ON logos(is_system);
CREATE INDEX IF NOT EXISTS idx_cover_pages_user_id ON cover_pages(user_id);
CREATE INDEX IF NOT EXISTS idx_cover_pages_template_id ON cover_pages(template_id);

-- 8. Row Level Security (RLS) Enablement
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE logos ENABLE ROW LEVEL SECURITY;
ALTER TABLE templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE cover_pages ENABLE ROW LEVEL SECURITY;

-- 8b. Grant schema & table permissions to Supabase roles
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL ROUTINES IN SCHEMA public TO anon, authenticated, service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON ROUTINES TO anon, authenticated, service_role;

-- 9. RLS Policies
DROP POLICY IF EXISTS "Users can view their own user row" ON users;
CREATE POLICY "Users can view their own user row" ON users FOR SELECT USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can view own profile" ON user_profiles;
CREATE POLICY "Users can view own profile" ON user_profiles FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own profile" ON user_profiles;
CREATE POLICY "Users can insert own profile" ON user_profiles FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own profile" ON user_profiles;
CREATE POLICY "Users can update own profile" ON user_profiles FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "View system logos or own logos" ON logos;
CREATE POLICY "View system logos or own logos" ON logos FOR SELECT USING (is_system = true OR auth.uid() = user_id);

DROP POLICY IF EXISTS "Insert own user logos" ON logos;
CREATE POLICY "Insert own user logos" ON logos FOR INSERT WITH CHECK (auth.uid() = user_id AND is_system = false);

DROP POLICY IF EXISTS "Delete own user logos" ON logos;
CREATE POLICY "Delete own user logos" ON logos FOR DELETE USING (auth.uid() = user_id AND is_system = false);

DROP POLICY IF EXISTS "Allow public read access to templates" ON templates;
CREATE POLICY "Allow public read access to templates" ON templates FOR SELECT USING (true);

DROP POLICY IF EXISTS "View own cover pages" ON cover_pages;
CREATE POLICY "View own cover pages" ON cover_pages FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Insert own cover pages" ON cover_pages;
CREATE POLICY "Insert own cover pages" ON cover_pages FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Update own cover pages" ON cover_pages;
CREATE POLICY "Update own cover pages" ON cover_pages FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Delete own cover pages" ON cover_pages;
CREATE POLICY "Delete own cover pages" ON cover_pages FOR DELETE USING (auth.uid() = user_id);

-- 10. Storage Buckets (logos & cover-pages)
INSERT INTO storage.buckets (id, name, public)
VALUES ('logos', 'logos', false), ('cover-pages', 'cover-pages', false)
ON CONFLICT (id) DO NOTHING;

-- Storage RLS: Logos bucket
DROP POLICY IF EXISTS "Allow authenticated read on logos" ON storage.objects;
CREATE POLICY "Allow authenticated read on logos"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'logos');

DROP POLICY IF EXISTS "Allow authenticated upload on logos" ON storage.objects;
CREATE POLICY "Allow authenticated upload on logos"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'logos');

-- Storage RLS: Cover-pages bucket
DROP POLICY IF EXISTS "Allow authenticated access to own PDFs" ON storage.objects;
CREATE POLICY "Allow authenticated access to own PDFs"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'cover-pages');

DROP POLICY IF EXISTS "Allow service/authenticated upload to cover-pages" ON storage.objects;
CREATE POLICY "Allow service/authenticated upload to cover-pages"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'cover-pages');

-- 11. Seed Institutional Templates
INSERT INTO templates (id, name, preview_image_url, field_schema, html_template)
VALUES 
(
  '11111111-1111-1111-1111-111111111111',
  'Standard Institutional A4',
  '/templates/standard-a4.png',
  '[
    {"name": "institutionName", "label": "Institution Name", "type": "text", "required": true, "placeholder": "e.g. National Institute of Technology", "section": "personal"},
    {"name": "department", "label": "Department Name", "type": "text", "required": true, "placeholder": "e.g. Department of Computer Science", "section": "course"},
    {"name": "submissionType", "label": "Submission Type", "type": "text", "required": true, "placeholder": "e.g. Lab Report", "section": "assignment"},
    {"name": "assignmentTitle", "label": "Assignment Title", "type": "text", "required": true, "placeholder": "e.g. Implementation of Raft Consensus", "section": "assignment"},
    {"name": "assignmentSubtitle", "label": "Assignment Subtitle (Optional)", "type": "text", "required": false, "placeholder": "e.g. Lab Session 04", "section": "assignment"},
    {"name": "subjectCode", "label": "Course Code", "type": "text", "required": true, "placeholder": "e.g. CS-504", "section": "course"},
    {"name": "subject", "label": "Course / Subject Name", "type": "text", "required": true, "placeholder": "e.g. Distributed Systems", "section": "course"},
    {"name": "session", "label": "Academic Session", "type": "text", "required": false, "placeholder": "e.g. 2026-2027", "section": "course"},
    {"name": "semester", "label": "Class / Semester", "type": "text", "required": true, "placeholder": "e.g. Semester V", "section": "course"},
    {"name": "fullName", "label": "Student Full Name", "type": "text", "required": true, "placeholder": "e.g. Priya Sharma", "section": "personal"},
    {"name": "rollNo", "label": "Roll Number", "type": "text", "required": false, "placeholder": "e.g. 24", "section": "personal"},
    {"name": "studentId", "label": "Student ID", "type": "text", "required": true, "placeholder": "e.g. CS24B1044", "section": "personal"},
    {"name": "registrationNo", "label": "Registration No.", "type": "text", "required": false, "placeholder": "e.g. REG-882910", "section": "personal"},
    {"name": "facultyName", "label": "Faculty / Instructor Name", "type": "text", "required": true, "placeholder": "e.g. Dr. R. Nair", "section": "faculty"},
    {"name": "facultyDesignation", "label": "Faculty Designation", "type": "text", "required": true, "placeholder": "e.g. Associate Professor", "section": "faculty"},
    {"name": "facultyDepartment", "label": "Faculty Department", "type": "text", "required": false, "placeholder": "e.g. Dept. of CSE", "section": "faculty"},
    {"name": "submissionDate", "label": "Submission Date", "type": "date", "required": true, "placeholder": "", "section": "assignment"}
  ]'::jsonb,
  '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><style>@page{size:A4;margin:0}*{box-sizing:border-box}body{font-family:"Times New Roman",Times,serif;color:#111827;margin:0;padding:20mm 18mm 18mm 18mm;min-height:297mm;display:flex;flex-direction:column}.header{text-align:center;border-bottom:2px solid #334155;padding-bottom:14px;margin-bottom:24px}.inst{font-size:18pt;font-weight:bold;text-transform:uppercase;color:#1e293b;letter-spacing:.8px}.dept{font-size:11.5pt;text-transform:uppercase;color:#475569;margin-top:5px}.sub-type{text-align:center;font-size:12pt;font-weight:bold;letter-spacing:2px;color:#475569;margin-top:24px;text-transform:uppercase}.title-box{text-align:center;margin:22px 0 36px 0}.title{font-size:20pt;font-weight:bold;line-height:1.3;color:#0f172a}.subtitle{font-size:12.5pt;font-style:italic;color:#475569;margin-top:10px}.course-box{text-align:center;font-size:11.5pt;color:#1e293b;margin-bottom:40px;line-height:1.6}.grid{display:flex;justify-content:space-between;gap:20px;margin-top:auto;padding-top:22px;border-top:1px solid #cbd5e1;font-family:Arial,sans-serif;font-size:10pt}.col{width:48%}.col-right{text-align:right}.label{font-weight:bold;color:#312e81;text-transform:uppercase;font-size:8.5pt;margin-bottom:5px;letter-spacing:.5px}.val{margin-bottom:3px;line-height:1.4}.footer{margin-top:32px;display:flex;justify-content:space-between;font-size:8.5pt;font-family:Arial,sans-serif;border-top:1px dashed #94a3b8;padding-top:14px}.sig-line{width:180px;border-top:1px solid #334155;margin-top:34px;padding-top:5px;text-align:center;font-size:8pt;font-weight:bold;color:#334155}</style></head><body><div class="header">{{logoHtml}}<div class="inst">{{institutionName}}</div>{{#department}}<div class="dept">{{department}}</div>{{/department}}</div><div class="sub-type">{{submissionType}}</div><div class="title-box"><div class="title">{{assignmentTitle}}</div>{{#assignmentSubtitle}}<div class="subtitle">{{assignmentSubtitle}}</div>{{/assignmentSubtitle}}</div><div class="course-box"><strong>Subject:</strong> {{#subjectCode}}{{subjectCode}} &mdash; {{/subjectCode}}{{subject}}<br>{{#semester}}<strong>Semester / Class:</strong> {{semester}}<br>{{/semester}}{{#session}}<strong>Academic Session:</strong> {{session}}{{/session}}</div><div class="grid"><div class="col"><div class="label">Submitted By</div><div class="val" style="font-size:11.5pt;font-weight:bold">{{fullName}}</div>{{#studentId}}<div class="val"><strong>Student ID:</strong> {{studentId}}</div>{{/studentId}}{{#rollNo}}<div class="val"><strong>Roll No:</strong> {{rollNo}}</div>{{/rollNo}}{{#enrollmentNo}}<div class="val"><strong>Enrollment No:</strong> {{enrollmentNo}}</div>{{/enrollmentNo}}{{#registrationNo}}<div class="val"><strong>Reg No:</strong> {{registrationNo}}</div>{{/registrationNo}}</div><div class="col col-right"><div class="label">Submitted To</div>{{#facultyHtml}}{{facultyHtml}}{{/facultyHtml}}<div class="val" style="margin-top:8px"><strong>Date:</strong> {{submissionDate}}</div></div></div><div class="footer"><div class="sig-line">STUDENT SIGNATURE</div><div class="sig-line">FACULTY EVALUATION</div></div></body></html>'
),
(
  '22222222-2222-2222-2222-222222222222',
  'Modern Academic Minimal',
  '/templates/academic-minimal.png',
  '[
    {"name": "assignmentTitle", "label": "Paper / Essay Title", "type": "text", "required": true, "placeholder": "e.g. Epistemic Authority in Digital Communities", "section": "assignment"},
    {"name": "assignmentSubtitle", "label": "Subtitle", "type": "text", "required": false, "placeholder": "e.g. A Term Paper in Ethics and Technology", "section": "assignment"},
    {"name": "fullName", "label": "Author Full Name", "type": "text", "required": true, "placeholder": "e.g. Ananya Sen", "section": "personal"},
    {"name": "institutionName", "label": "Institution", "type": "text", "required": true, "placeholder": "e.g. Presidency University", "section": "personal"},
    {"name": "subject", "label": "Course Name", "type": "text", "required": true, "placeholder": "e.g. PHIL-310: Ethics of Technology", "section": "course"},
    {"name": "facultyName", "label": "Instructor / Advisor", "type": "text", "required": true, "placeholder": "e.g. Prof. S. Bose", "section": "faculty"},
    {"name": "submissionDate", "label": "Submission Date", "type": "date", "required": true, "placeholder": "", "section": "assignment"}
  ]'::jsonb,
  '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><style>@page{size:letter;margin:0}*{box-sizing:border-box}body{font-family:Georgia,"Times New Roman",serif;color:#1e293b;line-height:1.75;margin:0;padding:22mm 22mm 20mm 22mm;min-height:279mm;display:flex;flex-direction:column}.top-row{display:flex;justify-content:space-between;align-items:center;font-size:9.5pt;font-family:Arial,sans-serif;color:#64748b;border-bottom:1px solid #e2e8f0;padding-bottom:10px}.content{margin:auto 0;text-align:center;padding:24px 0}.sub-tag{font-family:Arial,sans-serif;font-size:9pt;letter-spacing:2px;text-transform:uppercase;color:#4f46e5;font-weight:bold;margin-bottom:14px}.title{font-size:22pt;font-weight:bold;line-height:1.3;margin-bottom:10px;color:#0f172a}.subtitle{font-size:13pt;font-style:italic;color:#475569;margin-bottom:36px}.divider{width:56px;height:2px;background:#4f46e5;margin:0 auto 28px}.meta{font-size:11pt;color:#334155}.meta-line{margin-bottom:5px}.faculty-block{margin-top:20px;font-size:10.5pt;color:#475569}</style></head><body><div class="top-row"><span>{{institutionName}}{{#department}} &bull; {{department}}{{/department}}</span><span>{{#session}}{{session}}{{/session}}</span></div><div class="content">{{logoHtml}}<div class="sub-tag">{{submissionType}}</div><div class="title">{{assignmentTitle}}</div>{{#assignmentSubtitle}}<div class="subtitle">{{assignmentSubtitle}}</div>{{/assignmentSubtitle}}<div class="divider"></div><div class="meta"><div class="meta-line" style="font-weight:bold;color:#0f172a">{{fullName}}</div>{{#studentId}}<div class="meta-line">ID: {{studentId}}{{#rollNo}} &bull; Roll No: {{rollNo}}{{/rollNo}}</div>{{/studentId}}<div class="meta-line">{{#subjectCode}}{{subjectCode}}: {{/subjectCode}}{{subject}}</div>{{#semester}}<div class="meta-line">{{semester}}</div>{{/semester}}<div class="faculty-block"><div style="font-size:9pt;text-transform:uppercase;letter-spacing:1px;color:#64748b;margin-bottom:4px">Submitted To</div>{{facultyHtml}}</div><div class="meta-line" style="margin-top:14px">{{submissionDate}}</div></div></div></body></html>'
),
(
  '33333333-3333-3333-3333-333333333333',
  'Technical Laboratory Formal',
  '/templates/technical-lab.png',
  '[
    {"name": "institutionName", "label": "Department / Laboratory", "type": "text", "required": true, "placeholder": "e.g. Department of Chemical Physics", "section": "personal"},
    {"name": "assignmentTitle", "label": "Experiment Title", "type": "text", "required": true, "placeholder": "e.g. Spectrophotometric Determination of Kinetics", "section": "assignment"},
    {"name": "experimentNo", "label": "Experiment Number", "type": "text", "required": true, "placeholder": "e.g. EXP-08", "section": "assignment"},
    {"name": "benchNo", "label": "Bench / Station ID", "type": "text", "required": true, "placeholder": "e.g. Station #12", "section": "assignment"},
    {"name": "batchGroup", "label": "Batch / Group", "type": "text", "required": true, "placeholder": "e.g. Batch B2", "section": "course"},
    {"name": "fullName", "label": "Lead Investigator", "type": "text", "required": true, "placeholder": "e.g. Rohan Verma", "section": "personal"},
    {"name": "studentId", "label": "Student ID", "type": "text", "required": true, "placeholder": "e.g. 2024-ME-091", "section": "personal"},
    {"name": "rollNo", "label": "Roll Number", "type": "text", "required": false, "placeholder": "e.g. 19", "section": "personal"},
    {"name": "facultyName", "label": "Assigned Supervisor", "type": "text", "required": true, "placeholder": "e.g. Prof. K. Menon", "section": "faculty"},
    {"name": "submissionDate", "label": "Performance Date", "type": "date", "required": true, "placeholder": "", "section": "assignment"}
  ]'::jsonb,
  '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><style>@page{size:A4;margin:0}*{box-sizing:border-box}body{font-family:Arial,Helvetica,sans-serif;color:#1e293b;margin:0;padding:18mm;min-height:297mm;display:flex;flex-direction:column}.lab-shell{border:1.5px solid #334155;padding:20px;flex:1;display:flex;flex-direction:column;justify-content:space-between}.top-bar{display:flex;justify-content:space-between;align-items:center;font-size:9.5pt;font-family:monospace;border-bottom:1px solid #cbd5e1;padding-bottom:10px;gap:12px}.exp-badge{background:#4f46e5;color:#fff;padding:4px 10px;font-weight:bold;border-radius:4px;white-space:nowrap}.center-content{text-align:center;margin:28px 0}.report-tag{font-size:10pt;letter-spacing:2.5px;font-weight:bold;color:#64748b;text-transform:uppercase;margin-top:8px}.title{font-size:20pt;font-weight:800;margin:12px 0 8px;color:#0f172a}.subtitle{font-size:11.5pt;color:#475569}.table{width:100%;border-collapse:collapse;margin-top:20px;font-size:10pt}.table td{border:1px solid #cbd5e1;padding:9px 12px;vertical-align:top}.table .label-td{background:#f8fafc;font-weight:bold;width:32%;color:#334155}.sign-area{display:flex;justify-content:space-between;margin-top:36px;font-size:8.5pt}.sign-box{width:44%;border-top:1px solid #334155;padding-top:6px;text-align:center;font-weight:bold;color:#334155}</style></head><body><div class="lab-shell"><div class="top-bar"><div><strong>{{institutionName}}</strong>{{#department}} &mdash; {{department}}{{/department}}</div><div class="exp-badge">{{#experimentNo}}EXP: {{experimentNo}}{{/experimentNo}}{{^experimentNo}}{{submissionType}}{{/experimentNo}}</div></div><div class="center-content">{{logoHtml}}<div class="report-tag">{{submissionType}}</div><div class="title">{{assignmentTitle}}</div>{{#assignmentSubtitle}}<div class="subtitle">{{assignmentSubtitle}}</div>{{/assignmentSubtitle}}</div><table class="table"><tr><td class="label-td">Student / Investigator</td><td><strong>{{fullName}}</strong>{{#studentId}} &bull; ID: {{studentId}}{{/studentId}}{{#rollNo}} &bull; Roll: {{rollNo}}{{/rollNo}}</td></tr><tr><td class="label-td">Course &amp; Semester</td><td>{{#subjectCode}}{{subjectCode}} &mdash; {{/subjectCode}}{{subject}}{{#semester}} ({{semester}}){{/semester}}</td></tr><tr><td class="label-td">Lab Station / Batch</td><td>{{#batchGroup}}Batch: {{batchGroup}}{{/batchGroup}}{{#benchNo}} | Bench: {{benchNo}}{{/benchNo}}{{#session}} | Session: {{session}}{{/session}}</td></tr><tr><td class="label-td">Assigned Supervisor</td><td>{{facultyHtml}}</td></tr><tr><td class="label-td">Date</td><td>{{submissionDate}}</td></tr></table><div class="sign-area"><div class="sign-box">STUDENT SIGNATURE</div><div class="sign-box">FACULTY VERIFICATION &amp; GRADE</div></div></div></body></html>'
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  field_schema = EXCLUDED.field_schema,
  html_template = EXCLUDED.html_template;
