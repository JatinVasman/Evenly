"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Users, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export function BottomNav() {
  const pathname = usePathname();

  // If on new expense, detail editing, or auth screens, hide bottom nav to maximize focus
  const isAuthPage =
    pathname === "/login" ||
    pathname === "/register" ||
    pathname === "/signin" ||
    pathname === "/signup" ||
    pathname.startsWith("/invite/");

  if (
    isAuthPage ||
    pathname === "/expenses/new" ||
    (pathname.startsWith("/expenses/") && pathname.endsWith("/edit"))
  ) {
    return null;
  }

  const isHomeActive = pathname === "/";
  const isGroupsActive = pathname.startsWith("/groups") || pathname.startsWith("/friends");

  return (
    <div className="relative shrink-0 w-full z-30">
      {/* Persistent Bottom Navigation Bar pinned cleanly to bottom */}
      <nav className="w-full bg-white/95 dark:bg-[#141B18]/95 backdrop-blur-md border-t border-slate-200/80 dark:border-[#22302A] px-6 py-2 pb-safe flex items-center justify-between shadow-lg select-none min-h-[58px]">
        {/* Slot 1: Home */}
        <Link
          href="/"
          prefetch={true}
          className={cn(
            "flex-1 flex items-center justify-center py-1 transition select-none active:scale-95",
            isHomeActive
              ? "text-[#065F46] dark:text-emerald-400 font-semibold"
              : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
          )}
          aria-label="Home"
        >
          <div
            className={cn(
              "p-2 rounded-2xl transition-all",
              isHomeActive
                ? "bg-emerald-50 dark:bg-emerald-950/60 text-[#065F46] dark:text-emerald-400 scale-105"
                : "hover:bg-slate-50 dark:hover:bg-[#1A2420]"
            )}
          >
            <Home className={cn("w-6 h-6", isHomeActive ? "stroke-[2.5]" : "stroke-[1.9]")} />
          </div>
        </Link>

        {/* Slot 2: Add Expense (+) Integrated Directly In Navbar */}
        <div className="flex-1 flex items-center justify-center">
          <Link
            href="/expenses/new"
            prefetch={true}
            className="flex items-center justify-center -mt-6 transition-transform active:scale-95 group"
            aria-label="Add new expense"
          >
            <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-full bg-[#065F46] hover:bg-[#047857] active:bg-[#064E3B] text-white flex items-center justify-center shadow-lg shadow-emerald-950/25 border-4 border-white dark:border-[#141B18] transition-all group-hover:scale-105">
              <Plus className="w-7 h-7 stroke-[2.8]" />
            </div>
          </Link>
        </div>

        {/* Slot 3: Groups & Friends (Merged Tab) */}
        <Link
          href="/groups"
          prefetch={true}
          className={cn(
            "flex-1 flex items-center justify-center py-1 transition select-none active:scale-95",
            isGroupsActive
              ? "text-[#065F46] dark:text-emerald-400 font-semibold"
              : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
          )}
          aria-label="Groups & Friends"
        >
          <div
            className={cn(
              "p-2 rounded-2xl transition-all",
              isGroupsActive
                ? "bg-emerald-50 dark:bg-emerald-950/60 text-[#065F46] dark:text-emerald-400 scale-105"
                : "hover:bg-slate-50 dark:hover:bg-[#1A2420]"
            )}
          >
            <Users className={cn("w-6 h-6", isGroupsActive ? "stroke-[2.5]" : "stroke-[1.9]")} />
          </div>
        </Link>
      </nav>
    </div>
  );
}
