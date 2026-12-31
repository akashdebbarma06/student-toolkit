"use server";

import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth/options";
import { InMemoryRateLimiter } from "@/lib/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";
import { getUserByEmail } from "@/lib/supabase/queries";
import { customSchema } from "@/lib/templates/custom";

const limiter = new InMemoryRateLimiter(30);
const request = z.discriminatedUnion("action", [
  z.object({ action: z.literal("list") }).strict(),
  z.object({ action: z.literal("save"), template: customSchema }).strict(),
  z.object({ action: z.literal("remove"), id: z.string().uuid() }).strict(),
]);

// NextAuth sessions are not Supabase Auth JWTs. The service role bypasses
// RLS, so derive ownership from the verified session for every operation.
export async function templateAction(input: z.infer<typeof request>) {
  const session = await getServerSession(authOptions);
  const email = session?.user?.email;
  if (!email) throw new Error("Sign in to sync templates.");
  if (!limiter.check(email).allowed) throw new Error("Please wait a minute.");
  const operation = request.parse(input);
  const db = createAdminClient();
  const owner = await getUserByEmail(db, email);
  if (!owner) throw new Error("Account unavailable.");

  if (operation.action === "list") {
    const { data, error } = await db.from("custom_templates").select("payload")
      .eq("user_id", owner.id).order("updated_at", { ascending: false });
    if (error) throw new Error("Unable to list templates.");
    return data.map((row) => customSchema.parse(row.payload));
  }
  if (operation.action === "remove") {
    const { error } = await db.from("custom_templates").delete()
      .eq("user_id", owner.id).eq("id", operation.id);
    if (error) throw new Error("Unable to delete template.");
  } else {
    const { error } = await db.from("custom_templates").upsert({
      user_id: owner.id,
      id: operation.template.id,
      payload: operation.template,
      updated_at: new Date().toISOString(),
    }, { onConflict: "user_id,id" });
    if (error) throw new Error("Unable to save template.");
  }
  return [];
}
