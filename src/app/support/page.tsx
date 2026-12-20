import React from "react";
import Link from "next/link";
import { PublicShell } from "@/components/layout/public-shell";

export const metadata = {
  title: "Formatting Help — Student Toolkit",
  description: "Quick answers about templates, guest mode, logos, and PDF exports.",
};

export default function SupportPage() {
  return (
    <PublicShell>
      <div className="space-y-8">
        <div className="space-y-2 border-b border-slate-200 pb-5">
          <h1 className="text-3xl font-bold text-slate-900">Formatting Help &amp; FAQ</h1>
          <p className="text-sm text-slate-600">
            Quick answers on creating, previewing, and exporting cover pages.
          </p>
        </div>

        <div className="space-y-4 text-sm sm:text-base">
          <div className="academic-card p-5 space-y-1.5">
            <h2 className="font-bold text-slate-900">Do I have to sign in to make a PDF?</h2>
            <p className="text-sm text-slate-600">
              No. You can open{" "}
              <Link href="/create" className="text-indigo-600 font-semibold hover:underline">
                Create Cover Page
              </Link>
              , fill in your details, preview the sheet, and download your PDF as a guest. Sign in only if you want to save your profile or keep a history of past PDFs.
            </p>
          </div>

          <div className="academic-card p-5 space-y-1.5">
            <h2 className="font-bold text-slate-900">How do custom logos work?</h2>
            <p className="text-sm text-slate-600">
              Click <strong>Add Custom Logo</strong> to pick an SVG, PNG, JPG, or WEBP image (up to 3MB). In guest mode, the image stays inside your browser session and is not uploaded to cloud storage. Signed-in users can store custom logos in their private account when cloud storage is enabled.
            </p>
          </div>

          <div className="academic-card p-5 space-y-1.5">
            <h2 className="font-bold text-slate-900">Which paper sizes are supported?</h2>
            <p className="text-sm text-slate-600">
              <strong>Standard Institutional A4</strong> and <strong>Technical Laboratory Formal</strong> export as ISO A4 (210 × 297 mm). <strong>Modern Academic Minimal</strong> exports as US Letter (8.5 × 11 in).
            </p>
          </div>

          <div className="academic-card p-5 space-y-1.5">
            <h2 className="font-bold text-slate-900">Need more help?</h2>
            <p className="text-sm text-slate-600">
              Visit our{" "}
              <Link href="/contact" className="text-indigo-600 font-semibold hover:underline">
                Contact page
              </Link>{" "}
              or email{" "}
              <a
                href="mailto:akashdebbarma.developer@gmail.com"
                className="text-indigo-600 font-semibold hover:underline"
              >
                akashdebbarma.developer@gmail.com
              </a>
              .
            </p>
          </div>
        </div>
      </div>
    </PublicShell>
  );
}
