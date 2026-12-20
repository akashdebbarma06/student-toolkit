import React from "react";
import Link from "next/link";
import { PublicShell } from "@/components/layout/public-shell";

export const metadata = {
  title: "Cookies Policy — Student Toolkit",
  description: "How Student Toolkit uses essential cookies and browser storage.",
};

export default function CookiesPage() {
  return (
    <PublicShell>
      <div className="space-y-6">
        <div className="space-y-2 border-b border-slate-200 pb-5">
          <h1 className="text-3xl font-bold text-slate-900">Cookies Policy</h1>
          <p className="text-sm text-slate-500">Last updated: December 20, 2026</p>
        </div>

        <div className="space-y-6 text-sm sm:text-base text-slate-700 leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">1. Essential Sign-In Cookies</h2>
            <p>
              When you sign in with Google or GitHub, NextAuth sets an encrypted session cookie so the app knows you are signed in on protected pages like Dashboard, Profile, and Settings. Guest users do not need sign-in cookies.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">2. Browser Draft Storage</h2>
            <p>
              The Cover Page Maker uses your browser&apos;s <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">localStorage</code> and <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">sessionStorage</code> to save your current form draft while you edit and preview it. You can clear it anytime with the &ldquo;Clear draft&rdquo; button or your browser settings.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">3. No Ad or Tracking Cookies</h2>
            <p>
              Student Toolkit does not use advertising cookies, analytics trackers, or cross-site tracking scripts.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">4. Contact</h2>
            <p>
              Questions? Email{" "}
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
