import React, { useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { classNames } from "../../lib/format";
import { IconButton } from "./IconButton";

export interface BottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  closeOnOverlayClick?: boolean;
  closeOnEsc?: boolean;
  showCloseButton?: boolean;
  className?: string;
  maxHeight?: string;
}

export function BottomSheet({
  isOpen,
  onClose,
  title,
  description,
  children,
  footer,
  closeOnOverlayClick = true,
  closeOnEsc = true,
  showCloseButton = true,
  className,
  maxHeight = "max-h-[85dvh]",
}: BottomSheetProps) {
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (closeOnEsc && e.key === "Escape") {
        onClose();
      }
    },
    [closeOnEsc, onClose]
  );

  useEffect(() => {
    if (!isOpen) return;

    const prevCount = Number(document.body.dataset.scrollLockCount || "0");
    if (prevCount === 0) {
      document.body.dataset.prevOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    }
    document.body.dataset.scrollLockCount = String(prevCount + 1);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      const currentCount = Number(document.body.dataset.scrollLockCount || "1");
      const nextCount = Math.max(0, currentCount - 1);
      if (nextCount === 0) {
        document.body.style.overflow = document.body.dataset.prevOverflow || "";
        delete document.body.dataset.prevOverflow;
        delete document.body.dataset.scrollLockCount;
      } else {
        document.body.dataset.scrollLockCount = String(nextCount);
      }
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, handleKeyDown]);

  if (!isOpen || typeof document === "undefined") return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex flex-col justify-end sm:items-center sm:justify-center p-0 sm:p-4 animate-fade-in"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs transition-opacity"
        onClick={() => {
          if (closeOnOverlayClick) onClose();
        }}
        aria-hidden="true"
      />

      {/* Sheet card */}
      <div
        className={classNames(
          "relative w-full sm:max-w-lg bg-elevated border-t sm:border border-normal shadow-2xl z-[55] flex flex-col",
          "rounded-t-2xl sm:rounded-2xl safe-bottom animate-fade-in-up",
          maxHeight,
          className
        )}
      >
        {/* Grab Handle (mobile indicator) */}
        <div className="w-full flex justify-center pt-2.5 pb-1 sm:hidden">
          <div className="w-10 h-1 bg-neutral/30 rounded-full" />
        </div>

        {/* Header */}
        {(title || description || showCloseButton) && (
          <div className="flex items-start justify-between px-5 py-3 border-b border-normal gap-3">
            <div className="min-w-0">
              {title && <div className="font-bold text-base text-strong">{title}</div>}
              {description && <p className="text-xs text-neutral mt-0.5">{description}</p>}
            </div>
            {showCloseButton && (
              <IconButton
                aria-label="Close"
                icon={X}
                variant="ghost"
                size="sm"
                onClick={onClose}
                className="-mr-1 shrink-0 min-w-[40px] min-h-[40px] text-neutral hover:text-strong"
              />
            )}
          </div>
        )}

        {/* Content */}
        <div className="p-5 overflow-y-auto flex-1">{children}</div>

        {/* Footer */}
        {footer && (
          <div className="p-4 border-t border-normal bg-alternative/30 flex flex-wrap items-center justify-end gap-2 sm:rounded-b-2xl">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
