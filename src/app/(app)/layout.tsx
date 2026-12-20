import React from "react";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { AppShell } from "@/components/layout/app-shell";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);

  const uniqueUserId = session?.user?.uniqueUserId;
  const userName = session?.user?.name || undefined;
  const isAuthenticated = Boolean(session?.user);

  return (
    <AppShell
      uniqueUserId={uniqueUserId}
      userName={userName}
      isAuthenticated={isAuthenticated}
    >
      {children}
    </AppShell>
  );
}
