import React, { useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { classNames } from "../../lib/format";
import { IconButton } from "./IconButton";

export type ModalSize = "sm" | "md" | "lg" | "xl" | "full";

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: ModalSize;
  closeOnOverlayClick?: boolean;
  closeOnEsc?: boolean;
  showCloseButton?: boolean;
  className?: string;
}

const sizeClasses: Record<ModalSize, string> = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-lg",
  xl: "max-w-2xl",
  full: "max-w-5xl",
};

export function Modal({
  isOpen,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
  closeOnOverlayClick = true,
  closeOnEsc = true,
  showCloseButton = true,
  className,
}: ModalProps) {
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

    // Nested-safe body scroll lock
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
      className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-4 sm:p-6 overflow-y-auto animate-fade-in"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs transition-opacity"
        onClick={() => {
          if (closeOnOverlayClick) onClose();
        }}
        aria-hidden="true"
      />

      {/* Dialog card */}
      <div
        className={classNames(
          "relative my-auto w-full rounded-2xl bg-elevated border border-normal shadow-xl flex flex-col max-h-[90dvh] z-[55] animate-fade-in-up",
          sizeClasses[size],
          className
        )}
      >
        {/* Header */}
        {(title || showCloseButton) && (
          <div className="flex items-start justify-between p-5 border-b border-normal gap-3">
            <div className="min-w-0">
              {title && <h2 className="text-base sm:text-lg font-bold text-strong leading-tight">{title}</h2>}
              {description && <p className="text-xs text-neutral mt-1">{description}</p>}
            </div>
            {showCloseButton && (
              <IconButton
                aria-label="Close"
                icon={X}
                variant="ghost"
                size="sm"
                onClick={onClose}
                className="-mr-1 -mt-1 shrink-0 min-w-[40px] min-h-[40px] text-neutral hover:text-strong"
              />
            )}
          </div>
        )}

        {/* Body */}
        <div className="p-5 overflow-y-auto flex-1">{children}</div>

        {/* Footer */}
        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2.5 p-4 sm:p-5 border-t border-normal bg-alternative/30 rounded-b-2xl">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
