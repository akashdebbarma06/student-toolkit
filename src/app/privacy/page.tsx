import { Policy } from "@/components/layout/policy";

export const metadata = {
  title: "Privacy policy - Student Toolkit",
  description: "How Student Toolkit handles personal information, saved work and privacy requests.",
};

export default function Page() {
  return (
    <Policy title="Privacy policy" sections={[
      [
        "Using the tools",
        "You can work as a guest. Cover fields such as your name, student ID, institution, course, instructor and submission date go into your browser draft. Use a private device. Anyone with access to the same browser profile could read saved drafts. Image, PDF, collage and QR processing runs in your browser. The tools do not send selected files, QR text or new logos to us. Downloaded results stay on your device until you delete them.",
      ],
      [
        "PDF export",
        "The browser makes your PDF first. If it fails, Direct Print works locally. An optional server export sends cover text, layout and any built-in crest to our host to make a PDF. It does not save the PDF to your account. That option is unavailable for a custom image.",
      ],
      [
        "Sign-in and saved information",
        "Google or GitHub provides an identifier, email, and available name and avatar to sign you in. Supabase stores account identifiers and any profile details you choose to save, such as contact information, date of birth and academic identifiers. Saving a template syncs its name, text fields and layout to your account. These records let you reuse your work. Only enter information you have permission to use.",
      ],
      [
        "Service providers and retention",
        "Vercel handles site requests, including network addresses and browser information for delivery, security and troubleshooting. We use an in-memory rate limit for PDF requests. Server export processes the cover for the request. Guest drafts and saved layouts remain until cleared or removed. The tab holds the active preview until replaced or the tab closes. Account data, including older stored PDFs and logos, remains until deleted, subject to legal retention duties. Log and backup expiry periods are [AKASH FILLS].",
      ],
      [
        "Your choices and rights",
        "In Settings you can request an account export or delete your account. Use My templates to remove a saved layout. Clear site data separately to remove browser copies. You can ask us for a summary of data use and sharing, corrections, completion, erasure, withdrawal of consent or nomination of someone to act if you die or become incapacitated. Withdrawing consent can stop the associated service. It does not undo earlier processing.",
      ],
      [
        "Children and grievances",
        "If you are under 18, use the local tools with a parent or guardian. Avoid sending personal data through sign-in, sync or server export without verifiable parental consent where required. For a rights request or complaint, use the grievance contact below. We may need to verify your identity. After using our grievance process, you can approach the Data Protection Board of India where applicable under the Digital Personal Data Protection Act, 2023.",
      ],
    ]} />
  );
}
