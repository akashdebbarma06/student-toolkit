import React from "react";
import Link from "next/link";
import { PublicShell } from "@/components/layout/public-shell";

export const metadata = {
  title: "About — Student Toolkit",
  description: "About Student Toolkit and its free tools for students.",
};

export default function AboutPage() {
  return (
    <PublicShell>
      <div className="space-y-6">
        <div className="space-y-2 border-b border-slate-200 pb-5">
          <h1 className="text-3xl font-bold text-slate-900">About Student Toolkit</h1>
          <p className="text-sm text-slate-500">Last updated: December 20, 2026</p>
        </div>

        <div className="space-y-4 text-sm sm:text-base text-slate-700 leading-relaxed">
          <p>
            <strong>Student Toolkit</strong> is a free collection of simple web tools for students, starting with an academic cover page maker and PDF exporter.
          </p>
          <p>
            You can create, preview, and download cover pages as a guest without creating an account. If you sign in with Google or GitHub, you can optionally save your student profile to pre-fill future cover pages and keep a copy of your generated PDFs.
          </p>
          <p>
            This project is open source under the MIT License and uses free-tier infrastructure so students can format coursework without paywalls or ads.
          </p>
          <p>
            Have feedback or questions? Visit our{" "}
            <Link href="/contact" className="text-indigo-600 font-semibold hover:underline">
              Contact page
            </Link>{" "}
            or start creating right away on the{" "}
            <Link href="/create" className="text-indigo-600 font-semibold hover:underline">
              Cover Page Maker
            </Link>
            .
          </p>
        </div>
      </div>
    </PublicShell>
  );
}
