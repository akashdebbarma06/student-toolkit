import React from "react";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { redirect } from "next/navigation";
import { AccountSettingsClient } from "@/components/settings/account-settings-client";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Account Settings — Student Toolkit",
  description: "Export your data or permanently delete your account.",
};

export default async function SettingsPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.email) {
    redirect("/auth/signin?callbackUrl=/settings");
  }

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-slate-200">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Account Settings
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Download a copy of your data or permanently delete your account.
        </p>
      </div>

      <AccountSettingsClient
        email={session.user.email}
        provider={session.user.authProvider}
      />
    </div>
  );
}
