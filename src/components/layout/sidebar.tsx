"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AppLogo } from "@/components/brand/app-logo";
import {
  LayoutGrid,
  FilePlus,
  BookOpen,
  Eye,
  UserCircle,
  Settings,
  X,
  LogIn,
} from "lucide-react";

interface SidebarProps {
  uniqueUserId?: string;
  isAuthenticated?: boolean;
  onNavigate?: () => void;
  showCloseButton?: boolean;
  onClose?: () => void;
}

export function Sidebar({
  uniqueUserId,
  isAuthenticated = false,
  onNavigate,
  showCloseButton = false,
  onClose,
}: SidebarProps) {
  const pathname = usePathname();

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
    <aside className="w-64 bg-white border-r border-slate-200 flex flex-col justify-between h-full min-h-screen shrink-0">
      <div>
        <div className="h-16 px-5 border-b border-slate-100 flex items-center justify-between">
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

        <nav className="p-4 space-y-5" aria-label="Workspace navigation">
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
      </div>

      <div className="p-4 m-4 rounded-xl bg-slate-50 border border-slate-200">
        {isAuthenticated ? (
          <div className="space-y-1">
            <p className="text-xs font-medium text-slate-500">Account</p>
            <p className="text-xs font-mono font-semibold text-indigo-700 break-all">
              {uniqueUserId ? `ID: ${uniqueUserId}` : "Signed in"}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-800">Guest Mode</p>
            <p className="text-xs text-slate-500">
              Sign in only if you want to save your profile or history.
            </p>
            <Link
              href="/auth/signin"
              onClick={onNavigate}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign in</span>
            </Link>
          </div>
        )}
      </div>
    </aside>
  );
}
