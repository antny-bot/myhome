import React from "react";
import { useBreakpoint } from "../../useBreakpoint";
import { Modal, type ModalProps } from "./Modal";
import { BottomSheet } from "./BottomSheet";

export interface ResponsiveModalProps extends ModalProps {
  /** 모바일 BottomSheet 최대 높이 (기본: max-h-[88dvh]) */
  maxHeight?: string;
}

/**
 * 뷰포트에 따라 자동으로 오버레이 형태를 전환하는 통합 모달:
 * - 모바일 (< 768px): 하단 바텀시트 (BottomSheet)
 * - 태블릿 / 데스크톱 (>= 768px): 중앙 모달 (Modal)
 */
export function ResponsiveModal({
  maxHeight = "max-h-[88dvh]",
  size = "md",
  ...rest
}: ResponsiveModalProps) {
  const { isMobile } = useBreakpoint();

  if (isMobile) {
    return <BottomSheet {...rest} maxHeight={maxHeight} />;
  }

  return <Modal {...rest} size={size} />;
}
