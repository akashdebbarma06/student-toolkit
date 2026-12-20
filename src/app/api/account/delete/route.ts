import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

/**
 * Permanently deletes the authenticated user's Supabase Storage assets and database records.
 */
export async function DELETE() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }

    const admin = createAdminClient();
    const { data: userRow, error: userErr } = await admin
      .from("users")
      .select("id")
      .eq("email", session.user.email)
      .maybeSingle();

    if (userErr) {
      throw userErr;
    }

    if (!userRow) {
      return NextResponse.json({ success: true, message: "No stored account data found." });
    }

    const [{ data: coverPages }, { data: customLogos }] = await Promise.all([
      admin.from("cover_pages").select("pdf_storage_path").eq("user_id", userRow.id),
      admin
        .from("logos")
        .select("storage_path")
        .eq("user_id", userRow.id)
        .eq("is_system", false),
    ]);

    const pdfPaths = (coverPages || [])
      .map((c) => c.pdf_storage_path)
      .filter((p): p is string => Boolean(p));
    if (pdfPaths.length > 0) {
      await admin.storage.from("cover-pages").remove(pdfPaths);
    }

    const logoPaths = (customLogos || [])
      .map((l) => l.storage_path)
      .filter((p): p is string => Boolean(p));
    if (logoPaths.length > 0) {
      await admin.storage.from("logos").remove(logoPaths);
    }

    // Cascades to user_profiles, logos, and cover_pages via ON DELETE CASCADE
    const { error: deleteErr } = await admin.from("users").delete().eq("id", userRow.id);
    if (deleteErr) {
      throw deleteErr;
    }

    return NextResponse.json({
      success: true,
      message: "Your account and all stored files have been permanently deleted.",
    });
  } catch (err) {
    console.error("Account deletion error:", err);
    return NextResponse.json(
      { error: "Could not delete your account right now. Please try again later." },
      { status: 500 }
    );
  }
}
