"use client";

import React from "react";
import Link from "next/link";
import { signOut, useSession } from "next-auth/react";
import { LogOut, LogIn, Menu, User } from "lucide-react";

interface HeaderProps {
  uniqueUserId?: string;
  userName?: string;
  isAuthenticated?: boolean;
  onOpenMobileMenu?: () => void;
}

export function Header({
  uniqueUserId,
  userName,
  isAuthenticated = false,
  onOpenMobileMenu,
}: HeaderProps) {
  const { data: session, status } = useSession();

  const signedIn = status === "authenticated" || isAuthenticated;
  const currentUserName = session?.user?.name || userName || "Account";
  const currentUniqueId = session?.user?.uniqueUserId || uniqueUserId;

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 lg:hidden"
        >
          <Menu className="w-5 h-5" />
        </button>
        <Link
          href="/"
          className="text-sm font-bold text-slate-900 lg:hidden truncate"
        >
          Student Toolkit
        </Link>
      </div>

      <div className="flex items-center gap-3">
        {signedIn ? (
          <>
            {currentUniqueId && (
              <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 bg-slate-100 rounded-full border border-slate-200 text-xs font-mono text-slate-700">
                <span className="text-slate-500">ID:</span>
                <span className="font-semibold text-slate-900">{currentUniqueId}</span>
              </div>
            )}

            <div className="flex items-center gap-2.5 pl-2 border-l border-slate-200">
              <div className="w-8 h-8 rounded-full bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600 font-semibold text-xs overflow-hidden shrink-0">
                {session?.user?.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={session.user.image}
                    alt={currentUserName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-4 h-4 text-indigo-600" />
                )}
              </div>
              <span className="hidden sm:inline text-sm font-medium text-slate-800 max-w-[160px] truncate">
                {currentUserName}
              </span>

              <button
                type="button"
                onClick={() =>
                  signOut({
                    callbackUrl:
                      typeof window !== "undefined"
                        ? `${window.location.origin}/auth/signin`
                        : "/auth/signin",
                  })
                }
                title="Sign out"
                className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-slate-100 transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </>
        ) : (
          <Link
            href="/auth/signin"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 text-xs font-semibold transition-colors"
          >
            <LogIn className="w-3.5 h-3.5 text-indigo-600" />
            <span>Sign In</span>
          </Link>
        )}
      </div>
    </header>
  );
}
