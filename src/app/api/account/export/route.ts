import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

/**
 * Exports all account data stored in Supabase for the authenticated user as JSON.
 */
export async function GET() {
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
        },
        {
          headers: {
            "Content-Disposition": 'attachment; filename="student-toolkit-data-export.json"',
          },
        }
      );
    }

    const [{ data: profile }, { data: coverPages }, { data: customLogos }] = await Promise.all([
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
    ]);

    const payload = {
      exportedAt: new Date().toISOString(),
      account: userRow,
      profile: profile || null,
      coverPages: coverPages || [],
      customLogos: customLogos || [],
    };

    return new NextResponse(JSON.stringify(payload, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": 'attachment; filename="student-toolkit-data-export.json"',
      },
    });
  } catch (err) {
    console.error("Account export error:", err);
    return NextResponse.json(
      { error: "Could not export your data right now. Please try again later." },
      { status: 500 }
    );
  }
}
