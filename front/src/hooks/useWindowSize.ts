import { useEffect, useState } from "react";

export function useWindowSize() {

  const [windowWidth, setWindowWidth] = useState(window.innerWidth);
  const [windowHeight, setWindowHeight] = useState(window.innerHeight);

  // Responsive breakpoints - aligned with Tailwind config
  // https://tailwindcss.com/docs/responsive-design
  // The panel layout (usePanelLayout) also treats a short viewport as compact,
  // so a landscape phone does not get the tablet/desktop chrome by width alone.
  const isMobile = windowWidth < 640;
  const isTablet = windowWidth < 1280;
  const isDesktop = windowWidth >= 1280;
  const [isTouch, setIsTouch] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      const newWidth = window.innerWidth;
      const newHeight = window.innerHeight;
      setWindowWidth(newWidth);
      setWindowHeight(newHeight);
    };

    handleResize(); // Call on mount
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    const checkTouch = () => {
      setIsTouch(window.matchMedia("(pointer: coarse)").matches);
    };

    checkTouch();
    window.addEventListener("resize", checkTouch);

    return () => {
      window.removeEventListener("resize", checkTouch);
    };
  }, []);

  return {
    windowWidth,
    windowHeight,
    isMobile,
    isTablet,
    isDesktop,
    isTouch,
  };
}
