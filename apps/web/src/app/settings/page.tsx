"use client";

import * as React from "react";
import { useAppState } from "@/components/providers/app-state-provider";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BackendStatusCard } from "@/components/backend-status-card";
import { QUALITY_STORAGE_KEY, type QualityMode } from "@/lib/quality-profile";

const THEME_KEY = "thomu_ui_theme";
const ACCENT_KEY = "thomu_ui_accent";

export default function SettingsPage() {
  const {
    activeWorkspace,
    setActiveWorkspace,
    sidebarCollapsed,
    setSidebarCollapsed,
  } = useAppState();

  const [theme, setTheme] = React.useState<"dark" | "light">("dark");
  const [accent, setAccent] = React.useState<"cyan" | "teal" | "gold">("cyan");
  const [qualityMode, setQualityMode] = React.useState<QualityMode>("auto");

  React.useEffect(() => {
    try {
      const savedTheme = window.localStorage.getItem(THEME_KEY);
      const savedAccent = window.localStorage.getItem(ACCENT_KEY);
      const savedQ = window.localStorage.getItem(QUALITY_STORAGE_KEY) as QualityMode | null;
      if (savedTheme === "light" || savedTheme === "dark") setTheme(savedTheme);
      if (savedAccent === "cyan" || savedAccent === "teal" || savedAccent === "gold") {
        setAccent(savedAccent);
      }
      if (savedQ) setQualityMode(savedQ);
    } catch {
      // ignore storage errors
    }
  }, []);

  const applyTheme = (next: "dark" | "light") => {
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try {
      window.localStorage.setItem(THEME_KEY, next);
    } catch {
      // ignore
    }
  };

  const applyAccent = (next: "cyan" | "teal" | "gold") => {
    setAccent(next);
    document.documentElement.dataset.accent = next;
    try {
      window.localStorage.setItem(ACCENT_KEY, next);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings & Appearance"
        description="Configure theme, accent color, workspace defaults, and inspect live API health."
        maturity="active"
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Theme Mode (Dark / Light)</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-2">
            <Button
              variant={theme === "dark" ? "primary" : "outline"}
              size="sm"
              onClick={() => applyTheme("dark")}
            >
              Dark Mode (Default)
            </Button>
            <Button
              variant={theme === "light" ? "primary" : "outline"}
              size="sm"
              onClick={() => applyTheme("light")}
            >
              Light Mode
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Interface Accent Color</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-2">
            <Button
              variant={accent === "cyan" ? "primary" : "outline"}
              size="sm"
              onClick={() => applyAccent("cyan")}
            >
              Electric Cyan
            </Button>
            <Button
              variant={accent === "teal" ? "primary" : "outline"}
              size="sm"
              onClick={() => applyAccent("teal")}
            >
              Teal Signal
            </Button>
            <Button
              variant={accent === "gold" ? "gold" : "outline"}
              size="sm"
              onClick={() => applyAccent("gold")}
            >
              Executive Gold
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Default Workspace View</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-2">
            <Button
              variant={activeWorkspace === "personal" ? "primary" : "outline"}
              size="sm"
              onClick={() => setActiveWorkspace("personal")}
            >
              Personal Workspace
            </Button>
            <Button
              variant={activeWorkspace === "business" ? "gold" : "outline"}
              size="sm"
              onClick={() => setActiveWorkspace("business")}
            >
              Business Workspace
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Desktop Sidebar Layout</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-2">
            <Button
              variant={!sidebarCollapsed ? "primary" : "outline"}
              size="sm"
              onClick={() => setSidebarCollapsed(false)}
            >
              Expanded (Icons + Labels)
            </Button>
            <Button
              variant={sidebarCollapsed ? "primary" : "outline"}
              size="sm"
              onClick={() => setSidebarCollapsed(true)}
            >
              Collapsed (Icon Rail)
            </Button>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>3D Graphics Quality Profile</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-2">
            {(
              [
                ["auto", "Auto (Device-Aware)"],
                ["immersive", "Full Immersive"],
                ["balanced", "Balanced"],
                ["lightweight", "Lightweight (Mobile)"],
                ["reduced", "Reduced Motion"],
                ["static", "Static 2D Fallback"],
              ] as const
            ).map(([key, label]) => (
              <Button
                key={key}
                variant={qualityMode === key ? "primary" : "outline"}
                size="sm"
                onClick={() => {
                  setQualityMode(key);
                  try {
                    window.localStorage.setItem(QUALITY_STORAGE_KEY, key);
                  } catch {
                    // ignore
                  }
                }}
              >
                {label}
              </Button>
            ))}
          </CardContent>
        </Card>
      </div>

      <BackendStatusCard />
    </div>
  );
}
