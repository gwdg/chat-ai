import { useCallback } from "react";

import { recordMaterialView } from "../apis/saiaGaia";
import { useCourseProgressConsent } from "./useCourseProgressConsent";

/**
 * Records a learning page or material file the learner opened, for the
 * teaching analytics. It is a best-effort event: without the course-progress
 * consent nothing is sent, and a failed request never interrupts the page.
 */
export function useMaterialTracking(course) {
  const consent = useCourseProgressConsent();
  const courseId =
    typeof course === "string" ? course : String(course?.id || "").trim();

  return useCallback(
    ({ kind, item, skill = "", completed = false } = {}) => {
      const target = String(item || "").trim();
      if (!consent || !courseId || !target) return;
      if (kind !== "lernseite" && kind !== "material") return;
      void recordMaterialView(courseId, {
        kind,
        item: target,
        skill,
        completed: Boolean(completed),
      }).catch(
        () => {
          // Usage tracking is optional; the course keeps working offline.
        },
      );
    },
    [consent, courseId],
  );
}
