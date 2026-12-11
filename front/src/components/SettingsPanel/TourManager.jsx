import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useDispatch, useSelector } from "react-redux";
import { useWindowSize } from "../../hooks/useWindowSize";
import { useModal } from "../../modals/ModalContext";
import { isFeatureEnabled } from "../../config/deployment";
import {
  closeTour,
  selectShowTour,
  toggleSettings,
  toggleSidebar,
} from "../../Redux/reducers/interfaceSettingsSlice";

// Joyride only loads once a tour actually runs.
const Joyride = lazy(() => import("react-joyride-react-19"));

export default function TourManager() {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const { openModal } = useModal();
  const { isMobile } = useWindowSize();

  const migrationData = useSelector((state) => state.migration_data) || {};
  const showTourSelected = useSelector(selectShowTour);
  // const showTour = !isMobile && showTourSelected;
  const showTour = showTourSelected;

  const welcomeTimerRef = useRef(null);
  const [tourReady, setTourReady] = useState(false);
  const [runTour, setRunTour] = useState(false);
  const [tourStepIndex, setTourStepIndex] = useState(0);

  const plainStep = { disableBeacon: true };
  const plainStyles = {
    tooltip: { border: "none", boxShadow: "none" },
    spotlight: { border: "none" },
  };

  const tourSteps = [
    {
      target: ".prompt-area",
      content: t("tour.prompt"),
      placement: "top",
      sidebarOpen: false,
      ...plainStep,
      styles: plainStyles,
    },
    {
      target: isMobile ? ".model-selector-header" : ".model-selector",
      content: t("tour.model"),
      placement: "bottom",
      disableBeacon: false,
      sidebarOpen: false,
      styles: plainStyles,
    },
    {
      target: ".sidebar-wrapper",
      content: t(
        isFeatureEnabled("workspaces") ? "tour.sidebar" : "tour.sidebar_no_workspaces"
      ),
      placement: isMobile ? "center" : "right",
      sidebarOpen: true,
      ...plainStep,
      styles: plainStyles,
    },
    // Chatty sits at the top of the sidebar, so it follows the sidebar step and
    // is only shown where the deployment has the meta chat.
    ...(isFeatureEnabled("meta_chat")
      ? [
          {
            target: '[data-guide="meta-chat"]',
            content: t("tour.chatty"),
            placement: isMobile ? "center" : "right",
            sidebarOpen: true,
            ...plainStep,
            styles: plainStyles,
          },
        ]
      : []),
    {
      target: isMobile ? ".user-profile-block" : ".user-profile-button",
      content: t("tour.profile"),
      placement: "top",
      sidebarOpen: true,
      ...plainStep,
      styles: plainStyles,
    },
    {
      target: ".settings-toggle",
      content: t("tour.settings"),
      placement: "left",
      sidebarOpen: false,
      ...plainStep,
      styles: plainStyles,
    },
    {
      target: ".interface-toggles",
      content: t("tour.interface"),
      placement: "top",
      sidebarOpen: false,
      ...plainStep,
      styles: plainStyles,
    },
  ];

  // Handle tour actions
  const handleJoyrideCallback = useCallback(
    (data) => {
      const { action, index, status, type } = data;
      if (status === "finished" || status === "skipped") {
        dispatch(closeTour());
        setRunTour(false);
        setTourStepIndex(0); // Reset step index
      } else if (type === "step:after") {
        // Update step index and memory setting when navigating
        const newIndex = index + (action === "prev" ? -1 : 1);
        const nextStep = tourSteps[newIndex];
        if (nextStep) dispatch(toggleSidebar(Boolean(nextStep.sidebarOpen)));
        setTimeout(() => {
          setTourStepIndex(newIndex);
        }, 500);
      }
    },
    [dispatch, tourSteps]
  );

  useEffect(() => {
    const id = requestAnimationFrame(() => setTourReady(true));
    return () => cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    if (!tourReady) return;
    if (!showTour) {
      // if we go back to mobile, cancel pending timer and stop tour
      if (welcomeTimerRef.current) {
        clearTimeout(welcomeTimerRef.current);
        welcomeTimerRef.current = null;
      }
      setRunTour(false);
      return;
    }
    if (Object.keys(migrationData).length > 0) return;
    if (runTour) return; // already running

    const onRunTour = () => setRunTour(true);
    welcomeTimerRef.current = setTimeout(() => {
      openModal("welcome", { onRunTour });
    }, 200);

    return () => {
      if (welcomeTimerRef.current) {
        clearTimeout(welcomeTimerRef.current);
        welcomeTimerRef.current = null;
      }
    };
  }, [showTour, migrationData, openModal, runTour, tourReady]);

  const targetsReady =
    typeof window !== "undefined" &&
    Array.isArray(tourSteps) &&
    tourSteps.every((s) => s?.target && document.querySelector(s.target));

  if (!(showTour && tourReady && targetsReady)) return null;

  return (
    <Suspense fallback={null}>
    <Joyride
      steps={tourSteps}
      run={runTour}
      continuous
      showProgress
      showSkipButton
      disableOverlay={false}
      disableOverlayClose
      disableScrolling
      callback={handleJoyrideCallback}
      locale={{
        back: t("tour.back"),
        close: t("tour.close"),
        last: t("tour.last"),
        next: t("tour.next"),
        skip: t("tour.skip"),
      }}
      styles={{
        options: { primaryColor: "#009EE0", zIndex: 20000 },
        overlay: {
          backgroundColor: "rgba(0,0,0,0.75)",
          mixBlendMode: "normal",
        },
        spotlight: {
          borderRadius: 8,
          border: "2px solid #009EE0",
          backgroundColor: "transparent",
        },
        tooltip: {
          borderRadius: 12,
          fontSize: 16,
          fontFamily: "inherit",
          padding: 20,
          boxShadow: "0 10px 25px rgba(0,0,0,0.3)",
          backgroundColor: "var(--tooltip-bg, #ffffff)",
          color: "var(--tooltip-text, #333333)",
        },
        tooltipContent: { padding: 0 },
        buttonNext: {
          backgroundColor: "#009EE0",
          fontSize: 14,
          fontWeight: 600,
          padding: "10px 20px",
          borderRadius: 8,
          border: "none",
        },
        buttonBack: {
          color: "#6b7280",
          fontSize: 14,
          padding: "10px 16px",
          marginRight: 12,
          border: "1px solid #d1d5db",
          borderRadius: 8,
          backgroundColor: "transparent",
        },
        buttonSkip: {
          color: "#6b7280",
          fontSize: 14,
          padding: "10px 16px",
          backgroundColor: "transparent",
          border: "none",
        },
      }}
    />
    </Suspense>
  );
}
