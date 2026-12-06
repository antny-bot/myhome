import React, { useState, useEffect } from "react";
import { Sliders, CheckCircle, ShieldAlert, Save, ShieldCheck, KeyRound } from "lucide-react";
import { SectionCard } from "./SectionCard";
import { BentoGrid, BentoItem } from "./common/BentoGrid";
import { Button } from "./ui/Button";
import { updateCredentials } from "../api";
import { useLocale } from "../lib/i18n";

interface SettingsAccountSectionProps {
  userEmail?: string;
  isAdmin?: boolean;
  onChanged?: () => void;
}

export function SettingsAccountSection({ userEmail, isAdmin = false, onChanged }: SettingsAccountSectionProps) {
  const { locale } = useLocale();
  const isEn = locale === "en";
  const [localEmail, setLocalEmail] = useState(userEmail || "");
  const [localPassword, setLocalPassword] = useState("");
  const [localPasswordConfirm, setLocalPasswordConfirm] = useState("");
  const [localSaving, setLocalSaving] = useState(false);
  const [localSuccessMsg, setLocalSuccessMsg] = useState("");
  const [localErrorMsg, setLocalErrorMsg] = useState("");

  useEffect(() => {
    if (userEmail) {
      setLocalEmail(userEmail);
    }
  }, [userEmail]);

  const handleAccountSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!localEmail.trim()) {
      setLocalErrorMsg(isEn ? "Email is required." : "이메일은 필수 입력 항목입니다.");
      return;
    }
    if (localPassword && localPassword !== localPasswordConfirm) {
      setLocalErrorMsg(isEn ? "Passwords do not match." : "비밀번호가 서로 일치하지 않습니다.");
      return;
    }

    setLocalSaving(true);
    setLocalSuccessMsg("");
    setLocalErrorMsg("");
    try {
      const res = await updateCredentials(localEmail.trim(), localPassword || undefined);
      if (res.ok) {
        setLocalSuccessMsg(
          isEn
            ? "Account settings saved."
            : "계정 설정이 저장되었습니다. 이메일이 변경된 경우 새로운 이메일로 로그인 세션이 유지됩니다."
        );
        setLocalPassword("");
        setLocalPasswordConfirm("");
        setTimeout(() => setLocalSuccessMsg(""), 4000);
        if (onChanged) onChanged();
      }
    } catch (err: any) {
      setLocalErrorMsg(err.message || (isEn ? "Failed to save account settings." : "계정 설정 저장 실패"));
    } finally {
      setLocalSaving(false);
    }
  };

  return (
    <BentoGrid>
      <BentoItem md={6} lg={7}>
        <SectionCard
          title={isEn ? "Account & Password Settings" : "내 계정 정보 & 비밀번호 변경"}
          right={<Sliders size={15} className="text-primary" />}
        >
          <form onSubmit={handleAccountSave} className="space-y-4">
            {localSuccessMsg && (
              <div className="p-3 rounded-xl bg-signal-light border border-signal/30 text-xs font-semibold text-signal flex items-center gap-2">
                <CheckCircle size={15} />
                <span>{localSuccessMsg}</span>
              </div>
            )}
            {localErrorMsg && (
              <div className="p-3 rounded-xl bg-warn-light border border-warn/30 text-xs font-semibold text-warn flex items-center gap-2">
                <ShieldAlert size={15} />
                <span>{localErrorMsg}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-neutral">
                {isEn ? "Login Email" : "로그인 이메일 주소"}
              </label>
              <input
                type="email"
                required
                value={localEmail}
                onChange={(e) => setLocalEmail(e.target.value)}
                className="w-full rounded-lg border border-normal bg-normal px-3 py-2 text-xs font-semibold text-strong focus:outline-none focus:ring-1 focus:ring-primary"
                placeholder="user@example.com"
              />
              <p className="text-[11px] text-assistive leading-relaxed">
                {isEn
                  ? "Changing email migrates your alert rules and presets."
                  : "로컬 로그인에 사용할 이메일입니다. 이메일을 변경하면 작성한 알림 규칙 및 프리셋 소유자도 함께 이전됩니다."}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-neutral">
                  {isEn ? "New Password" : "새 비밀번호"}
                </label>
                <input
                  type="password"
                  value={localPassword}
                  onChange={(e) => setLocalPassword(e.target.value)}
                  className="w-full rounded-lg border border-normal bg-normal px-3 py-2 text-xs font-semibold text-strong focus:outline-none focus:ring-1 focus:ring-primary"
                  placeholder={isEn ? "Leave blank to keep" : "공백 시 미변경"}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-neutral">
                  {isEn ? "Confirm Password" : "새 비밀번호 확인"}
                </label>
                <input
                  type="password"
                  value={localPasswordConfirm}
                  onChange={(e) => setLocalPasswordConfirm(e.target.value)}
                  className="w-full rounded-lg border border-normal bg-normal px-3 py-2 text-xs font-semibold text-strong focus:outline-none focus:ring-1 focus:ring-primary"
                  placeholder={isEn ? "Re-enter password" : "새 비밀번호 다시 입력"}
                />
              </div>
            </div>

            <div className="pt-1 flex justify-end">
              <Button type="submit" size="sm" loading={localSaving} disabled={localSaving}>
                <Save size={13} />
                <span>{isEn ? "Save Account" : "계정 설정 저장"}</span>
              </Button>
            </div>
          </form>
        </SectionCard>
      </BentoItem>

      <BentoItem md={6} lg={5}>
        <SectionCard
          title={isEn ? "Session & Role Info" : "세션 / 권한 등급 안내"}
          right={<ShieldCheck size={15} className="text-primary" />}
        >
          <div className="space-y-4 text-xs">
            <div className="p-3.5 rounded-xl border border-normal bg-alternative/40 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-neutral font-semibold">{isEn ? "Signed in as" : "현재 로그인 계정"}</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                    isAdmin ? "bg-primary-light text-primary" : "bg-alternative text-neutral border border-normal"
                  }`}
                >
                  {isAdmin ? (isEn ? "Administrator" : "관리자") : isEn ? "Standard User" : "일반 사용자"}
                </span>
              </div>
              <p className="font-mono font-bold text-strong break-all">{userEmail || "-"}</p>
            </div>

            <div className="space-y-2 text-neutral leading-relaxed">
              <div className="flex items-start gap-2">
                <KeyRound size={14} className="text-primary shrink-0 mt-0.5" />
                <p>
                  {isEn
                    ? "Session cookies use sliding 30-day renewal with HttpOnly & SameSite protection."
                    : "로그인 세션은 30일 슬라이딩 만료 정책과 HttpOnly 보안 쿠키로 보호됩니다."}
                </p>
              </div>
              <p className="text-[11px] text-assistive">
                {isAdmin
                  ? isEn
                    ? "Administrators have access to system API keys, DB console, and user management."
                    : "관리자 등급은 시스템 전역 API 키 관리, DB 관리 및 허용 계정 관리 기능을 사용할 수 있습니다."
                  : isEn
                    ? "Standard users can create up to 5 alert rules and manage personal Telegram/Gemini keys."
                    : "일반 사용자는 알림 규칙 최대 5개 등록 및 개인 텔레그램/Gemini 키 설정이 가능합니다."}
              </p>
            </div>
          </div>
        </SectionCard>
      </BentoItem>
    </BentoGrid>
  );
}
