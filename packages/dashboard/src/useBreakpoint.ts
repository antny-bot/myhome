import { useEffect, useState } from "react";

export function useBreakpoint() {
  const [windowWidth, setWindowWidth] = useState(
    typeof window !== "undefined" ? window.innerWidth : 0
  );

  useEffect(() => {
    let rAFId: number | null = null;
    const handleResize = () => {
      if (rAFId) {
        cancelAnimationFrame(rAFId);
      }
      rAFId = requestAnimationFrame(() => {
        setWindowWidth(window.innerWidth);
      });
    };
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
      if (rAFId) {
        cancelAnimationFrame(rAFId);
      }
    };
  }, []);

  const isMobile = windowWidth < 768;
  const isTablet = windowWidth >= 768 && windowWidth < 1024;
  const isDesktop = windowWidth >= 1024;
  const isWide = windowWidth >= 1280;
  const isSmallMobile = windowWidth < 640;
  const isNarrow = windowWidth < 480;

  return {
    isMobile,
    isTablet,
    isDesktop,
    isWide,
    isSmallMobile,
    isNarrow,
    windowWidth,
  };
}
