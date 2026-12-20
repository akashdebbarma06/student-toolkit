import React from "react";
import Link from "next/link";
import { PublicShell } from "@/components/layout/public-shell";

export const metadata = {
  title: "Terms & User Agreement — Student Toolkit",
  description: "Simple terms and user agreement for Student Toolkit.",
};

export default function TermsPage() {
  return (
    <PublicShell>
      <div className="space-y-6">
        <div className="space-y-2 border-b border-slate-200 pb-5">
          <h1 className="text-3xl font-bold text-slate-900">Terms &amp; User Agreement</h1>
          <p className="text-sm text-slate-500">Last updated: December 20, 2026</p>
        </div>

        <div className="space-y-6 text-sm sm:text-base text-slate-700 leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">1. What Student Toolkit Is For</h2>
            <p>
              Student Toolkit provides free formatting tools, such as academic cover page templates and PDF exports, to help students prepare their own coursework.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">2. Your Content &amp; Accuracy</h2>
            <p>
              You are responsible for the accuracy of the details you enter (name, student ID, institution, course, and instructor names) and for checking that your school accepts the exported layout before submitting.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">3. Uploaded Logos</h2>
            <p>
              Only upload logos or images that you have permission to use. Do not upload harmful, illegal, or copyrighted material you do not have rights to use.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">4. Service Provided As-Is</h2>
            <p>
              Student Toolkit is provided free of charge on an &ldquo;as-is&rdquo; basis without uptime or formatting guarantees. Always review your PDF preview before turning in an assignment.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">5. Contact</h2>
            <p>
              Questions about these terms? Email{" "}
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
