import type { ReactNode } from "react";
import type { Tool } from "@/lib/tools";

export function ToolPage({ tool, children }: { tool: Tool; children: ReactNode }) {
  const Icon = tool.icon;
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <header className="flex items-start gap-3 pb-5 border-b border-slate-200">
        <div className="p-2.5 bg-indigo-50 text-indigo-700 rounded-xl">
          <Icon aria-hidden className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{tool.name}</h1>
          <p className="text-sm text-slate-600 mt-1">{tool.description}</p>
        </div>
      </header>
      {children}
      <p className="text-center text-xs text-slate-500">
        Files stay on this device. Download your results before leaving this page.
      </p>
    </div>
  );
}
