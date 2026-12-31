import type { LogoWithSignedUrl } from "@/lib/supabase/types";

function svgToDataUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

// A local, replaceable illustration for the editor and gallery. Users can
// select the college's own artwork through the existing logo picker.
export const TCEA_SAMPLE: LogoWithSignedUrl = {
  id: "builtin-tcea-sample",
  name: "TCEA (sample)",
  user_id: null,
  is_system: true,
  storage_path: "builtin/tcea-sample.svg",
  created_at: "2026-12-31T00:00:00.000Z",
  signed_url: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 300 300" width="600" height="600">
    <defs>
      <path id="college" d="M58 241 A129 129 0 1 1 242 241"/>
      <path id="initials" d="M45 238 A137 137 0 0 0 255 238"/>
    </defs>
    <circle cx="150" cy="150" r="147" fill="white" stroke="#d80000" stroke-width="4"/>
    <circle cx="150" cy="150" r="115" fill="#dc0000"/>
    <g font-family="Arial, sans-serif" font-weight="bold" text-anchor="middle" fill="#c00">
      <text font-size="20" letter-spacing="1.5"><textPath xlink:href="#college" startOffset="50%">TECHNO COLLEGE OF ENGINEERING AGARTALA</textPath></text>
      <text font-size="20" letter-spacing="2"><textPath xlink:href="#initials" startOffset="50%">***TCEA***</textPath></text>
    </g>
    <path fill="white" d="M128 66 H167 V108 H211 V141 H167 V190 Q167 207 185 207 Q197 207 210 201 V232 Q196 240 173 240 Q128 240 128 196 V141 H91 V108 H128 Z"/>
  </svg>`),
};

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
  TCEA_SAMPLE,
];
