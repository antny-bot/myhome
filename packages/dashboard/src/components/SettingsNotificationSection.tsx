import React, { useState, useEffect } from "react";
import { Database, ShieldAlert, CheckCircle, Save, Building2, HelpCircle, Settings } from "lucide-react";
import { SectionCard } from "./SectionCard";
import { BentoGrid, BentoItem } from "./common/BentoGrid";
import { ResponsiveModal } from "./ui/ResponsiveModal";
import { Button } from "./ui/Button";
import { CardListSkeleton } from "./ui/Skeleton";
import { classNames } from "../lib/format";
import type { DashboardState } from "../types";
import { APP_VERSION, COMMIT_HASH, BUILD_TIME, formatBuildDate } from "../version";
import { loadSystemConfig, saveSystemConfig, loadUserConfig, saveUserConfig } from "../api";
import { copy } from "../locales/ko";
import { TelegramGuideModal } from "./TelegramGuideModal";

interface SettingsNotificationSectionProps {
  state?: DashboardState;
  isAdmin?: boolean;
  onChanged?: () => void;
  locale?: "ko" | "en";
}

export function SettingsNotificationSection({
  state,
  isAdmin = false,
  onChanged,
  locale = "ko",
}: SettingsNotificationSectionProps) {
  const t = copy[locale as keyof typeof copy] || copy.ko;
  const isEn = locale === "en";

  const [isTelegramGuideOpen, setIsTelegramGuideOpen] = useState(false);
  const [isSystemKeysModalOpen, setIsSystemKeysModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingSystem, setSavingSystem] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // 개인 설정 폼 필드
  const [telegramBotToken, setTelegramBotToken] = useState("");
  const [telegramChatId, setTelegramChatId] = useState("");
  const [geminiApiKey, setGeminiApiKey] = useState("");

  // 관리자 전역 시스템 인프라 API 키 8종
  const [kakaoRestApiKey, setKakaoRestApiKey] = useState("");
  const [kakaoJavascriptKey, setKakaoJavascriptKey] = useState("");
  const [kakaoNativeAppKey, setKakaoNativeAppKey] = useState("");
  const [jusoConfmKey, setJusoConfmKey] = useState("");
  const [dataGoKrApiKey, setDataGoKrApiKey] = useState("");
  const [googleClientId, setGoogleClientId] = useState("");
  const [googleClientSecret, setGoogleClientSecret] = useState("");
  const [googleRedirectUri, setGoogleRedirectUri] = useState("");

  const fetchConfig = async () => {
    setLoading(true);
    try {
      const [systemData, userData] = await Promise.all([loadSystemConfig(), loadUserConfig()]);
      setTelegramBotToken(userData.telegramBotToken || "");
      setTelegramChatId(userData.telegramChatId || "");
      setKakaoRestApiKey(userData.kakaoRestApiKey || "");
      setGeminiApiKey((userData as any).geminiApiKey || "");

      setKakaoJavascriptKey(systemData.kakaoJavascriptKey || "");
      setKakaoNativeAppKey(systemData.kakaoNativeAppKey || "");
      setJusoConfmKey(systemData.jusoConfmKey || "");
      setDataGoKrApiKey(systemData.dataGoKrApiKey || "");
      setGoogleClientId(systemData.googleClientId || "");
      setGoogleClientSecret(systemData.googleClientSecret || "");
      setGoogleRedirectUri(systemData.googleRedirectUri || "");
    } catch (err: any) {
      console.error("Failed to load config:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchConfig();
  }, []);

  const handleSavePersonal = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccessMsg("");
    setErrorMsg("");
    try {
      await saveUserConfig({
        telegramBotToken,
        telegramChatId,
        kakaoRestApiKey,
        geminiApiKey: geminiApiKey || null,
      } as any);
      setSuccessMsg(isEn ? "Personal settings saved." : "개인 연동 설정이 성공적으로 저장되었습니다.");
      setTimeout(() => setSuccessMsg(""), 3000);
      if (onChanged) onChanged();
    } catch (err: any) {
      setErrorMsg(err.message || "설정 저장 실패");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSystemKeys = async () => {
    if (!isAdmin) return;
    setSavingSystem(true);
    setSuccessMsg("");
    setErrorMsg("");
    try {
      await Promise.all([
        saveUserConfig({
          telegramBotToken,
          telegramChatId,
          kakaoRestApiKey,
          geminiApiKey: geminiApiKey || null,
        } as any),
        saveSystemConfig({
          kakaoJavascriptKey,
          kakaoNativeAppKey,
          jusoConfmKey,
          dataGoKrApiKey,
          googleClientId,
          googleClientSecret,
          googleRedirectUri,
        }),
      ]);
      setIsSystemKeysModalOpen(false);
      setSuccessMsg(isEn ? "System API keys saved." : "시스템 인프라 API 키가 저장 및 적용되었습니다.");
      setTimeout(() => setSuccessMsg(""), 3000);
      if (onChanged) onChanged();
    } catch (err: any) {
      setErrorMsg(err.message || "시스템 키 저장 실패");
    } finally {
      setSavingSystem(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 상단 관리자 시스템 인프라 연동 현황 요약 카드 */}
      {isAdmin && (
        <SectionCard
          title={t.systemStatusTitle}
          right={
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setIsSystemKeysModalOpen(true)}
            >
              <Settings size={13} />
              <span>{isEn ? "System API Keys" : "시스템 API 키 설정"}</span>
            </Button>
          }
        >
          <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-y-4 gap-x-4">
            <div className="space-y-1">
              <p className="text-[11px] font-bold text-neutral uppercase">데이터 소스</p>
              <p className="text-xs font-bold text-strong">PlayMCP</p>
            </div>
            <div className="space-y-1">
              <p className="text-[11px] font-bold text-neutral uppercase">공공데이터 실거래 API</p>
              <p className={classNames("text-xs font-bold", state?.config.dataGoKrConfigured ? "text-signal" : "text-warn")}>
                {state?.config.dataGoKrConfigured ? "활성 (data.go.kr)" : "미설정 (수집 제한)"}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-[11px] font-bold text-neutral uppercase">텔레그램 알림</p>
              <p className={classNames("text-xs font-bold", state?.config.telegramConfigured ? "text-signal" : "text-warn")}>
                {state?.config.telegramConfigured ? "활성" : "점검 필요"}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-[11px] font-bold text-neutral uppercase">카카오 REST API</p>
              <p className={classNames("text-xs font-bold", state?.config.kakaoConfigured ? "text-signal" : "text-neutral")}>
                {state?.config.kakaoConfigured ? "활성 (검색)" : "미설정"}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-[11px] font-bold text-neutral uppercase">카카오 JS API</p>
              <p className={classNames("text-xs font-bold", state?.config.kakaoJavascriptConfigured ? "text-signal" : "text-neutral")}>
                {state?.config.kakaoJavascriptConfigured ? "활성 (지도)" : "미설정"}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-[11px] font-bold text-neutral uppercase">카카오 Native API</p>
              <p className={classNames("text-xs font-bold", state?.config.kakaoNativeAppConfigured ? "text-signal" : "text-neutral")}>
                {state?.config.kakaoNativeAppConfigured ? "활성" : "미설정"}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-[11px] font-bold text-neutral uppercase">도로명주소 API</p>
              <p className={classNames("text-xs font-bold", state?.config.jusoConfigured ? "text-signal" : "text-neutral")}>
                {state?.config.jusoConfigured ? "활성 (juso.go.kr)" : "미설정"}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-[11px] font-bold text-neutral uppercase">현재 버전</p>
              <p className="text-xs font-bold text-strong flex items-center gap-1.5 flex-wrap tabular-nums">
                <span>v{APP_VERSION}</span>
                <span
                  className="text-[10px] font-mono font-normal text-neutral bg-alternative px-1.5 py-0.5 rounded border border-normal"
                  title={`빌드 일시: ${formatBuildDate(BUILD_TIME)}`}
                >
                  {COMMIT_HASH}
                </span>
              </p>
            </div>
          </div>
          <p className="text-[11px] text-assistive mt-4">
            * 주소 검색 시 <strong>카카오 Local(REST) API</strong>가 우선 사용되며, 미설정 시{" "}
            <strong>행안부 도로명주소 API</strong>로 자동 전환됩니다.
          </p>
        </SectionCard>
      )}

      {successMsg && (
        <div className="flex items-center gap-2 bg-signal-light border border-signal/30 text-signal text-xs px-4 py-3 rounded-xl">
          <CheckCircle size={14} />
          <span>{successMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="flex items-center gap-2 bg-warn-light border border-warn/30 text-warn text-xs px-4 py-3 rounded-xl">
          <ShieldAlert size={14} />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* 개인 연동 설정 (텔레그램 + Gemini API) 2열 Bento */}
      {loading ? (
        <CardListSkeleton count={2} />
      ) : (
        <form onSubmit={handleSavePersonal} className="space-y-4">
          <BentoGrid>
            <BentoItem md={3} lg={6}>
              <div className="rounded-2xl border border-normal bg-elevated p-5 shadow-xs flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-normal/60">
                    <h3 className="text-sm font-bold text-strong">
                      📬 텔레그램 알림 채널 (개인 설정)
                    </h3>
                    <button
                      type="button"
                      onClick={() => setIsTelegramGuideOpen(true)}
                      className="shrink-0 whitespace-nowrap text-[11px] text-primary hover:underline font-semibold flex items-center gap-1 bg-primary-light px-2.5 py-1 rounded-lg cursor-pointer"
                    >
                      <HelpCircle size={12} />
                      <span>설정 가이드</span>
                    </button>
                  </div>
                  <p className="text-[11px] text-neutral mt-2">
                    아파트 실거래가 기준 조건 충족 시 실시간 텔레그램 메신저 알림을 전달하는 키입니다.
                  </p>

                  <div className="space-y-3 mt-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-semibold text-neutral">텔레그램 봇 토큰 (Bot Token)</label>
                      <input
                        type="password"
                        value={telegramBotToken}
                        onChange={(e) => setTelegramBotToken(e.target.value)}
                        placeholder="텔레그램 봇 API 토큰 입력"
                        className="w-full bg-normal border border-normal rounded-lg px-3 py-2 text-xs text-strong placeholder-assistive focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-semibold text-neutral">텔레그램 대화방 ID (Chat ID)</label>
                      <input
                        type="text"
                        value={telegramChatId}
                        onChange={(e) => setTelegramChatId(e.target.value)}
                        placeholder="알림을 수신할 Chat ID 입력 (예: -100...)"
                        className="w-full bg-normal border border-normal rounded-lg px-3 py-2 text-xs text-strong placeholder-assistive focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                    </div>
                  </div>
                </div>

                <p className="text-[11px] text-assistive pt-2 border-t border-normal/50">
                  *{" "}
                  <a href="https://t.me/BotFather" target="_blank" rel="noreferrer" className="text-primary hover:underline font-semibold">
                    @BotFather
                  </a>
                  로 봇을 생성하고{" "}
                  <a href="https://t.me/getidsbot" target="_blank" rel="noreferrer" className="text-primary hover:underline font-semibold">
                    @getidsbot
                  </a>{" "}
                  등으로 Chat ID를 확인합니다.
                </p>
              </div>
            </BentoItem>

            <BentoItem md={3} lg={6}>
              <div className="rounded-2xl border border-normal bg-elevated p-5 shadow-xs flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-normal/60">
                    <h3 className="text-sm font-bold text-strong">
                      💡 Gemini API 설정 (개인 설정)
                    </h3>
                  </div>
                  <p className="text-[11px] text-neutral mt-2">
                    AI 인사이트 리포트 생성에 사용되는 개인 Gemini API 인증키입니다. 미설정 시 기본 시스템 API 키를
                    사용합니다.
                  </p>

                  <div className="flex flex-col gap-1.5 mt-4">
                    <label className="text-xs font-semibold text-neutral">Gemini API 키 (Gemini API Key)</label>
                    <input
                      type="password"
                      value={geminiApiKey}
                      onChange={(e) => setGeminiApiKey(e.target.value)}
                      placeholder="Google Gemini API Key 입력"
                      className="w-full bg-normal border border-normal rounded-lg px-3 py-2 text-xs text-strong placeholder-assistive focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                </div>

                <p className="text-[11px] text-assistive pt-2 border-t border-normal/50">
                  *{" "}
                  <a href="https://aistudio.google.com/" target="_blank" rel="noreferrer" className="text-primary hover:underline font-semibold">
                    Google AI Studio
                  </a>
                  에서 API 키를 발급받을 수 있습니다.
                </p>
              </div>
            </BentoItem>
          </BentoGrid>

          <div className="flex justify-end">
            <Button type="submit" size="sm" loading={saving} disabled={saving}>
              <Save size={14} />
              <span>{saving ? "저장 중..." : "개인 설정 저장"}</span>
            </Button>
          </div>
        </form>
      )}

      {/* 관리자 전용 전역 시스템 인프라 API 키 8종 모달 */}
      {isAdmin && (
        <ResponsiveModal
          isOpen={isSystemKeysModalOpen}
          onClose={() => setIsSystemKeysModalOpen(false)}
          size="xl"
          title={
            <span className="inline-flex items-center gap-2">
              <Database size={17} className="text-primary" />
              <span>{isEn ? "System Infrastructure API Keys" : "시스템 전역 인프라 API 키 설정"}</span>
            </span>
          }
          description={
            isEn
              ? "Configure MOLIT, Kakao, Juso, and Google OAuth credentials for the entire instance."
              : "공공데이터 실거래, 카카오 지도/검색, 도로명주소, Google OAuth 인증 키를 관리합니다."
          }
          footer={
            <>
              <Button variant="secondary" size="sm" onClick={() => setIsSystemKeysModalOpen(false)} disabled={savingSystem}>
                {isEn ? "Cancel" : "취소"}
              </Button>
              <Button size="sm" onClick={() => void handleSaveSystemKeys()} loading={savingSystem} disabled={savingSystem}>
                <Save size={14} />
                <span>{savingSystem ? "저장 중..." : "시스템 키 저장"}</span>
              </Button>
            </>
          }
        >
          <div className="space-y-5 text-xs">
            {/* 1. 공공데이터 실거래 수집 API */}
            <div className="p-4 rounded-xl border border-normal bg-alternative/30 space-y-3">
              <h4 className="text-xs font-bold text-strong flex items-center gap-1.5">
                <Building2 className="h-4 w-4 text-primary" />
                공공데이터 실거래 수집 API
              </h4>
              <div className="flex flex-col gap-1.5">
                <label className="font-semibold text-neutral">공공데이터 실거래 API 키 (data.go.kr Key)</label>
                <input
                  type="password"
                  value={dataGoKrApiKey}
                  onChange={(e) => setDataGoKrApiKey(e.target.value)}
                  placeholder="공공데이터포털 실거래 API 인증키 입력"
                  className="w-full bg-normal border border-normal rounded-lg px-3 py-2 text-xs text-strong focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>

            {/* 2. 지도 및 주소 검색 API 4종 */}
            <div className="p-4 rounded-xl border border-normal bg-alternative/30 space-y-3">
              <h4 className="text-xs font-bold text-strong">🗺️ 지도 및 주소 검색 API</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="font-semibold text-neutral">카카오 REST API 키</label>
                  <input
                    type="password"
                    value={kakaoRestApiKey}
                    onChange={(e) => setKakaoRestApiKey(e.target.value)}
                    placeholder="카카오 REST API 키"
                    className="w-full bg-normal border border-normal rounded-lg px-3 py-2 text-xs text-strong focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="font-semibold text-neutral">카카오 JavaScript 키</label>
                  <input
                    type="password"
                    value={kakaoJavascriptKey}
                    onChange={(e) => setKakaoJavascriptKey(e.target.value)}
                    placeholder="카카오 JS 키 (지도용)"
                    className="w-full bg-normal border border-normal rounded-lg px-3 py-2 text-xs text-strong focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="font-semibold text-neutral">카카오 네이티브 앱 키</label>
                  <input
                    type="password"
                    value={kakaoNativeAppKey}
                    onChange={(e) => setKakaoNativeAppKey(e.target.value)}
                    placeholder="카카오 Native 키"
                    className="w-full bg-normal border border-normal rounded-lg px-3 py-2 text-xs text-strong focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="font-semibold text-neutral">도로명주소 검색 API 키 (juso.go.kr)</label>
                  <input
                    type="password"
                    value={jusoConfmKey}
                    onChange={(e) => setJusoConfmKey(e.target.value)}
                    placeholder="도로명주소 승인 키"
                    className="w-full bg-normal border border-normal rounded-lg px-3 py-2 text-xs text-strong focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>
            </div>

            {/* 3. Google OAuth 3종 */}
            <div className="p-4 rounded-xl border border-normal bg-alternative/30 space-y-3">
              <h4 className="text-xs font-bold text-strong">🔐 Google OAuth 로그인 설정</h4>
              <div className="space-y-3">
                <div className="flex flex-col gap-1.5">
                  <label className="font-semibold text-neutral">Google Client ID</label>
                  <input
                    type="text"
                    value={googleClientId}
                    onChange={(e) => setGoogleClientId(e.target.value)}
                    placeholder="Google Client ID"
                    className="w-full bg-normal border border-normal rounded-lg px-3 py-2 text-xs text-strong focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="font-semibold text-neutral">Google Client Secret</label>
                  <input
                    type="password"
                    value={googleClientSecret}
                    onChange={(e) => setGoogleClientSecret(e.target.value)}
                    placeholder="Google Client Secret"
                    className="w-full bg-normal border border-normal rounded-lg px-3 py-2 text-xs text-strong focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="font-semibold text-neutral">Google Redirect URI</label>
                  <input
                    type="text"
                    value={googleRedirectUri}
                    onChange={(e) => setGoogleRedirectUri(e.target.value)}
                    placeholder="예: http://localhost:4174/api/auth/google/callback"
                    className="w-full bg-normal border border-normal rounded-lg px-3 py-2 text-xs text-strong focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>
            </div>
          </div>
        </ResponsiveModal>
      )}

      <TelegramGuideModal
        isOpen={isTelegramGuideOpen}
        onClose={() => setIsTelegramGuideOpen(false)}
        locale={locale}
      />
    </div>
  );
}
