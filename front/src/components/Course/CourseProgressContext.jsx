import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { getCourseProfile } from "../../apis/saiaGaia";
import { useCourseProgressConsent } from "../../hooks/useCourseProgressConsent";
import { levelMap } from "../../utils/courseProgress";

const CourseProgressContext = createContext(null);

const EMPTY = {
  status: "idle",
  profile: null,
  byKey: new Map(),
  reload: () => {},
  refresh: () => {},
  consent: false,
};

/**
 * One `get_course_profile` request for the whole course page. The competence
 * sidebar, the skills browser, the tree and the learning path all read the same
 * levels; a second call per surface would also make them disagree for a frame
 * after a quiz answer.
 */
export function CourseProgressProvider({ course, children }) {
  const consent = useCourseProgressConsent();
  const [state, setState] = useState({
    status: "loading",
    profile: null,
    error: null,
  });
  const [reloadKey, setReloadKey] = useState(0);

  const skills = useMemo(
    () =>
      (course?.skillsDoc?.skills || []).map((skill) => ({
        key: skill.key,
        name: skill.name,
        topicKey: skill.topicKey,
      })),
    [course?.skillsDoc],
  );

  useEffect(() => {
    let cancelled = false;
    if (!consent) {
      setState({ status: "consent", profile: null, error: null });
      return undefined;
    }
    setState({ status: "loading", profile: null, error: null });
    getCourseProfile(course.id, skills.map((skill) => skill.key))
      .then((profile) => {
        if (!cancelled) setState({ status: "ready", profile, error: null });
      })
      .catch((error) => {
        if (!cancelled) {
          setState({
            status: "error",
            profile: null,
            error: error instanceof Error ? error.message : String(error),
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [course?.id, consent, skills, reloadKey]);

  const reload = useCallback(() => setReloadKey((value) => value + 1), []);

  const value = useMemo(
    () => ({
      ...state,
      consent,
      byKey: levelMap(state.profile),
      reload,
      refresh: reload,
    }),
    [state, consent, reload],
  );

  return (
    <CourseProgressContext.Provider value={value}>
      {children}
    </CourseProgressContext.Provider>
  );
}

export function useCourseProgress() {
  return useContext(CourseProgressContext) ?? EMPTY;
}
