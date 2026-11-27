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
      <nav className="w-full bg-white/95 dark:bg-[#141B18]/95 backdrop-blur-md border-t border-slate-200/80 dark:border-[#22302A] px-4 pt-1.5 pb-safe flex items-center justify-between shadow-lg select-none min-h-[58px]">
        {/* Slot 1: Home */}
        <Link
          href="/"
          prefetch={true}
          className={cn(
            "flex-1 flex flex-col items-center justify-center py-1 rounded-xl transition select-none active:scale-95 min-h-[44px]",
            isHomeActive
              ? "text-[#065F46] dark:text-emerald-400 font-semibold"
              : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
          )}
        >
          <div
            className={cn(
              "p-1 rounded-full transition-colors",
              isHomeActive ? "bg-emerald-50 dark:bg-emerald-950/60 text-[#065F46] dark:text-emerald-400" : ""
            )}
          >
            <Home className={cn("w-5 h-5", isHomeActive ? "stroke-[2.4]" : "stroke-[1.8]")} />
          </div>
          <span className="text-[11px] font-medium tracking-tight mt-0.5">
            Home
          </span>
        </Link>

        {/* Slot 2: Add Expense (+) Integrated Directly In Navbar */}
        <div className="flex-1 flex items-center justify-center">
          <Link
            href="/expenses/new"
            prefetch={true}
            className="flex flex-col items-center justify-center -mt-5 transition-transform active:scale-95 group"
            aria-label="Add new expense"
          >
            <div className="w-12 h-12 rounded-full bg-[#065F46] hover:bg-[#047857] active:bg-[#064E3B] text-white flex items-center justify-center shadow-lg shadow-emerald-950/25 border-4 border-white dark:border-[#141B18] transition group-hover:scale-105">
              <Plus className="w-6 h-6 stroke-[2.8]" />
            </div>
            <span className="text-[10px] font-semibold text-slate-700 dark:text-slate-300 tracking-tight mt-0.5">
              Add
            </span>
          </Link>
        </div>

        {/* Slot 3: Groups & Friends (Merged Tab) */}
        <Link
          href="/groups"
          prefetch={true}
          className={cn(
            "flex-1 flex flex-col items-center justify-center py-1 rounded-xl transition select-none active:scale-95 min-h-[44px]",
            isGroupsActive
              ? "text-[#065F46] dark:text-emerald-400 font-semibold"
              : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
          )}
        >
          <div
            className={cn(
              "p-1 rounded-full transition-colors",
              isGroupsActive ? "bg-emerald-50 dark:bg-emerald-950/60 text-[#065F46] dark:text-emerald-400" : ""
            )}
          >
            <Users className={cn("w-5 h-5", isGroupsActive ? "stroke-[2.4]" : "stroke-[1.8]")} />
          </div>
          <span className="text-[11px] font-medium tracking-tight mt-0.5">
            Groups
          </span>
        </Link>
      </nav>
    </div>
  );
}
