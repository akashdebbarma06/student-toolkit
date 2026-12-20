import React from "react";
import Link from "next/link";
import { PublicShell } from "@/components/layout/public-shell";

export const metadata = {
  title: "Privacy Policy — Student Toolkit",
  description: "What data Student Toolkit collects and how you can export or delete it.",
};

export default function PrivacyPolicyPage() {
  return (
    <PublicShell>
      <div className="space-y-6">
        <div className="space-y-2 border-b border-slate-200 pb-5">
          <h1 className="text-3xl font-bold text-slate-900">Privacy Policy</h1>
          <p className="text-sm text-slate-500">Last updated: December 20, 2026</p>
        </div>

        <div className="space-y-6 text-sm sm:text-base text-slate-700 leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">1. Guest Mode (No Account)</h2>
            <p>
              If you use Student Toolkit as a guest, we do not create an account for you or save your profile, custom logos, or generated PDFs in our database or cloud storage. Draft text stays in your browser&apos;s own storage so you do not lose edits on refresh.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">2. What We Store When You Sign In</h2>
            <p>If you choose to sign in with Google or GitHub, we store only:</p>
            <ul className="list-disc pl-5 space-y-1 text-slate-700">
              <li>
                <strong>Account info:</strong> Your email address, OAuth provider (`google` or `github`), provider ID, and a generated account ID.
              </li>
              <li>
                <strong>Profile info (optional):</strong> Name, institution, course/program, academic session, and any student IDs or department fields you save.
              </li>
              <li>
                <strong>Saved work:</strong> Cover page form snapshots, generated PDFs, and custom logos you upload while signed in.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">3. How We Use Your Data</h2>
            <p>
              We use your data only to render your cover pages, pre-fill forms, and let you re-download your saved PDFs. We do not sell your data or run advertising trackers.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">4. Export &amp; Account Deletion</h2>
            <p>
              When signed in, you can download a JSON copy of your stored data or permanently delete your account and all uploaded files at any time from{" "}
              <Link href="/settings" className="text-indigo-600 font-semibold hover:underline">
                Account Settings
              </Link>
              .
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">5. Contact</h2>
            <p>
              Questions about privacy? Email{" "}
              <a
                href="mailto:akashdebbarma.developer@gmail.com"
                className="text-indigo-600 font-semibold hover:underline"
              >
                akashdebbarma.developer@gmail.com
              </a>{" "}
              or visit{" "}
              <Link href="/contact" className="text-indigo-600 font-semibold hover:underline">
                Contact
              </Link>
              .
            </p>
          </section>
        </div>
      </div>
    </PublicShell>
  );
}
