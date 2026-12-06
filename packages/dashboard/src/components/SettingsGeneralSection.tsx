import React, { useState } from "react";
import { Languages, Monitor, Moon, RotateCcw, Sun } from "lucide-react";
import { SectionCard } from "./SectionCard";
import { BentoGrid, BentoItem } from "./common/BentoGrid";
import { Button } from "./ui/Button";
import { classNames } from "../lib/format";
import { useLocale } from "../lib/i18n";
import { useTheme, type ThemeMode } from "../useTheme";
import {
  readDisplayPreferences,
  saveDisplayPreferences,
  resetDisplayPreferences,
  DISPLAY_FONT_OPTIONS,
  DISPLAY_ACCENT_OPTIONS,
} from "../lib/displayPreferences";

export function SettingsGeneralSection() {
  const [pref, setPref] = useState(readDisplayPreferences());
  const { theme, setTheme } = useTheme();
  const { locale, setLocale } = useLocale();
  const isEn = locale === "en";

  const handlePrefChange = (changes: Partial<typeof pref>) => {
    const next = saveDisplayPreferences(changes);
    setPref(next);
  };

  const themeOptions: { value: ThemeMode; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { value: "light", label: isEn ? "Light" : "라이트", icon: Sun },
    { value: "dark", label: isEn ? "Dark" : "다크", icon: Moon },
    { value: "system", label: isEn ? "System" : "시스템", icon: Monitor },
  ];

  return (
    <div className="space-y-4">
      <BentoGrid>
        {/* 1. 화면 테마 */}
        <BentoItem md={2} lg={4}>
          <SectionCard title={isEn ? "Theme" : "화면 테마"}>
            <div className="space-y-3">
              <p className="text-xs text-neutral">
                {isEn ? "Choose light, dark, or system theme." : "라이트/다크/시스템 모드 중 원하는 테마를 선택합니다."}
              </p>
              <div className="grid grid-cols-3 gap-2">
                {themeOptions.map((opt) => {
                  const Icon = opt.icon;
                  const active = theme === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setTheme(opt.value)}
                      className={classNames(
                        "flex items-center justify-center gap-1.5 px-2.5 py-2.5 rounded-xl border text-xs font-semibold transition-all whitespace-nowrap cursor-pointer",
                        active
                          ? "border-primary bg-primary-light text-primary font-bold shadow-xs"
                          : "border-normal bg-normal text-neutral hover:text-strong hover:bg-alternative"
                      )}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </SectionCard>
        </BentoItem>

        {/* 2. 표시 언어 */}
        <BentoItem md={2} lg={4}>
          <SectionCard title={isEn ? "Language" : "표시 언어"}>
            <div className="space-y-3">
              <p className="text-xs text-neutral">
                {isEn ? "Select the interface language." : "대시보드 인터페이스에 사용할 언어를 선택합니다."}
              </p>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { value: "ko", label: "한국어" },
                    { value: "en", label: "English" },
                  ] as const
                ).map((opt) => {
                  const active = locale === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setLocale(opt.value)}
                      className={classNames(
                        "flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border text-xs font-semibold transition-all whitespace-nowrap cursor-pointer",
                        active
                          ? "border-primary bg-primary-light text-primary font-bold shadow-xs"
                          : "border-normal bg-normal text-neutral hover:text-strong hover:bg-alternative"
                      )}
                    >
                      <Languages className="h-3.5 w-3.5 shrink-0" />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </SectionCard>
        </BentoItem>

        {/* 3. 글꼴 */}
        <BentoItem md={2} lg={4}>
          <SectionCard title={isEn ? "Font Family" : "글꼴 설정"}>
            <div className="space-y-3">
              <p className="text-xs text-neutral">
                {isEn ? "Select the default font family." : "대시보드 전체에서 사용할 기본 폰트를 선택합니다."}
              </p>
              <div className="flex flex-col gap-2.5">
                {DISPLAY_FONT_OPTIONS.map((opt) => (
                  <label
                    key={opt.value}
                    className="flex items-center gap-2.5 cursor-pointer text-xs font-semibold text-strong"
                  >
                    <input
                      type="radio"
                      name="fontFamily"
                      checked={pref.fontFamily === opt.value}
                      onChange={() => handlePrefChange({ fontFamily: opt.value })}
                      className="accent-primary h-4 w-4"
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
              </div>
            </div>
          </SectionCard>
        </BentoItem>

        {/* 4. 액센트 컬러 */}
        <BentoItem md={3} lg={5}>
          <SectionCard title={isEn ? "Accent Color" : "테마 색상 (Accent Color)"}>
            <div className="space-y-3">
              <p className="text-xs text-neutral">
                {isEn
                  ? "Select the brand accent color used for buttons and highlights."
                  : "주요 버튼, 아이콘 및 강조 텍스트에 쓰일 브랜드 주조색을 선택합니다."}
              </p>
              <div className="grid grid-cols-3 gap-2.5">
                {DISPLAY_ACCENT_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => handlePrefChange({ accentColor: opt.value })}
                    className={classNames(
                      "flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border transition-all text-xs font-semibold cursor-pointer",
                      pref.accentColor === opt.value
                        ? "border-primary bg-primary-light text-primary font-bold shadow-xs"
                        : "border-normal bg-normal text-neutral hover:text-strong hover:bg-alternative"
                    )}
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-full shrink-0 shadow-inner"
                      style={{ backgroundColor: opt.swatch }}
                    />
                    <span className="truncate">{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </SectionCard>
        </BentoItem>

        {/* 5. 글자 크기 슬라이더 & 실시간 프리뷰 */}
        <BentoItem md={3} lg={7}>
          <SectionCard title={isEn ? "Font Size & Preview" : "글자 크기 & 미리보기"}>
            <div className="space-y-4">
              <div className="flex justify-between items-center gap-2">
                <p className="text-xs text-neutral">
                  {isEn
                    ? "Adjust global interface text size (12px ~ 22px)."
                    : "대시보드 전체의 텍스트 크기를 일괄 조절합니다. (12px ~ 22px)"}
                </p>
                <span className="text-xs font-bold text-primary font-mono tabular-nums shrink-0">
                  {pref.fontSizePx}px
                </span>
              </div>
              <div className="flex items-center gap-4 bg-alternative/60 p-3.5 rounded-xl border border-normal">
                <span className="text-xs text-neutral font-mono tabular-nums">12px</span>
                <input
                  type="range"
                  min="12"
                  max="22"
                  value={pref.fontSizePx}
                  onChange={(e) => handlePrefChange({ fontSizePx: parseInt(e.target.value, 10) })}
                  className="flex-1 accent-primary h-1.5 bg-normal rounded-lg appearance-none cursor-pointer"
                />
                <span className="text-xs text-neutral font-mono tabular-nums">22px</span>
              </div>
              <div className="p-3 rounded-xl border border-normal/60 bg-alternative/30 text-neutral flex items-center justify-between gap-3">
                <span style={{ fontSize: `${pref.fontSizePx}px` }} className="text-strong font-medium truncate">
                  {isEn ? "Preview: Gangnam-gu 84㎡ · 24.5 Eok" : "미리보기: 강남구 래미안 84㎡ · 24.50억"}
                </span>
              </div>
            </div>
          </SectionCard>
        </BentoItem>
      </BentoGrid>

      <div className="flex justify-end pt-1">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            const next = resetDisplayPreferences();
            setPref(next);
          }}
        >
          <RotateCcw size={13} />
          <span>{isEn ? "Reset to Defaults" : "기본 설정으로 재설정"}</span>
        </Button>
      </div>
    </div>
  );
}
