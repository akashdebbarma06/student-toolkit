import React from "react";
import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { AppLogo } from "@/components/brand/app-logo";
import { UserAvatar } from "@/components/layout/user-avatar";
import { DEFAULT_TEMPLATES } from "@/lib/templates/defaults";
import { ArrowRight, FileText, BookOpen, Calculator } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Student Toolkit — Free Tools for Students",
  description:
    "Free tools for students. Create, preview, and download clean academic cover pages without signing in.",
};

export default async function HomePage() {
  const session = await getServerSession(authOptions);
  const user = session?.user;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 min-w-0">
            <AppLogo size="sm" />
            <span className="font-bold text-slate-900 tracking-tight text-base truncate">
              Student Toolkit
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a href="#tools" className="hover:text-slate-900 transition-colors">
              Tools
            </a>
            <a href="#templates" className="hover:text-slate-900 transition-colors">
              Templates
            </a>
            <Link href="/about" className="hover:text-slate-900 transition-colors">
              About
            </Link>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            {user ? (
              <>
                <Link
                  href="/profile"
                  className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 hover:text-slate-900"
                >
                  <UserAvatar name={user.name || user.email} image={user.image} size="sm" />
                  <span className="hidden sm:inline max-w-[140px] truncate">
                    {user.name || "Account"}
                  </span>
                </Link>
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition-colors"
                >
                  <span>Dashboard</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/auth/signin"
                  className="text-sm font-medium text-slate-600 hover:text-slate-900 px-2 py-1"
                >
                  Sign In
                </Link>
                <Link
                  href="/create"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition-colors"
                >
                  <span>Create Cover Page</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <main className="flex-1">
        <section className="py-16 sm:py-24 bg-white border-b border-slate-200">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-6">
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-950">
              Free tools for students
            </h1>
            <p className="max-w-xl mx-auto text-base sm:text-lg text-slate-600 leading-relaxed">
              Create clean, print-ready assignment cover pages in seconds. Use it as a guest right away, or sign in to save your profile for next time.
            </p>
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                href="/create"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition-colors"
              >
                <span>Create a Cover Page</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="#templates"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-white border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors"
              >
                <span>Browse Templates</span>
              </a>
            </div>
          </div>
        </section>

        {/* Tools */}
        <section id="tools" className="py-16 bg-slate-50 border-b border-slate-200">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
            <div className="max-w-xl space-y-1">
              <h2 className="text-2xl font-bold text-slate-900">Tools</h2>
              <p className="text-sm text-slate-600">
                Simple utilities built for everyday coursework.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Active Tool: Cover Page Maker */}
              <div className="academic-card p-6 flex flex-col justify-between gap-5">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                      <FileText className="w-5 h-5" />
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Available
                    </span>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-slate-900">Cover Page Maker</h3>
                    <p className="text-sm text-slate-600 mt-1">
                      Fill your assignment, course, and faculty details with live preview and instant PDF download.
                    </p>
                  </div>

                  {/* Mini Real Preview Snippet */}
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-center font-serif space-y-1">
                    <p className="text-xs font-bold text-slate-800 uppercase">Institution Name</p>
                    <div className="w-8 h-0.5 bg-indigo-600 mx-auto" />
                    <p className="text-xs text-slate-600">Assignment Title</p>
                  </div>
                </div>

                <Link
                  href="/create"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:underline"
                >
                  <span>Open Cover Page Maker</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>

              {/* Coming Soon 1 */}
              <div className="academic-card p-6 flex flex-col justify-between gap-5 opacity-90">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
                      <BookOpen className="w-5 h-5" />
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                      Coming soon
                    </span>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-slate-900">Citation Formatter</h3>
                    <p className="text-sm text-slate-600 mt-1">
                      Format APA, MLA, and IEEE references directly in your browser.
                    </p>
                  </div>
                </div>

                <span className="text-xs font-medium text-slate-400">Planned in next phase</span>
              </div>

              {/* Coming Soon 2 */}
              <div className="academic-card p-6 flex flex-col justify-between gap-5 opacity-90">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
                      <Calculator className="w-5 h-5" />
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                      Coming soon
                    </span>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-slate-900">GPA &amp; Grade Calculator</h3>
                    <p className="text-sm text-slate-600 mt-1">
                      Calculate semester SGPA and cumulative GPA locally without uploading files.
                    </p>
                  </div>
                </div>

                <span className="text-xs font-medium text-slate-400">Planned in next phase</span>
              </div>
            </div>
          </div>
        </section>

        {/* Templates */}
        <section id="templates" className="py-16 bg-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-1">
                <h2 className="text-2xl font-bold text-slate-900">Cover Page Templates</h2>
                <p className="text-sm text-slate-600">
                  Pick a format to start customizing immediately.
                </p>
              </div>
              <Link
                href="/templates"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:underline"
              >
                <span>View all templates</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {DEFAULT_TEMPLATES.map((tpl) => (
                <div
                  key={tpl.id}
                  className="academic-card p-5 flex flex-col justify-between gap-5"
                >
                  <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 aspect-[1/1.1] flex flex-col justify-between font-serif">
                      <div className="flex items-center justify-between font-sans">
                        <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                          {tpl.category}
                        </span>
                        <span className="text-xs font-mono text-slate-600">{tpl.formatBadge}</span>
                      </div>

                      <div className="text-center space-y-1.5 my-auto">
                        <p className="text-xs font-bold uppercase text-slate-800">
                          {tpl.sampleInstitution}
                        </p>
                        <div className="w-8 h-0.5 bg-indigo-600 mx-auto" />
                        <p className="text-xs text-slate-600 font-sans">{tpl.sampleTitle}</p>
                      </div>

                      <div className="flex justify-between text-xs font-sans text-slate-400 border-t border-slate-200 pt-2">
                        <span>Student Name</span>
                        <span>Date</span>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-base font-bold text-slate-900">{tpl.name}</h3>
                      <p className="text-sm text-slate-600 mt-1">{tpl.description}</p>
                    </div>
                  </div>

                  <Link
                    href={`/create?template=${tpl.slug}`}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-indigo-600 transition-colors"
                  >
                    <span>Use Template</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Small Minimal Footer */}
      <footer className="border-t border-slate-200 bg-white py-8 px-4 sm:px-6 text-xs text-slate-500">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>&copy; {new Date().getFullYear()} Student Toolkit</p>
          <div className="flex flex-wrap items-center justify-center gap-5 text-slate-600">
            <Link href="/about" className="hover:text-slate-900">
              About
            </Link>
            <Link href="/privacy" className="hover:text-slate-900">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-slate-900">
              Terms
            </Link>
            <Link href="/cookies" className="hover:text-slate-900">
              Cookies
            </Link>
            <Link href="/contact" className="hover:text-slate-900">
              Contact
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
