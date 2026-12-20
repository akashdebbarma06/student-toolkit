import type { LogoWithSignedUrl } from "@/lib/supabase/types";

function svgToDataUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const BUILTIN_SYSTEM_LOGOS: LogoWithSignedUrl[] = [
  {
    id: "builtin-crest-shield",
    user_id: null,
    name: "Academic Shield",
    storage_path: "builtin/academic-shield.svg",
    is_system: true,
    created_at: "2026-01-01T00:00:00.000Z",
    signed_url: svgToDataUri(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120"><path d="M60 10 L102 24 V58 C102 85 83 102 60 110 C37 102 18 85 18 58 V24 Z" fill="#312e81" stroke="#6366f1" stroke-width="4"/><path d="M36 46 Q60 38 84 46 V74 Q60 66 36 74 Z" fill="#ffffff"/><path d="M60 42 V70" stroke="#312e81" stroke-width="3"/></svg>`
    ),
  },
  {
    id: "builtin-crest-engineering",
    user_id: null,
    name: "Engineering Emblem",
    storage_path: "builtin/engineering-emblem.svg",
    is_system: true,
    created_at: "2026-01-01T00:00:00.000Z",
    signed_url: svgToDataUri(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120"><circle cx="60" cy="60" r="50" fill="#1e293b" stroke="#6366f1" stroke-width="4"/><circle cx="60" cy="60" r="34" fill="none" stroke="#94a3b8" stroke-width="2" stroke-dasharray="6 4"/><circle cx="60" cy="60" r="14" fill="#6366f1"/></svg>`
    ),
  },
  {
    id: "builtin-crest-science",
    user_id: null,
    name: "Science Atom Crest",
    storage_path: "builtin/science-crest.svg",
    is_system: true,
    created_at: "2026-01-01T00:00:00.000Z",
    signed_url: svgToDataUri(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120"><rect x="12" y="12" width="96" height="96" rx="20" fill="#0f172a" stroke="#6366f1" stroke-width="4"/><ellipse cx="60" cy="60" rx="34" ry="14" fill="none" stroke="#e2e8f0" stroke-width="2.5" transform="rotate(30 60 60)"/><ellipse cx="60" cy="60" rx="34" ry="14" fill="none" stroke="#e2e8f0" stroke-width="2.5" transform="rotate(-30 60 60)"/><circle cx="60" cy="60" r="6" fill="#6366f1"/></svg>`
    ),
  },
];
