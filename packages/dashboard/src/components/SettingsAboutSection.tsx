import React, { useState } from "react";
import { Info, GitCommit, Calendar, Tag, Copy, Check, ExternalLink, ShieldCheck, FileText, Home, Smartphone, Globe } from "lucide-react";
import { SectionCard } from "./SectionCard";
import { BentoGrid, BentoItem } from "./common/BentoGrid";
import { APP_VERSION, COMMIT_HASH, BUILD_TIME, formatBuildDate, getFullVersionString } from "../version";
import { useLocale } from "../lib/i18n";
import { classNames } from "../lib/format";

export function SettingsAboutSection() {
  const { t } = useLocale();
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = (text: string, key: string) => {
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(text).then(() => {
        setCopiedKey(key);
        setTimeout(() => setCopiedKey(null), 2000);
      });
    }
  };

  const isStandalone = typeof window !== "undefined" && (
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );

  return (
    <BentoGrid>
      {/* 1. Hero Service Banner (lg=7) */}
      <BentoItem md={6} lg={7}>
        <div className="rounded-2xl border border-normal bg-elevated p-5 sm:p-6 shadow-xs flex flex-col justify-between gap-4">
          <div className="flex items-start gap-4">
            <img
              src="/logo.svg"
              alt="MyHome Logo"
              className="h-14 w-14 rounded-2xl shadow-md border border-normal shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl font-black text-strong tracking-tight">MY HOME</h2>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-primary-light text-primary tabular-nums">
                  v{APP_VERSION}
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-[11px] px-2 py-0.5 rounded-md bg-alternative text-neutral border border-normal">
                  <GitCommit size={12} />
                  {COMMIT_HASH}
                </span>
              </div>
              <p className="mt-2 text-xs text-neutral leading-relaxed">
                {t.aboutDescription || "국토교통부 실거래가 공개시스템 데이터를 기반으로 실거래 통계 집계, 시계열 추이 분석 및 조건별 알림을 제공하는 스마트 부동산 대시보드입니다."}
              </p>
            </div>
          </div>
          <div className="pt-3 border-t border-normal/50 text-[11px] text-assistive">
            © 2025-2026 MyHome. All rights reserved.
          </div>
        </div>
      </BentoItem>

      {/* 2. 실행 환경 & 데이터 소스 (lg=5) */}
      <BentoItem md={6} lg={5}>
        <SectionCard title={t.aboutEnvironment || "실행 환경"}>
          <div className="space-y-3">
            <div className="p-3.5 rounded-xl border border-normal bg-alternative/30 flex items-center gap-3">
              <div className={classNames(
                "h-9 w-9 rounded-xl flex items-center justify-center shrink-0",
                isStandalone ? "bg-signal-light text-signal" : "bg-primary-light text-primary"
              )}>
                {isStandalone ? <Smartphone size={18} /> : <Globe size={18} />}
              </div>
              <div className="min-w-0">
                <p className="text-[11px] text-neutral">{t.aboutPwaMode || "앱 실행 형태"}</p>
                <p className="text-xs font-bold text-strong mt-0.5">
                  {isStandalone
                    ? (t.aboutPwaStandalone || "독립 실행형 앱 (PWA)")
                    : (t.aboutPwaBrowser || "웹 브라우저")}
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl border border-normal bg-alternative/30 flex items-center gap-3">
              <div className="h-9 w-9 rounded-xl bg-primary-light text-primary flex items-center justify-center shrink-0">
                <Info size={18} />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] text-neutral">{t.aboutSystemInfo || "데이터 소스"}</p>
                <p className="text-xs font-bold text-strong mt-0.5 truncate">
                  {t.sourceNote || "국토교통부 실거래가 공개시스템"}
                </p>
              </div>
            </div>
          </div>
        </SectionCard>
      </BentoItem>

      {/* 3. 버전 & 빌드 정보 (lg=7) */}
      <BentoItem md={6} lg={7}>
        <SectionCard
          title={t.aboutTitle || "버전 및 빌드 정보"}
          right={
            <button
              type="button"
              onClick={() => handleCopy(getFullVersionString(), "full")}
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-lg border border-normal bg-alternative hover:bg-normal text-neutral hover:text-strong transition-colors cursor-pointer"
            >
              {copiedKey === "full" ? (
                <>
                  <Check size={13} className="text-signal" />
                  <span className="text-signal">{t.aboutCopied || "복사됨"}</span>
                </>
              ) : (
                <>
                  <Copy size={13} />
                  <span>{t.aboutCopy || "버전 정보 복사"}</span>
                </>
              )}
            </button>
          }
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-xl border border-normal bg-alternative/30 flex flex-col justify-between">
              <span className="text-[11px] text-neutral font-medium flex items-center gap-1.5 mb-2">
                <Tag size={13} />
                {t.aboutVersion || "애플리케이션 버전"}
              </span>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-base font-bold text-strong font-mono tabular-nums">v{APP_VERSION}</span>
                <button
                  type="button"
                  onClick={() => handleCopy(`v${APP_VERSION}`, "version")}
                  className="text-neutral hover:text-strong p-1 rounded hover:bg-alternative transition-colors cursor-pointer"
                  title={t.aboutCopy || "복사"}
                >
                  {copiedKey === "version" ? <Check size={13} className="text-signal" /> : <Copy size={13} />}
                </button>
              </div>
            </div>

            <div className="p-3.5 rounded-xl border border-normal bg-alternative/30 flex flex-col justify-between min-w-0">
              <span className="text-[11px] text-neutral font-medium flex items-center gap-1.5 mb-2">
                <GitCommit size={13} />
                {t.aboutCommit || "커밋 해시"}
              </span>
              <div className="flex items-baseline justify-between min-w-0 gap-2">
                <span className="text-sm font-bold text-strong font-mono truncate min-w-0" title={COMMIT_HASH}>
                  {COMMIT_HASH}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy(COMMIT_HASH, "commit")}
                  className="text-neutral hover:text-strong p-1 rounded hover:bg-alternative transition-colors shrink-0 cursor-pointer"
                  title={t.aboutCopy || "복사"}
                >
                  {copiedKey === "commit" ? <Check size={13} className="text-signal" /> : <Copy size={13} />}
                </button>
              </div>
            </div>

            <div className="p-3.5 rounded-xl border border-normal bg-alternative/30 flex flex-col justify-between min-w-0">
              <span className="text-[11px] text-neutral font-medium flex items-center gap-1.5 mb-2">
                <Calendar size={13} />
                {t.aboutBuildDate || "빌드 일시"}
              </span>
              <div className="flex items-baseline justify-between min-w-0 gap-2">
                <span className="text-xs font-bold text-strong font-mono truncate min-w-0 tabular-nums">
                  {formatBuildDate(BUILD_TIME)}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy(formatBuildDate(BUILD_TIME), "buildTime")}
                  className="text-neutral hover:text-strong p-1 rounded hover:bg-alternative transition-colors shrink-0 cursor-pointer"
                  title={t.aboutCopy || "복사"}
                >
                  {copiedKey === "buildTime" ? <Check size={13} className="text-signal" /> : <Copy size={13} />}
                </button>
              </div>
            </div>
          </div>
        </SectionCard>
      </BentoItem>

      {/* 4. 법적 고지 & 바로가기 (lg=5) */}
      <BentoItem md={6} lg={5}>
        <SectionCard title={t.aboutLinks || "바로가기"}>
          <div className="space-y-2.5">
            <a
              href="/"
              className="flex items-center justify-between p-3 rounded-xl border border-normal bg-alternative/20 hover:bg-alternative/60 hover:border-primary/40 transition-colors text-strong font-medium text-xs group"
            >
              <span className="flex items-center gap-2">
                <Home size={15} className="text-neutral group-hover:text-primary transition-colors" />
                <span>{t.aboutHomepage || "홈페이지 (소개)"}</span>
              </span>
              <ExternalLink size={13} className="text-assistive group-hover:text-primary transition-colors" />
            </a>

            <a
              href="/privacy"
              className="flex items-center justify-between p-3 rounded-xl border border-normal bg-alternative/20 hover:bg-alternative/60 hover:border-primary/40 transition-colors text-strong font-medium text-xs group"
            >
              <span className="flex items-center gap-2">
                <ShieldCheck size={15} className="text-neutral group-hover:text-primary transition-colors" />
                <span>{t.aboutPrivacy || "개인정보처리방침"}</span>
              </span>
              <ExternalLink size={13} className="text-assistive group-hover:text-primary transition-colors" />
            </a>

            <a
              href="/terms"
              className="flex items-center justify-between p-3 rounded-xl border border-normal bg-alternative/20 hover:bg-alternative/60 hover:border-primary/40 transition-colors text-strong font-medium text-xs group"
            >
              <span className="flex items-center gap-2">
                <FileText size={15} className="text-neutral group-hover:text-primary transition-colors" />
                <span>{t.aboutTerms || "이용약관"}</span>
              </span>
              <ExternalLink size={13} className="text-assistive group-hover:text-primary transition-colors" />
            </a>
          </div>
        </SectionCard>
      </BentoItem>
    </BentoGrid>
  );
}
