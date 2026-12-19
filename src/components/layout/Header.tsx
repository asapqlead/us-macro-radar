"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { Moon, PanelLeft, Radar, RefreshCw, Settings, Sun } from "lucide-react";
import { useTheme } from "@/components/providers/ThemeProvider";
import { useSidebar } from "@/components/layout/SidebarContext";

interface HeaderProps {
  isMock: boolean | undefined;
  isLoading: boolean;
  sampleLabel?: "Sample indicators" | "Sample calendar" | "Sample brief";
  lastUpdated?: string;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

const ROUTE_LABELS: Record<string, string> = {
  "/": "Dashboard",
  "/calendar": "Economic Calendar",
  "/indicators": "Indicators",
  "/regime": "Market Regime",
  "/brief": "Weekly Brief",
};

export function Header({
  isMock, isLoading, sampleLabel = "Sample indicators", lastUpdated, onRefresh, isRefreshing,
}: HeaderProps) {
  const pathname = usePathname();
  const { resolvedTheme, toggleTheme } = useTheme();
  const { isCollapsed, toggleSidebar, toggleMobile, setSettingsOpen } = useSidebar();
  const themeLabel = resolvedTheme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode";
  const source = isMock === true ? sampleLabel : isMock === false ? "Live FRED"
    : isLoading ? "Loading data…" : "Source unavailable";

  return (
    <header className="topbar sticky top-0 z-40 select-none backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-2 px-3 sm:h-16 sm:gap-4 sm:px-6 lg:px-8">
        <button className="tool" aria-label="Toggle navigation" title="Toggle navigation"
          onClick={() => window.innerWidth < 768 ? toggleMobile() : toggleSidebar()}>
          <PanelLeft size={18} />
        </button>
        <div className="hidden h-5 w-px bg-zinc-200 sm:block dark:bg-zinc-800" />
        {isCollapsed && <Radar size={21} className="hidden text-blue-500 md:block" />}
        <div className="flex min-w-0 flex-1 flex-col sm:flex-row sm:items-center md:max-lg:flex-col md:max-lg:items-start">
          <span className="truncate text-sm font-semibold tracking-tight sm:text-lg">{ROUTE_LABELS[pathname] ?? "Dashboard"}</span>
          <span className="text-[11px] text-zinc-600 sm:ml-auto sm:text-xs md:max-lg:ml-0 dark:text-zinc-400" role="status">{source}</span>
        </div>
        <div className="flex items-center gap-1 sm:gap-2">
          {lastUpdated && (
            <time dateTime={lastUpdated} className="mr-3 hidden text-xs text-zinc-600 xl:inline dark:text-zinc-400">
              Updated {new Date(lastUpdated).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </time>
          )}
          <button onClick={toggleTheme} title={themeLabel} aria-label={themeLabel} className="tool theme-toggle">
            {resolvedTheme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button onClick={() => setSettingsOpen(true)} title="Terminal Settings" aria-label="Terminal Settings" className="tool">
            <Settings size={18} />
          </button>
          {onRefresh && (
            <button onClick={onRefresh} disabled={isRefreshing} title="Refresh Macro Data" aria-label="Refresh Macro Data"
              className="tool refresh sm:ml-2">
              <RefreshCw size={15} className={isRefreshing ? "motion-safe:animate-spin" : ""} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
