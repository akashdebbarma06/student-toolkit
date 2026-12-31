"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { templateAction } from "@/actions/templates";
import { getFallbackTemplateByIdOrSlug } from "@/lib/templates/defaults";
import { customSchema, LOCAL_CUSTOM_KEY, localTemplates, type CustomTemplate } from "@/lib/templates/custom";
import type { MarginOptions } from "@/lib/templates/render-html";
import type { UnifiedCoverPageData } from "@/lib/types/cover-page";

interface EditorProps {
  slug: string;
  fields: UnifiedCoverPageData;
  layout: MarginOptions;
  logo: string | null;
  savedId?: string;
  onApply: (template: CustomTemplate) => void;
}

export function SavedTemplates({ editor }: { editor?: EditorProps }) {
  const { status, data } = useSession();
  const synced = status === "authenticated";
  const [items, setItems] = useState<CustomTemplate[]>([]);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(true);
  const [message, setMessage] = useState("");
  const savedId = editor?.savedId;
  const slug = editor?.slug;
  const apply = editor?.onApply;

  useEffect(() => {
    let cancelled = false;
    if (status === "loading") return;
    setItems([]);
    setMessage("");
    setBusy(true);
    async function load() {
      try {
        const list = synced ? await templateAction({ action: "list" }) : localTemplates();
        if (cancelled) return;
        setItems(list);
        if (savedId && apply) {
          const item = list.find((t) => t.id === savedId && t.slug === slug);
          if (item) {
            apply(item);
            setName(item.name);
          } else setMessage("Saved template unavailable. Showing the current draft.");
        }
      } catch {
        if (!cancelled) setMessage("Could not load saved templates. You can still edit and download.");
      } finally {
        if (!cancelled) setBusy(false);
      }
    }
    void load();
    return () => { cancelled = true; };
  }, [status, synced, data?.user?.id, savedId, slug, apply]);

  async function update(remove?: CustomTemplate) {
    if (remove && !window.confirm("Delete this saved template?")) return;
    setBusy(true);
    try {
      const list = synced ? items : localTemplates();
      if (remove) {
        if (synced) await templateAction({ action: "remove", id: remove.id });
        const remaining = list.filter((t) => t.id !== remove.id);
        if (!synced) localStorage.setItem(LOCAL_CUSTOM_KEY, JSON.stringify(remaining));
        setItems(remaining);
        setMessage("Template deleted.");
      } else if (editor) {
        const previous = list.find((t) => t.slug === editor.slug && t.name === name.trim());
        const parsed = customSchema.safeParse({
          id: previous?.id || crypto.randomUUID(), name, slug: editor.slug,
          fields: editor.fields, layout: editor.layout,
          logo: editor.logo?.startsWith("builtin-") ? editor.logo : null,
        });
        if (!parsed.success) {
          setMessage("Check the name, shorten long fields (500 characters each) or use up to 10 faculty entries.");
          return;
        }
        const template = parsed.data;
        if (synced) await templateAction({ action: "save", template });
        const updated = [template, ...list.filter((t) => t.id !== template.id)];
        if (!synced) localStorage.setItem(LOCAL_CUSTOM_KEY, JSON.stringify(updated));
        setItems(updated);
        setMessage(synced ? "Template saved to your account." : "Template saved in this browser.");
      }
    } catch {
      setMessage("Could not save this change. Check storage or your connection and retry.");
    } finally {
      setBusy(false);
    }
  }

  const visible = items.filter((item) => !slug || slug === item.slug);
  if (!editor && !visible.length && !message) return null;
  return (
    <section className="academic-card p-5 space-y-3 text-sm">
      <h2 className="font-bold text-slate-900">My templates</h2>
      {editor && (
        <>
          <p className="text-xs text-slate-600">Save fields and layout {synced ? "to your account" : "in this browser"}.
            Custom images stay in this tab. Saving with the same name updates this layout.</p>
          <div className="flex flex-wrap gap-2">
            <input className="border rounded-lg p-2 min-w-0 flex-1" maxLength={60} value={name}
              aria-label="Template name" placeholder="Template name" onChange={(e) => setName(e.target.value)} />
            <button type="button" disabled={busy || !name.trim()} onClick={() => update()}
              className="bg-indigo-600 text-white font-semibold rounded-lg px-3 py-2 disabled:opacity-50">
              Save template
            </button>
          </div>
        </>
      )}
      {visible.map((item) => (
        <div key={item.id} className="flex gap-3 justify-between items-center border-t pt-2">
          {editor ? (
            <button type="button" className="text-indigo-700 break-all text-left" disabled={busy}
              onClick={() => { editor.onApply(item); setName(item.name); setMessage("Template applied."); }}>
              Use {item.name}
            </button>
          ) : (
            <Link className="text-indigo-700 break-all" href={"/create?template=" + item.slug + "&saved=" + item.id}>
              Use {item.name} · {getFallbackTemplateByIdOrSlug(item.slug).name}
            </Link>
          )}
          <button type="button" className="text-xs text-red-700" onClick={() => update(item)} disabled={busy}>Delete</button>
        </div>
      ))}
      {message && <p role="status" className="text-xs text-slate-600">{message}</p>}
    </section>
  );
}
