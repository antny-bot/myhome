import React, { useState, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { Home, Map, BarChart3, Bell, ShieldCheck, Settings } from "lucide-react";
import { classNames } from "../lib/format";
import { useBreakpoint } from "../useBreakpoint";
import { useTheme } from "../useTheme";
import { useLocale } from "../lib/i18n";
import {
  type View,
  type NavItemMeta,
  readCollapsedStored,
  readCollapsedInitial,
  writeCollapsed,
  readDefaultPage,
  writeDefaultPage,
  normalizeView,
} from "./layout/types";
import { SidebarNav } from "./layout/SidebarNav";
import { TopHeaderBar } from "./layout/TopHeaderBar";
import { AllMenuDrawer, MobileBottomNav } from "./layout/MobileNavDrawer";
import { PWAInstallBanner } from "./common/PWAInstallBanner";

// 하위 호환성을 위해 타입 및 함수 re-export
export { type View, normalizeView };

interface LayoutProps {
  view: View;
  onNavigate: (view: View) => void;
  onLogout?: () => void;
  isAdmin?: boolean;
  userEmail?: string;
  children: React.ReactNode;
}

export function Layout({
  view,
  onNavigate,
  onLogout,
  isAdmin = false,
  userEmail,
  children,
}: LayoutProps) {
  const { t } = useLocale();
  const { isMobile, isTablet } = useBreakpoint();
  const { theme, setTheme } = useTheme();

  const [collapsed, setCollapsed] = useState(readCollapsedInitial);
  // 태블릿 구간은 본문 폭 확보를 위해 기본 접힘. 데스크톱에서 펼친 상태가
  // 저장돼 있어도 태블릿 본문을 좁히지 않고, 태블릿에서 직접 펼친 경우만 존중한다.
  const [tabletExpanded, setTabletExpanded] = useState(false);
  const effectiveCollapsed = isTablet ? !tabletExpanded : collapsed;
  const [showDrawer, setShowDrawer] = useState(false);
  const [defaultPage, setDefaultPage] = useState<string | null>(readDefaultPage);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const syncCollapsedByViewport = () => {
      if (readCollapsedStored() !== null) return;
      if (window.innerWidth >= 768 && window.innerWidth < 1024) {
        setCollapsed(true);
      } else if (window.innerWidth >= 1024) {
        setCollapsed(false);
      }
    };
    window.addEventListener("resize", syncCollapsedByViewport);
    return () => window.removeEventListener("resize", syncCollapsedByViewport);
  }, []);

  const handleToggleCollapsed = () => {
    if (isTablet) {
      setTabletExpanded((prev) => !prev);
      return;
    }
    setCollapsed((prev) => {
      const next = !prev;
      writeCollapsed(next);
      return next;
    });
  };

  const handleDefaultChange = (v: View | null) => {
    writeDefaultPage(v);
    setDefaultPage(v);
  };

  const normalizedCurrentView = normalizeView(view);

  // 5대 핵심 메뉴 정의
  const navItems: NavItemMeta[] = useMemo(
    () => [
      { key: "dashboard", label: t.navDashboard || "대시보드", compactLabel: t.navDashboard || "대시보드", adminOnly: false, Icon: Home },
      { key: "map", label: t.navRegionMap || "지도 탐색", compactLabel: t.navRegionMap || "지도", adminOnly: false, Icon: Map },
      { key: "analytics", label: t.navAnalytics || "실거래 분석", compactLabel: t.navAnalytics || "분석", adminOnly: false, Icon: BarChart3 },
      { key: "alerts", label: t.navRules || "알림 및 관심", compactLabel: t.navRules || "알림", adminOnly: false, Icon: Bell },
      { key: "admin", label: t.navAdmin || "관리자 센터", compactLabel: t.navAdminCompact || "관리", adminOnly: true, Icon: ShieldCheck },
      { key: "settings", label: t.navSettings || "환경 설정", compactLabel: t.navSettings || "설정", adminOnly: false, Icon: Settings },
    ],
    [t]
  );

  // 데스크톱 사이드바 메뉴 (설정 제외)
  const sidebarItems = useMemo(
    () => navItems.filter((item) => item.key !== "settings" && (!item.adminOnly || isAdmin)),
    [navItems, isAdmin]
  );

  // 모바일 하단 탭바 아이템 (4개 + 전체 메뉴 = 총 5탭 고정)
  const mobileBottomItems = useMemo<NavItemMeta[]>(
    () => [
      { key: "dashboard", label: t.navDashboard || "대시보드", compactLabel: t.navDashboard || "대시보드", adminOnly: false, Icon: Home },
      { key: "map", label: t.navRegionMap || "지도", compactLabel: t.navRegionMap || "지도", adminOnly: false, Icon: Map },
      { key: "analytics", label: t.navAnalytics || "분석", compactLabel: t.navAnalytics || "분석", adminOnly: false, Icon: BarChart3 },
      { key: "alerts", label: t.navRules || "알림", compactLabel: t.navRules || "알림", adminOnly: false, Icon: Bell },
    ],
    [t]
  );

  return (
    <div
      className={classNames(
        "font-app-ui min-h-dvh bg-normal flex text-strong",
        // 지도 화면은 뷰포트 높이를 고정해 본문이 하단까지 차게 한다
        normalizedCurrentView === "map" && "h-dvh overflow-hidden"
      )}
    >
      {/**
       * 전역 레이어 계층 (docs/plans/14_UI_POLISH_AND_CHART_UNIFICATION_PLAN.md)
       * - z-10: 지도/차트 내부 오버레이·컨트롤
       * - z-20: 모바일 바텀시트 백드롭
       * - z-30: sticky 사이드바·상단 헤더·모바일 바텀시트/탭바
       * - z-40: Portal 팝오버·드롭다운
       * - z-50 / z-[55]: 모달·드로어 (백드롭 / 본문)
       */}
      {/* Desktop Sidebar (md+) */}
      {!isMobile && (
        <SidebarNav
          collapsed={effectiveCollapsed}
          onToggleCollapsed={handleToggleCollapsed}
          items={sidebarItems}
          currentView={normalizedCurrentView}
          onNavigate={onNavigate}
          onLogout={onLogout}
          userEmail={userEmail}
          theme={theme}
          setTheme={setTheme}
          t={t}
        />
      )}

      {/* Main Content Column — 사이드바(z-30) 아래 레이어로 고정 */}
      <div className="relative z-0 flex-1 flex flex-col min-w-0">
        {/* Mobile Top Header (md hidden) */}
        {isMobile && (
          <TopHeaderBar
            onNavigate={onNavigate}
            onLogout={onLogout}
            theme={theme}
            setTheme={setTheme}
            t={t}
          />
        )}

        {/* Content Body */}
        <main
          className={classNames(
            "flex-1 max-w-screen-xl w-full mx-auto transition-all",
            normalizedCurrentView === "map"
              ? "flex flex-col min-h-0 px-2 pt-2 pb-16 md:px-3 md:py-3 md:pb-4"
              : "px-3 pt-3 pb-24 md:px-3 md:pt-3 md:pb-4 lg:px-4 lg:pt-4 lg:pb-6"
          )}
        >
          <div
            key={normalizedCurrentView}
            className={classNames(
              "animate-fade-in-up",
              normalizedCurrentView === "map" && "flex-1 min-h-0 flex flex-col"
            )}
          >
            {children}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation (md hidden) */}
      {isMobile && (
        <MobileBottomNav
          items={mobileBottomItems}
          currentView={normalizedCurrentView}
          onNavigate={onNavigate}
          onOpenDrawer={() => setShowDrawer(true)}
          allMenuLabel={t.allMenu || "전체"}
        />
      )}

      {/* Mobile Drawer (md hidden) */}
      {isMobile &&
        showDrawer &&
        createPortal(
          <AllMenuDrawer
            isAdmin={isAdmin}
            items={navItems}
            defaultPage={defaultPage}
            onDefaultChange={handleDefaultChange}
            onNavigate={onNavigate}
            onClose={() => setShowDrawer(false)}
          />,
          document.body
        )}

      {/* PWA Standalone Install Banner */}
      <PWAInstallBanner />
    </div>
  );
}

export default Layout;
