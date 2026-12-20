"use client";

import React, { useState } from "react";
import { Sidebar } from "./sidebar";
import { Header } from "./header";

interface AppShellProps {
  uniqueUserId?: string;
  userName?: string;
  userImage?: string;
  isAuthenticated?: boolean;
  children: React.ReactNode;
}

export function AppShell({
  uniqueUserId,
  userName,
  userImage,
  isAuthenticated = false,
  children,
}: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop Sidebar */}
      <div className="hidden lg:block shrink-0">
        <div className="sticky top-0 h-screen overflow-y-auto">
          <Sidebar
            userName={userName}
            userImage={userImage}
            uniqueUserId={uniqueUserId}
            isAuthenticated={isAuthenticated}
          />
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 w-64 max-w-[80vw] bg-white h-full overflow-y-auto shadow-xl">
            <Sidebar
              userName={userName}
              userImage={userImage}
              uniqueUserId={uniqueUserId}
              isAuthenticated={isAuthenticated}
              showCloseButton
              onClose={() => setMobileMenuOpen(false)}
              onNavigate={() => setMobileMenuOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <Header
          uniqueUserId={uniqueUserId}
          userName={userName}
          userImage={userImage}
          isAuthenticated={isAuthenticated}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />
        <main className="flex-1 p-4 sm:p-6 md:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
