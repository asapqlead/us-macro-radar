"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity, CalendarDays, ChartNoAxesCombined, FileText, LayoutDashboard,
  PanelLeftClose, Radar, Settings, X,
} from "lucide-react";
import { ModalDialog } from "./ModalDialog";
import { useSidebar } from "./SidebarContext";

const NAV_ITEMS = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Economic Calendar", href: "/calendar", icon: CalendarDays },
  { name: "Indicators", href: "/indicators", icon: Activity },
  { name: "Market Regime", href: "/regime", icon: ChartNoAxesCombined },
  { name: "Weekly Brief", href: "/brief", icon: FileText },
];

export function Sidebar() {
  const pathname = usePathname();
  const { isCollapsed, toggleSidebar, isMobileOpen, setMobileOpen, setSettingsOpen } = useSidebar();

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname, setMobileOpen]);

  useEffect(() => {
    if (!isMobileOpen) return;
    const desktop = window.matchMedia("(min-width: 768px)");
    const closeOnDesktop = () => { if (desktop.matches) setMobileOpen(false); };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, [isMobileOpen, setMobileOpen]);

  function content(mobile = false) {
    return (
      <div className="flex min-h-full select-none flex-col">
        <div className="flex h-16 items-center justify-between px-5">
          <Link href="/" className="brand flex items-center gap-2.5" onClick={() => setMobileOpen(false)}>
            <span className="brand-mark"><Radar size={24} /></span>
            US Macro Radar
          </Link>
          {mobile && <button aria-label="Close navigation" className="tool" onClick={() => setMobileOpen(false)}><X size={18} /></button>}
        </div>
        <nav aria-label="Main navigation" className="flex-1 space-y-1 px-3 pt-7">
          <p className="eyebrow mb-3 px-3">Workspace</p>
          {NAV_ITEMS.map(({ name, href, icon: Icon }) => (
            <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}
              onClick={() => setMobileOpen(false)} className="nav-item">
              <Icon size={18} /> {name}
            </Link>
          ))}
        </nav>
        <div className="mx-3 mt-6 space-y-1 border-t border-zinc-200 py-4 dark:border-zinc-800">
          <button className="nav-item" onClick={() => setSettingsOpen(true)}>
            <Settings size={18} /> Settings
          </button>
          {!mobile && (
            <button className="nav-item" onClick={toggleSidebar} title="Ctrl+B or ⌘B">
              <PanelLeftClose size={18} /> Collapse
              <kbd className="ml-auto rounded border border-current/20 px-1.5 py-0.5 text-[10px]">Ctrl B</kbd>
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <>
      <aside aria-label="Sidebar navigation" className="sidebar sticky top-0 z-30 hidden h-dvh w-58 shrink-0 overflow-y-auto md:block" hidden={isCollapsed}>
        {content()}
      </aside>
      {isMobileOpen && (
        <ModalDialog aria-label="Mobile navigation" onDismiss={() => setMobileOpen(false)}
          className="sidebar m-0 h-dvh max-h-dvh w-72 max-w-[90vw] overflow-y-auto p-0 text-foreground shadow-2xl backdrop:bg-black/50">
          {content(true)}
        </ModalDialog>
      )}
    </>
  );
}
