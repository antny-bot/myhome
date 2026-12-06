import React, { useState } from "react";
import { Settings, ShieldAlert, Sliders, Globe, Bot, Info } from "lucide-react";
import { PageHeader } from "../components/PageHeader";
import { ResponsiveTabs, type TabItem } from "../components/common/ResponsiveTabs";
import type { DashboardState } from "../types";
import { useLocale } from "../lib/i18n";
import { SettingsMcpSection } from "../components/SettingsMcpSection";
import { SettingsAccountSection } from "../components/SettingsAccountSection";
import { SettingsGeneralSection } from "../components/SettingsGeneralSection";
import { SettingsNotificationSection } from "../components/SettingsNotificationSection";
import { SettingsAboutSection } from "../components/SettingsAboutSection";

type SettingsTab = "api" | "display" | "account" | "mcp" | "about";

interface SettingsPageProps {
  state: DashboardState | undefined;
  onChanged?: () => void;
  isAdmin?: boolean;
  userEmail?: string;
}

export function SettingsPage({ state, onChanged, isAdmin = false, userEmail }: SettingsPageProps) {
  const { t, locale } = useLocale();
  const [activeTab, setActiveTab] = useState<SettingsTab>("api");

  const tabs: TabItem<SettingsTab>[] = [
    { id: "api", label: t.settingsTabApi || "외부 API 연동 설정", icon: Globe },
    { id: "display", label: t.settingsTabDisplay || "화면 표시 설정", icon: Sliders },
    { id: "account", label: t.settingsTabAccount || "계정 설정", icon: ShieldAlert },
    { id: "mcp", label: t.mcpTabTitle || "MCP 연동", icon: Bot },
    { id: "about", label: t.settingsTabAbout || "서비스 정보", icon: Info },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader title={t.navSettings || "환경 설정"} icon={Settings} />

      {/* Responsive 2-mode Tab Strip */}
      <ResponsiveTabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

      {/* Tab Contents */}
      {activeTab === "account" && (
        <SettingsAccountSection userEmail={userEmail} isAdmin={isAdmin} onChanged={onChanged} />
      )}

      {activeTab === "api" && (
        <SettingsNotificationSection
          state={state}
          isAdmin={isAdmin}
          onChanged={onChanged}
          locale={locale}
        />
      )}

      {activeTab === "display" && <SettingsGeneralSection />}

      {activeTab === "mcp" && (
        <SettingsMcpSection t={t as any} userEmail={userEmail} />
      )}

      {activeTab === "about" && <SettingsAboutSection />}
    </div>
  );
}
