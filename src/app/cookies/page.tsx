import { Policy } from "@/components/layout/policy";

export const metadata = {
  title: "Cookies and browser storage - Student Toolkit",
  description: "What is saved on your device and how to clear it.",
};

export default function Page() {
  return (
    <Policy title="Cookies and browser storage" sections={[
      [
        "Essential cookies",
        "NextAuth uses cookies for session security, sign-in checks and returning you to the right page. The session is configured for 30 days and can renew as you use the site. Sign out to end the current session. Google or GitHub may use their own cookies when you visit them to sign in.",
      ],
      [
        "Local drafts and previews",
        "Local storage keeps draft fields, layout preferences and guest templates across visits. Session storage keeps the active cover preview, including a selected logo, in this tab. Signing out does not clear browser drafts. Downloaded files remain wherever you saved them.",
      ],
      [
        "Your controls",
        "We do not set advertising or analytics cookies. Block cookies or clear site data in your browser settings. Blocking storage may stop sign-in, draft recovery or cover preview. Delete saved account data separately through Settings.",
      ],
    ]} />
  );
}
