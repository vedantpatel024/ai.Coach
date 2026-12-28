"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Briefcase,
  FileSearch,
  History,
  LayoutGrid,
  LogOut,
  Map,
  Menu,
  MessageSquareText,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Sparkles,
  UserCircle,
  X,
  FileText,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  matchPrefix?: string[];
}

const PRIMARY_NAV: NavItem[] = [
  { label: "Workspace", href: "/dashboard", icon: LayoutGrid },
  {
    label: "AI Tools",
    href: "/chat",
    icon: Sparkles,
    matchPrefix: ["/chat", "/resume", "/roadmap", "/cover-letter"],
  },
  { label: "My History", href: "/history", icon: History },
  { label: "Profile", href: "/profile", icon: UserCircle },
  { label: "Settings", href: "/settings", icon: Settings },
];

const TOOL_SUBNAV: NavItem[] = [
  { label: "Career Q&A", href: "/chat", icon: MessageSquareText },
  { label: "Resume Analyzer", href: "/resume", icon: FileSearch },
  { label: "Roadmap", href: "/roadmap", icon: Map },
  { label: "Cover Letter", href: "/cover-letter", icon: FileText },
];

const PAGE_TITLES: Record<string, string> = {
  "/dashboard": "Workspace",
  "/chat": "AI Career Q&A Chat",
  "/resume": "AI Resume Analyzer",
  "/roadmap": "Career Roadmap Generator",
  "/cover-letter": "Cover Letter Generator",
  "/history": "My History",
  "/profile": "User Profile",
  "/settings": "Settings & Privacy",
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleSignOut() {
    await fetch("/api/auth/signout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const pageTitle = PAGE_TITLES[pathname] ?? "AI Career Coach";

  const isNavActive = (item: NavItem) => {
    if (pathname === item.href) return true;
    if (item.matchPrefix) {
      return item.matchPrefix.some((prefix) => pathname.startsWith(prefix));
    }
    return false;
  };

  const SidebarContent = ({ isMobile = false }: { isMobile?: boolean }) => (
    <div className="flex h-full flex-col bg-card">
      {/* Brand header matching video style: AI CAREER / Build Awesome Skills */}
      <div
        className={cn(
          "flex h-16 items-center border-b border-border px-4",
          collapsed && !isMobile ? "justify-center px-2" : "justify-between"
        )}
      >
        <Link
          href="/dashboard"
          onClick={() => isMobile && setMobileOpen(false)}
          className="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-xs">
            <Briefcase className="h-4.5 w-4.5" aria-hidden="true" />
          </div>
          {(!collapsed || isMobile) && (
            <div className="leading-tight">
              <div className="text-sm font-bold tracking-tight text-foreground">
                AI <span className="text-primary">CAREER</span>
              </div>
              <div className="text-[11px] font-medium text-muted-foreground">
                Build Awesome Skills
              </div>
            </div>
          )}
        </Link>

        {isMobile && (
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </Button>
        )}
      </div>

      {/* Main Navigation */}
      <nav aria-label="Main navigation" className="flex-1 space-y-1 p-3">
        {PRIMARY_NAV.map((item) => {
          const Icon = item.icon;
          const active = isNavActive(item);
          return (
            <div key={item.label}>
              <Link
                href={item.href}
                onClick={() => isMobile && setMobileOpen(false)}
                title={collapsed && !isMobile ? item.label : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                  collapsed && !isMobile && "justify-center px-2"
                )}
              >
                <Icon className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
                {(!collapsed || isMobile) && <span>{item.label}</span>}
              </Link>

              {/* Show AI tool sub-links when expanded and inside AI Tools */}
              {item.label === "AI Tools" &&
                (!collapsed || isMobile) &&
                active && (
                  <div className="mt-1 ml-4 space-y-0.5 border-l border-border pl-3">
                    {TOOL_SUBNAV.map((sub) => {
                      const SubIcon = sub.icon;
                      const subActive = pathname === sub.href;
                      return (
                        <Link
                          key={sub.href}
                          href={sub.href}
                          onClick={() => isMobile && setMobileOpen(false)}
                          className={cn(
                            "flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                            subActive
                              ? "bg-primary/10 text-primary"
                              : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                          )}
                        >
                          <SubIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{sub.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                )}
            </div>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="border-t border-border p-3">
        {(!collapsed || isMobile) ? (
          <p className="px-2 text-[11px] text-muted-foreground">
            Private AI Career Workspace
          </p>
        ) : (
          <div className="flex justify-center">
            <span className="h-2 w-2 rounded-full bg-emerald-500" title="Workspace ready" />
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden shrink-0 border-r border-border transition-[width] duration-200 md:block",
          collapsed ? "w-16" : "w-64"
        )}
      >
        <div className="sticky top-0 h-screen">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-foreground/30 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] border-r border-border shadow-xl">
            <SidebarContent isMobile />
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-card/95 px-4 backdrop-blur-xs sm:px-6">
          <div className="flex items-center gap-3">
            {/* Mobile menu trigger */}
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </Button>

            {/* Desktop collapse toggle */}
            <Button
              variant="ghost"
              size="icon"
              className="hidden md:inline-flex"
              onClick={() => setCollapsed((prev) => !prev)}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4.5 w-4.5" />
              ) : (
                <PanelLeftClose className="h-4.5 w-4.5" />
              )}
            </Button>

            <h1 className="truncate text-base font-semibold tracking-tight sm:text-lg">
              {pageTitle}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <Link href="/profile">
              <Button variant="outline" size="sm" className="gap-2">
                <UserCircle className="h-4 w-4 text-primary" />
                <span className="hidden sm:inline">Profile</span>
              </Button>
            </Link>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleSignOut}
              aria-label="Sign out"
              className="gap-1.5 text-muted-foreground hover:text-foreground"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Sign out</span>
            </Button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
