"use client";

import { BookOpen, LogOut, MessageSquarePlus, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useState, type ReactNode } from "react";
import { Toaster } from "sonner";

import { SidebarPitches } from "@/features/pitch/sidebar-pitches";
import { clearSession } from "@/shared/session/session-store";
import { useHydrated, useSession } from "@/shared/session/use-session";

const NAV = [
  { href: "/decks", label: "Case studies", icon: BookOpen },
  { href: "/chat/new", label: "New Chat", icon: MessageSquarePlus },
] as const;

const SIDEBAR_KEY = "pitch-sidebar-collapsed";

function readCollapsed() {
  return window.localStorage.getItem(SIDEBAR_KEY) === "1";
}

function emailInitial(email: string) {
  return (email.trim().charAt(0) || "?").toUpperCase();
}

export default function AppLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const session = useSession();
  const hydrated = useHydrated();
  const [collapsed, setCollapsed] = useState(false);
  const [collapseReady, setCollapseReady] = useState(false);

  if (hydrated && !collapseReady) {
    setCollapsed(readCollapsed());
    setCollapseReady(true);
  }

  useEffect(() => {
    if (hydrated && !session) {
      router.replace("/login");
    }
  }, [hydrated, router, session]);

  function toggleCollapsed() {
    setCollapsed((prev) => {
      const next = !prev;
      window.localStorage.setItem(SIDEBAR_KEY, next ? "1" : "0");
      return next;
    });
  }

  if (!hydrated || !session || !collapseReady) {
    return <p className="p-8">Checking your session…</p>;
  }

  return (
    <div className="flex min-h-screen">
      <aside
        className={`sticky top-0 flex h-screen shrink-0 flex-col overflow-hidden border-r border-[var(--line)] bg-[color-mix(in_srgb,var(--paper)_70%,var(--line))] py-6 transition-[width,padding] duration-200 ease-out motion-reduce:transition-none ${
          collapsed ? "w-16 px-2" : "w-56 px-3"
        }`}
      >
        <div className={`mb-5 flex ${collapsed ? "flex-col items-center gap-3" : "items-center gap-1"}`}>
          <button
            type="button"
            className={`flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-stone-600 transition-colors hover:bg-[color-mix(in_srgb,var(--ink)_5%,transparent)] hover:text-[var(--ink)] ${
              collapsed ? "" : "order-last"
            }`}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            onClick={toggleCollapsed}
          >
            {collapsed ? (
              <PanelLeftOpen className="size-4" strokeWidth={1.75} />
            ) : (
              <PanelLeftClose className="size-4" strokeWidth={1.75} />
            )}
          </button>
          <Link
            href="/decks"
            title="Pitch Creator"
            className={`flex min-w-0 items-center no-underline ${collapsed ? "justify-center" : "flex-1 gap-2.5 px-2"}`}
          >
            <img
              src="/logo.png?v=2"
              alt=""
              width={36}
              height={36}
              className="size-9 shrink-0"
            />
            <span
              className={`text-sm font-semibold tracking-tight text-[var(--ink)] ${collapsed ? "sr-only" : "truncate"}`}
            >
              Pitch Creator
            </span>
          </Link>
        </div>
        <nav className="flex flex-col gap-1">
          {NAV.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                title={label}
                className={`flex items-center rounded-lg py-2.5 text-sm no-underline transition-colors ${
                  collapsed ? "justify-center px-0" : "gap-3 px-3"
                } ${
                  active
                    ? "bg-[color-mix(in_srgb,var(--ink)_8%,transparent)] font-medium text-[var(--ink)]"
                    : "text-stone-600 hover:bg-[color-mix(in_srgb,var(--ink)_5%,transparent)] hover:text-[var(--ink)]"
                }`}
              >
                <Icon className="size-4 shrink-0" strokeWidth={1.75} />
                <span className={collapsed ? "sr-only" : ""}>{label}</span>
              </Link>
            );
          })}
        </nav>

        {collapsed ? (
          <div className="flex-1" />
        ) : (
          <div className="mt-3 min-h-0 flex-1 overflow-y-auto border-t border-[var(--line)] pt-3">
            <p className="px-3 pb-1 text-[11px] font-medium uppercase tracking-wide text-stone-500">
              Chats
            </p>
            <Suspense fallback={<p className="px-3 py-2 text-xs text-stone-500">Loading chats…</p>}>
              <SidebarPitches />
            </Suspense>
          </div>
        )}

        <div className="mt-auto border-t border-[var(--line)] pt-4">
          <div
            className={`mb-2 flex items-center rounded-lg py-1.5 ${collapsed ? "justify-center px-0" : "gap-3 px-2"}`}
            title={session.email}
          >
            <span
              aria-hidden
              className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-xs font-semibold text-white"
            >
              {emailInitial(session.email)}
            </span>
            <div className={collapsed ? "sr-only" : "min-w-0"}>
              <p className="text-[11px] font-medium uppercase tracking-wide text-stone-500">
                Signed in
              </p>
              <p className="truncate text-sm text-[var(--ink)]">{session.email}</p>
            </div>
          </div>
          <button
            className={`flex cursor-pointer items-center rounded-lg border border-[var(--line)] bg-[var(--paper)] py-2.5 text-sm font-medium text-[var(--ink)] shadow-sm transition-colors hover:border-[var(--accent)] hover:bg-white hover:text-[var(--accent)] ${
              collapsed ? "w-full justify-center px-0" : "w-full gap-3 px-3"
            }`}
            type="button"
            title="Log out"
            onClick={() => {
              clearSession();
              router.replace("/login");
            }}
          >
            <LogOut className="size-4 shrink-0" strokeWidth={1.75} />
            <span className={collapsed ? "sr-only" : ""}>Log out</span>
          </button>
        </div>
      </aside>

      <div className="mx-auto min-h-screen w-full max-w-3xl px-6 py-8">
        {children}
      </div>
      <Toaster position="top-center" richColors closeButton />
    </div>
  );
}
