import React from "react";
import Link from "next/link";
import { PublicShell } from "@/components/layout/public-shell";

export const metadata = {
  title: "Contact — Student Toolkit",
  description: "How to contact the maintainer of Student Toolkit.",
};

export default function ContactPage() {
  return (
    <PublicShell>
      <div className="space-y-6">
        <div className="space-y-2 border-b border-slate-200 pb-5">
          <h1 className="text-3xl font-bold text-slate-900">Contact</h1>
          <p className="text-sm text-slate-500">Last updated: December 20, 2026</p>
        </div>

        <div className="space-y-5 text-sm sm:text-base text-slate-700 leading-relaxed">
          <p>
            If you run into a bug, have a template suggestion, or need help with your account data, please get in touch.
          </p>

          <div className="academic-card p-6 space-y-3">
            <h2 className="text-base font-bold text-slate-900">Email</h2>
            <a
              href="mailto:akashdebbarma.developer@gmail.com"
              className="text-sm text-indigo-600 font-semibold hover:underline font-mono bg-slate-50 px-3 py-2 rounded-lg border border-slate-200 inline-block break-all"
            >
              akashdebbarma.developer@gmail.com
            </a>
          </div>

          <div className="academic-card p-6 space-y-2">
            <h2 className="text-base font-bold text-slate-900">Source Code &amp; Issues</h2>
            <p className="text-sm text-slate-600">
              You can also open an issue on GitHub:{" "}
              <a
                href="https://github.com/akashdebbarma06/student-toolkit/issues"
                target="_blank"
                rel="noopener noreferrer"
                className="text-indigo-600 font-semibold hover:underline"
              >
                github.com/akashdebbarma06/student-toolkit
              </a>
            </p>
          </div>

          <p className="text-sm text-slate-600">
            For help with formatting or cover page export, see{" "}
            <Link href="/support" className="text-indigo-600 font-semibold hover:underline">
              Formatting Help
            </Link>
            .
          </p>
        </div>
      </div>
    </PublicShell>
  );
}
