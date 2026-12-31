import Link from "next/link";
import { PublicShell } from "./public-shell";

export function Policy({ title, sections }: { title: string; sections: [string, string][] }) {
  return (
    <PublicShell>
      <article className="space-y-7 leading-relaxed text-slate-700">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">{title}</h1>
        {sections.map(([heading, body]) => (
          <section key={heading} className="space-y-2">
            <h2 className="text-lg font-semibold text-slate-900">{heading}</h2>
            <p>{body}</p>
          </section>
        ))}
        <div className="academic-card p-5 text-sm space-y-2 break-words">
          <p>Email <a className="text-indigo-700 underline" href="mailto:akashdebbarma.developer@gmail.com">akashdebbarma.developer@gmail.com</a> for support or privacy requests.</p>
          <Link className="text-indigo-700 underline" href="/contact">Business and grievance contacts</Link>
        </div>
      </article>
    </PublicShell>
  );
}
