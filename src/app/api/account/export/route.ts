import { InMemoryRateLimiter, getClientIp } from "@/lib/rate-limit";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

/**
 * Exports all account data stored in Supabase for the authenticated user as JSON.
 */
const limiter = new InMemoryRateLimiter(10);

export async function GET(req: Request) {
  const rate = limiter.check(getClientIp(req));
  if (!rate.allowed) return NextResponse.json({ error: "Try again in a minute." }, {
    status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) },
  });
  if (req.body || Number(req.headers.get("content-length")) > 0 || req.url.length > 2048) {
    return NextResponse.json({ error: "Unexpected request content." }, { status: 413 });
  }
  if (new URL(req.url).search) {
    return NextResponse.json({ error: "This export accepts no parameters." }, { status: 400 });
  }
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }

    const admin = createAdminClient();
    const { data: userRow, error: userErr } = await admin
      .from("users")
      .select("id, unique_user_id, email, auth_provider, created_at")
      .eq("email", session.user.email)
      .maybeSingle();

    if (userErr) {
      throw userErr;
    }

    if (!userRow) {
      return NextResponse.json(
        {
          exportedAt: new Date().toISOString(),
          account: { email: session.user.email, name: session.user.name || null },
          profile: null,
          coverPages: [],
          customLogos: [],
          customTemplates: [],
        },
        {
          headers: {
            "Content-Disposition": 'attachment; filename="student-toolkit-data-export.json"',
          },
        }
      );
    }

    const [{ data: profile }, { data: coverPages }, { data: customLogos }, templates] = await Promise.all([
      admin.from("user_profiles").select("*").eq("user_id", userRow.id).maybeSingle(),
      admin
        .from("cover_pages")
        .select("id, template_id, logo_id, form_data, pdf_storage_path, created_at")
        .eq("user_id", userRow.id)
        .order("created_at", { ascending: false }),
      admin
        .from("logos")
        .select("id, name, storage_path, created_at")
        .eq("user_id", userRow.id)
        .eq("is_system", false),
      admin.from("custom_templates").select("payload, updated_at").eq("user_id", userRow.id),
    ]);

    if (templates.error && templates.error.code !== "PGRST205" && templates.error.code !== "42P01") {
      throw new Error("Template export unavailable.");
    }
    const payload = {
      exportedAt: new Date().toISOString(),
      account: userRow,
      profile: profile || null,
      coverPages: coverPages || [],
      customLogos: customLogos || [],
      customTemplates: templates.data || [],
    };

    const json = JSON.stringify(payload, null, 2);
    if (Buffer.byteLength(json) > 10 * 1024 * 1024) {
      return NextResponse.json({ error: "Please contact support for a larger export." }, { status: 413 });
    }
    return new NextResponse(json, {
      status: 200,
      headers: {
        "Cache-Control": "private, no-store",
        "Content-Type": "application/json",
        "Content-Disposition": 'attachment; filename="student-toolkit-data-export.json"',
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Could not export your data right now. Please try again later." },
      { status: 500 }
    );
  }
}
