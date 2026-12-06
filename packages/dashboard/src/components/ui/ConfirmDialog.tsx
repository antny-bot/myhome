import React, { useEffect, useState } from "react";
import { AlertTriangle, Info } from "lucide-react";
import { Modal } from "./Modal";
import { Button } from "./Button";
import { Input } from "./Input";

export interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  message: React.ReactNode;
  confirmText?: string;
  cancelText?: string;
  tone?: "danger" | "primary";
  loading?: boolean;
  /** 설정 시 사용자가 해당 문구를 정확히 입력해야 확인 버튼이 활성화됩니다 */
  requireConfirmText?: string;
  confirmInputLabel?: string;
  confirmPlaceholder?: string;
}

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = "확인",
  cancelText = "취소",
  tone = "primary",
  loading = false,
  requireConfirmText,
  confirmInputLabel,
  confirmPlaceholder,
}: ConfirmDialogProps) {
  const [typedText, setTypedText] = useState("");
  const Icon = tone === "danger" ? AlertTriangle : Info;

  useEffect(() => {
    if (!isOpen) {
      setTypedText("");
    }
  }, [isOpen]);

  const isConfirmDisabled =
    loading || (requireConfirmText !== undefined && typedText.trim() !== requireConfirmText);

  const footer = (
    <>
      <Button variant="secondary" size="md" onClick={onClose} disabled={loading}>
        {cancelText}
      </Button>
      <Button
        variant={tone === "danger" ? "danger" : "primary"}
        size="md"
        loading={loading}
        disabled={isConfirmDisabled}
        onClick={onConfirm}
      >
        {confirmText}
      </Button>
    </>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="sm"
      closeOnOverlayClick={!loading}
      closeOnEsc={!loading}
      showCloseButton={!loading}
      footer={footer}
    >
      <div className="flex items-start gap-3.5">
        <div
          className={`shrink-0 p-2.5 rounded-full ${
            tone === "danger"
              ? "bg-warn-light text-warn"
              : "bg-primary-light text-primary"
          }`}
        >
          <Icon size={20} />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-base font-bold text-strong mb-1">{title}</h3>
          <div className="text-xs sm:text-sm text-neutral leading-relaxed">{message}</div>
          {requireConfirmText !== undefined && (
            <div className="mt-3 space-y-1.5">
              {confirmInputLabel && (
                <label className="block text-xs font-semibold text-strong">
                  {confirmInputLabel}
                </label>
              )}
              <Input
                value={typedText}
                onChange={(e) => setTypedText(e.target.value)}
                placeholder={confirmPlaceholder || requireConfirmText}
                disabled={loading}
                autoFocus
                className="font-mono text-sm"
              />
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
