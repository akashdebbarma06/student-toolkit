"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { AppLogo } from "@/components/brand/app-logo";
import { UserAvatar } from "@/components/layout/user-avatar";
import {
  LayoutGrid,
  FilePlus,
  BookOpen,
  Eye,
  UserCircle,
  Settings,
  X,
  LogIn,
  LogOut,
} from "lucide-react";

interface SidebarProps {
  userName?: string;
  userImage?: string;
  uniqueUserId?: string;
  isAuthenticated?: boolean;
  onNavigate?: () => void;
  showCloseButton?: boolean;
  onClose?: () => void;
}

export function Sidebar({
  userName,
  userImage,
  uniqueUserId,
  isAuthenticated = false,
  onNavigate,
  showCloseButton = false,
  onClose,
}: SidebarProps) {
  const pathname = usePathname();
  const { data: session, status } = useSession();

  const signedIn = status === "authenticated" || isAuthenticated;
  const displayName = session?.user?.name || userName || "Account";
  const displayImage = session?.user?.image || userImage;
  const displayId = session?.user?.uniqueUserId || uniqueUserId;

  const groups = [
    {
      label: "Tools",
      items: [
        {
          name: "Cover Page Maker",
          href: "/create",
          icon: FilePlus,
          active: pathname.startsWith("/create"),
        },
        {
          name: "Templates",
          href: "/templates",
          icon: BookOpen,
          active: pathname.startsWith("/templates"),
        },
      ],
    },
    {
      label: "My Work",
      items: [
        {
          name: "Dashboard",
          href: "/dashboard",
          icon: LayoutGrid,
          active: pathname === "/dashboard",
        },
        {
          name: "Preview & PDF",
          href: "/preview",
          icon: Eye,
          active: pathname.startsWith("/preview"),
        },
      ],
    },
    {
      label: "Account",
      items: [
        {
          name: "Profile",
          href: "/profile",
          icon: UserCircle,
          active: pathname.startsWith("/profile"),
        },
        {
          name: "Settings",
          href: "/settings",
          icon: Settings,
          active: pathname.startsWith("/settings"),
        },
      ],
    },
  ];

  return (
    <aside className="w-64 bg-white border-r border-slate-200 flex flex-col h-full min-h-screen shrink-0">
      {/* Brand Row */}
      <div className="h-16 px-5 border-b border-slate-100 flex items-center justify-between shrink-0">
        <Link
          href="/"
          onClick={onNavigate}
          className="flex items-center gap-2.5 min-w-0"
        >
          <AppLogo size="sm" />
          <span className="font-bold text-slate-900 tracking-tight text-base truncate">
            Student Toolkit
          </span>
        </Link>

        {showCloseButton && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 lg:hidden"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Top Profile Header Card */}
      <div className="px-4 pt-4">
        {signedIn ? (
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <UserAvatar name={displayName} image={displayImage} size="md" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 truncate">
                  {displayName}
                </p>
                {displayId && (
                  <p className="text-xs font-mono text-slate-500 truncate">
                    {displayId}
                  </p>
                )}
              </div>
            </div>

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
              aria-label="Sign out"
              className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-white transition-colors shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <UserAvatar name="Guest" size="md" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 truncate">Guest</p>
                <p className="text-xs text-slate-500 truncate">No account needed</p>
              </div>
            </div>
            <Link
              href="/auth/signin"
              onClick={onNavigate}
              title="Sign in"
              aria-label="Sign in"
              className="p-1.5 rounded-lg text-indigo-600 hover:bg-white transition-colors shrink-0"
            >
              <LogIn className="w-4 h-4" />
            </Link>
          </div>
        )}
      </div>

      {/* Grouped Navigation */}
      <nav className="p-4 space-y-5 flex-1 overflow-y-auto" aria-label="Workspace navigation">
        {groups.map((group) => (
          <div key={group.label} className="space-y-1">
            <p className="px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
              {group.label}
            </p>
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={onNavigate}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    item.active
                      ? "bg-indigo-600 text-white"
                      : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      item.active ? "text-white" : "text-slate-500"
                    }`}
                  />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
    </aside>
  );
}
