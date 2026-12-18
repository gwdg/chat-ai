import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSelector } from "react-redux";
import { useParams, useSearchParams } from "react-router";
import { Bot, CircleHelp, RotateCcw, WifiOff } from "lucide-react";

import AppFrame from "../components/Layout/AppFrame";
import InfoLayout from "../components/Others/InfoLayout";
import ChatFilePreviewPanel from "../components/Conversation/ChatFilePreviewPanel";
import CourseAnalytics from "../components/Course/CourseAnalytics";
import CourseKnowledgePanel from "../components/Course/CourseKnowledgePanel";
import { CourseProgressProvider } from "../components/Course/CourseProgressContext";
import CourseLearningPath from "../components/Course/CourseLearningPath";
import CourseMistakes from "../components/Course/CourseMistakes";
import CoursePracticeSession from "../components/Course/CoursePracticeSession";
import CourseLernseiten from "../components/Course/CourseLernseiten";
import CourseMaterial from "../components/Course/CourseMaterial";
import CourseProgressSidebar from "../components/Course/CourseProgressSidebar";
import CourseQuiz from "../components/Course/CourseQuiz";
import CourseReview from "../components/Course/CourseReview";
import CourseSkills from "../components/Course/CourseSkills";
import CourseSkillTree from "../components/Course/CourseSkillTree";
import CourseWorkedExamples from "../components/Course/CourseWorkedExamples";
import { useBrand } from "../config/BrandProvider";
import {
  brandForCourseRole,
  COURSE_ROLE_SWITCH_ENABLED,
  courseRoleFromUser,
} from "../config/courseRoles";
import { useImportConversation } from "../hooks/useImportConversation";
import { useMaterialTracking } from "../hooks/useMaterialTracking";
import { useOnlineStatus } from "../hooks/useOnlineStatus";
import { useToast } from "../hooks/useToast";
import { useUpdateModelsData } from "../hooks/useUpdateModelsData";
import { useUpdateUserData } from "../hooks/useUpdateUserData";
import { selectUserSettings } from "../Redux/reducers/userSettingsReducer";
import { getDefaultConversation } from "../utils/conversationUtils";
import { loadCourse } from "../utils/courseCatalog";

const LEARN_TABS = [
  { id: "skills", labelKey: "course.tab_skills", guide: "course-tab-skills" },
  { id: "tree", labelKey: "course.tab_tree", guide: "course-tab-tree" },
  { id: "path", labelKey: "course.tab_path", guide: "course-tab-path" },
  {
    id: "progress",
    labelKey: "course.tab_progress",
    guide: "course-tab-progress",
  },
  { id: "session", labelKey: "course.tab_session", guide: "course-tab-session" },
  { id: "quiz", labelKey: "course.tab_quiz", guide: "course-tab-quiz" },
  { id: "mistakes", labelKey: "course.tab_mistakes", guide: "course-tab-mistakes" },
  {
    id: "lernseiten",
    labelKey: "course.tab_lernseiten",
    guide: "course-tab-lernseiten",
  },
  {
    id: "worked-examples",
    labelKey: "course.tab_worked_examples",
    guide: "course-tab-worked-examples",
  },
  {
    id: "material",
    labelKey: "course.tab_material",
    guide: "course-tab-material",
  },
];

const REVIEW_TABS = [
  {
    id: "analytics",
    labelKey: "course.tab_analytics",
    guide: "course-tab-analytics",
  },
  {
    id: "knowledge",
    labelKey: "course.tab_knowledge",
    guide: "course-tab-knowledge",
  },
  {
    id: "skills",
    labelKey: "course.tab_skills",
    guide: "course-tab-skills-review",
  },
  { id: "tree", labelKey: "course.tab_tree", guide: "course-tab-tree" },
  { id: "quiz", labelKey: "course.tab_quiz", guide: "course-tab-quiz-review" },
  {
    id: "lernseiten",
    labelKey: "course.tab_lernseiten",
    guide: "course-tab-lernseiten-review",
  },
  {
    id: "worked-examples",
    labelKey: "course.tab_worked_examples",
    guide: "course-tab-worked-examples",
  },
];

function Stats({ stats }) {
  const { t } = useTranslation();
  return (
    <ul className="flex flex-wrap items-center gap-1.5">
      <li className="badge badge-ghost badge-sm">
        {t("course.stat_topics", { n: stats.topics })}
      </li>
      <li className="badge badge-ghost badge-sm">
        {t("course.stat_skills", { n: stats.skills })}
      </li>
      <li className="badge badge-ghost badge-sm">
        {t("course.stat_questions", { n: stats.questions })}
      </li>
      <li className="badge badge-ghost badge-sm">
        {t("course.stat_lernseiten", { n: stats.lernseiten })}
      </li>
      {stats.workedExamples > 0 && (
        <li className="badge badge-ghost badge-sm">
          {t("course.stat_worked_examples", { n: stats.workedExamples })}
        </li>
      )}
    </ul>
  );
}

/**
 * `/course/:courseId` — the course view behind a course persona.
 *
 * Learn mode holds the skills browser, the practice quiz and the
 * self-learning pages. Review mode is the teaching view: it embeds the course's
 * own lecturer pages, repeats the coverage numbers and reads the aggregate
 * participation, scoring and question quality from saia-gaia. Students only get
 * the learning view; the role follows the GAIA brand (`gaia` / `gaia-tutor`).
 *
 * The page loads the persona and its JSON datasets once; the much larger
 * review/self-learning HTML is fetched when its tab (or a page) opens.
 */
export default function CoursePage() {
  const { courseId } = useParams();
  const [searchParams] = useSearchParams();
  const { t } = useTranslation();
  const userSettings = useSelector(selectUserSettings);
  const modelsData = useUpdateModelsData();
  const userData = useUpdateUserData();
  const importConversation = useImportConversation();
  const { notifyError } = useToast();
  const { brandId, canChangeBrand, setOverride } = useBrand();

  // GAIA serves two course roles: `gaia` for students, `gaia-tutor` for teaching
  // staff. The role follows the brand; the switch exists for the test phase
  // (`config/courseRoles.js`), so both views can be checked from one account.
  const brandRole = courseRoleFromUser(userData, brandId);
  const [role, setRole] = useState(brandRole ?? "student");
  const canSwitchRole = COURSE_ROLE_SWITCH_ENABLED && Boolean(brandRole);
  // A brand without a course role has no teaching view; its course page stays
  // the learning page. GAIA's role decides between learner and teaching tabs.
  const trainer = brandRole ? role === "trainer" : false;

  // The page keeps the normal app shell, so the sidebar and the mobile header
  // need a draft conversation and the deployment's user/model data.
  const [draftState, setDraftState] = useState(() =>
    getDefaultConversation(userSettings, null),
  );

  const [status, setStatus] = useState("loading");
  const [course, setCourse] = useState(null);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [learnTab, setLearnTab] = useState("skills");
  const [reviewTab, setReviewTab] = useState("analytics");
  const [quizSkill, setQuizSkill] = useState("");
  const [lernseiteUrl, setLernseiteUrl] = useState("");
  const [selectedSkill, setSelectedSkill] = useState("");
  const [focusSkill, setFocusSkill] = useState("");
  const [sessionSkill, setSessionSkill] = useState("");
  const [sessionCandidates, setSessionCandidates] = useState([]);
  const [workedExampleId, setWorkedExampleId] = useState("");
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    // The brand owns the role (a teaching account starts in the trainer view);
    // the switch in the test phase changes both together.
    if (brandRole) setRole(brandRole);
  }, [brandRole]);

  useEffect(() => {
    const tab = searchParams.get("tab");
    const example = searchParams.get("example");
    if (example) setWorkedExampleId(example);
    if (tab === "worked-examples") {
      if (trainer) setReviewTab("worked-examples");
      else setLearnTab("worked-examples");
    }
  }, [searchParams, trainer]);

  const switchRole = (next) => {
    if (!canSwitchRole || next === role) return;
    setRole(next);
    if (canChangeBrand) setOverride(brandForCourseRole(next));
  };

  useEffect(() => {
    let cancelled = false;
    setStatus("loading");
    setError(null);
    loadCourse(courseId, { force: reloadKey > 0 })
      .then((loaded) => {
        if (cancelled) return;
        setCourse(loaded);
        setStatus("ready");
      })
      .catch((reason) => {
        if (cancelled) return;
        const message = reason instanceof Error ? reason.message : String(reason);
        setError(message);
        setStatus(message === "NOT_A_COURSE" ? "not-a-course" : "error");
      });
    return () => {
      cancelled = true;
    };
  }, [courseId, reloadKey]);

  // The role decides the whole menu: a learner sees the Learn tabs, a trainer
  // the teaching tabs. The role switch (test phase) changes the brand and
  // therefore the menu; there is no separate Learn/Review mode any more.
  const reviewTabs = brandRole
    ? REVIEW_TABS
    : REVIEW_TABS.filter((tab) => tab.id !== "analytics");
  const tabs = trainer ? reviewTabs : LEARN_TABS;
  const activeTab = trainer
    ? reviewTabs.some((tab) => tab.id === reviewTab)
      ? reviewTab
      : reviewTabs[0]?.id
    : learnTab;

  const startChat = async (prompt) => {
    if (!course || starting) return;
    setStarting(true);
    try {
      const persona = prompt
        ? {
            ...course.persona,
            messages: [
              ...(course.persona?.messages || []),
              { role: "user", content: prompt },
            ],
          }
        : course.persona;
      await importConversation(persona, false, null, {
        persona: {
          title: course.title,
          description: course.subtitle,
          category: course.entry?.category || "",
          path: course.personaPath,
          courseId: course.id,
        },
      });
    } catch (reason) {
      console.error("Failed to start course chat", reason);
      notifyError(t("course.chat_error"));
      setStarting(false);
    }
  };

  const trackMaterial = useMaterialTracking(course);
  const online = useOnlineStatus();

  const openLearningPage = (entry) => {
    if (!entry) return;
    trackMaterial({
      kind: "lernseite",
      item: entry.url,
      skill: entry.skill || "",
    });
    setLernseiteUrl(entry.url);
    setLearnTab("lernseiten");
  };

  const trackMaterialFile = (file, skill = "") => {
    if (!file) return;
    trackMaterial({
      kind: "material",
      item: file.item || `${file.collection || ""}/${file.name || ""}`,
      skill,
    });
  };

  const startSession = (skill, candidates = []) => {
    const key = typeof skill === "string" ? skill : skill?.key || "";
    setSessionSkill(key);
    setSessionCandidates(candidates);
    setLearnTab("session");
  };

  const openWorkedExample = (example) => {
    const id = typeof example === "string" ? example : example?.id || "";
    if (!id) return;
    setWorkedExampleId(id);
    setLearnTab("worked-examples");
  };

  const title = status === "ready" ? course.title : t("course.title");
  const subtitle = status === "ready" ? course.subtitle : "";

  // The course is a page of the app, not a standalone screen: it keeps the
  // sidebar/rail on the left while its content takes the centre column.
  const renderShell = (content) => (
    <AppFrame
      localState={draftState}
      setLocalState={setDraftState}
      userData={userData}
      modelsData={modelsData}
    >
      <div className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        {content}
      </div>
    </AppFrame>
  );

  if (status === "loading") {
    return renderShell(
      <InfoLayout
        landmark={false}
        title={title}
        subtitle={subtitle}
        maxWidthClass="max-w-6xl"
        showBack={false}
        showBrand={false}
      >
        <div className="flex items-center gap-3 py-10">
          <span className="loading loading-spinner loading-md" />
          <span className="text-sm text-base-content/70">
            {t("course.loading")}
          </span>
        </div>
      </InfoLayout>,
    );
  }

  if (status === "error" || status === "not-a-course") {
    return renderShell(
      <InfoLayout
        landmark={false}
        title={title}
        maxWidthClass="max-w-2xl"
        showBack={false}
        showBrand={false}
      >
        <div className="flex flex-col items-start gap-3">
          <p className="text-sm text-error" role="alert">
            {status === "not-a-course"
              ? t("course.not_a_course")
              : t("course.load_error")}
          </p>
          {status === "error" && (
            <p className="break-all text-xs text-base-content/60">
              {t("course.load_error_detail")}
              {error ? ` (${error})` : ""}
            </p>
          )}
          <button
            type="button"
            className="btn btn-ghost btn-sm gap-1"
            onClick={() => setReloadKey((value) => value + 1)}
          >
            <RotateCcw size={14} aria-hidden="true" />
            {t("course.retry")}
          </button>
        </div>
      </InfoLayout>,
    );
  }

  return renderShell(
    <CourseProgressProvider course={course}>
      <div className="flex min-h-0 flex-1">
        <div className="min-h-0 min-w-0 flex-1">
        <InfoLayout
          landmark={false}
          title={title}
          subtitle={subtitle}
          maxWidthClass="max-w-6xl"
          showBack={false}
          showBrand={false}
        >
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Stats stats={course.stats} />
              <div className="flex flex-wrap items-center gap-2">
                {brandRole && (
                  <a
                    href={
                      trainer
                        ? "/gaia/lehrende.html"
                        : "/gaia/studierende.html"
                    }
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-ghost btn-sm gap-1.5"
                    data-guide="course-help"
                    title={t("course.help")}
                  >
                    <CircleHelp size={15} aria-hidden="true" />
                    {t("course.help")}
                  </a>
                )}
                {canSwitchRole && (
                  <div
                    className="join"
                    role="group"
                    aria-label={t("course.role_label")}
                    data-guide="course-role-switch"
                  >
                    <button
                      type="button"
                      className={`btn btn-sm join-item ${
                        !trainer ? "btn-active" : "btn-ghost"
                      }`}
                      aria-pressed={!trainer}
                      onClick={() => switchRole("student")}
                      data-guide="course-role-student"
                    >
                      {t("course.role_student")}
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm join-item ${
                        trainer ? "btn-active" : "btn-ghost"
                      }`}
                      aria-pressed={trainer}
                      onClick={() => switchRole("trainer")}
                      data-guide="course-role-trainer"
                    >
                      {t("course.role_trainer")}
                    </button>
                  </div>
                )}
                <button
                  type="button"
                  className="btn btn-accent btn-sm gap-1.5"
                  onClick={() => startChat()}
                  disabled={starting}
                  data-guide="course-start-chat"
                >
                  <Bot size={15} aria-hidden="true" />
                  {starting ? t("course.starting_chat") : t("course.start_chat")}
                </button>
              </div>
            </div>

        {!online && (
          <div
            role="status"
            data-guide="course-offline"
            className="flex items-start gap-2 rounded-xl border border-warning/40 bg-warning/10 px-3 py-2 text-xs leading-relaxed text-base-content/80"
          >
            <WifiOff size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>{t("course.offline_notice")}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-3 border-y border-base-300 py-2">
          <div
            className="flex flex-wrap gap-1"
            role="tablist"
            aria-label={t("course.tabs_label")}
          >
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={`btn btn-xs ${
                    active ? "btn-active" : "btn-ghost"
                  }`}
                  data-guide={
                    tab.id === "worked-examples"
                      ? "course-tab-worked-examples"
                      : tab.id === "quiz"
                      ? "course-tab-quiz"
                      : tab.id === "material"
                      ? "course-tab-material"
                      : tab.id === "tree"
                        ? "course-tab-tree"
                        : tab.id === "path"
                          ? "course-tab-path"
                          : tab.id === "progress"
                            ? "course-tab-progress"
                            : tab.id === "knowledge"
                              ? "course-tab-knowledge"
                              : tab.id === "analytics"
                                ? "course-tab-analytics"
                                : tab.id === "session"
                              ? "course-tab-session"
                              : tab.id === "mistakes"
                                ? "course-tab-mistakes"
                                : tab.id === "lernseiten"
                                  ? "course-tab-lernseiten-review"
                                  : tab.guide
                  }
                  onClick={() =>
                    trainer ? setReviewTab(tab.id) : setLearnTab(tab.id)
                  }
                >
                  {t(tab.labelKey)}
                </button>
              );
            })}
          </div>
        </div>

        {trainer ? (
          activeTab === "tree" ? (
            <CourseSkillTree
              course={course}
              showAllDefault
              onChatSkill={(skill) =>
                startChat(
                  t("course.skills.chat_prompt", {
                    name: skill.name,
                    description: skill.description || "",
                  }),
                )
              }
            />
          ) : activeTab === "knowledge" ? (
            <CourseKnowledgePanel course={course} scope="course" />
          ) : activeTab === "worked-examples" ? (
            <CourseWorkedExamples course={course} trainer />
          ) : (
          <CourseReview
            course={course}
            tab={activeTab}
            onPracticeSkill={
              canSwitchRole
                ? (skillKey) => {
                    switchRole("student");
                    setSessionSkill(skillKey);
                    setSessionCandidates([]);
                    setLearnTab("session");
                  }
                : undefined
            }
          />
          )
        ) : activeTab === "path" ? (
          <CourseLearningPath
            course={course}
            focusSkill={focusSkill}
            onOpenLernseite={openLearningPage}
            onQuizSkill={(skill) => startSession(skill)}
            onChatSkill={(skill) =>
              startChat(
                t("course.skills.chat_prompt", {
                  name: skill.name,
                  description: skill.description || "",
                }),
              )
            }
            onSelectSkill={(skillKey) => {
              setSelectedSkill(skillKey);
              setLearnTab("skills");
            }}
            onOpenMaterial={() => setLearnTab("material")}
            onOpenWorkedExample={openWorkedExample}
          />
        ) : activeTab === "progress" ? (
          <CourseKnowledgePanel
            course={course}
            scope="learner"
            framed={false}
            onOpenSkill={(skillKey) => {
              setSelectedSkill(skillKey);
              setLearnTab("skills");
            }}
          />
        ) : activeTab === "skills" ? (
          <CourseSkills
            course={course}
            selectedSkill={selectedSkill}
            onSelectSkill={setSelectedSkill}
            onFocusSkill={(skill) => {
              setFocusSkill(skill.key);
              setLearnTab("path");
            }}
            onOpenMaterial={() => setLearnTab("material")}
            onViewMaterial={trackMaterialFile}
            onOpenLernseite={openLearningPage}
            onQuizSkill={(skill) => startSession(skill)}
            onChatSkill={(skill) =>
              startChat(
                t("course.skills.chat_prompt", {
                  name: skill.name,
                  description: skill.description || "",
                }),
              )
            }
            onOpenWorkedExample={openWorkedExample}
          />
        ) : activeTab === "tree" ? (
          <CourseSkillTree
            course={course}
            onOpenMaterial={() => setLearnTab("material")}
            onViewMaterial={trackMaterialFile}
            onFocusSkill={(skill) => {
              setFocusSkill(skill.key);
              setLearnTab("path");
            }}
            onOpenLernseite={openLearningPage}
            onQuizSkill={(skill) => startSession(skill)}
            onChatSkill={(skill) =>
              startChat(
                t("course.skills.chat_prompt", {
                  name: skill.name,
                  description: skill.description || "",
                }),
              )
            }
            onOpenWorkedExample={openWorkedExample}
          />
        ) : activeTab === "session" ? (
          <CoursePracticeSession
            course={course}
            focusSkill={sessionSkill}
            candidates={sessionCandidates}
            onClose={() => {
              setSessionCandidates([]);
              setLearnTab("path");
            }}
          />
        ) : activeTab === "mistakes" ? (
          <CourseMistakes
            course={course}
            onRetry={(ids) => {
              setSessionSkill("");
              setSessionCandidates(ids);
              setLearnTab("session");
            }}
          />
        ) : activeTab === "quiz" ? (
          <CourseQuiz
            key={quizSkill || "all"}
            course={course}
            initialSkill={quizSkill}
          />
        ) : activeTab === "worked-examples" ? (
          <CourseWorkedExamples
            course={course}
            trainer={trainer}
            initialExampleId={trainer ? "" : workedExampleId}
          />
        ) : activeTab === "material" ? (
          <CourseMaterial
            course={course}
            onViewMaterial={trackMaterialFile}
          />
        ) : (
          <CourseLernseiten
            course={course}
            selectedUrl={lernseiteUrl}
            onCompletePage={(entry) =>
              trackMaterial({
                kind: "lernseite",
                item: entry.url,
                skill: entry.skill || "",
                completed: true,
              })
            }
            onSelect={(url) => {
              if (!url) {
                setLernseiteUrl("");
                return;
              }
              const entry = course.lernseiten.find((row) => row.url === url);
              if (entry) openLearningPage(entry);
              else setLernseiteUrl(url);
            }}
          />
        )}
          </div>
        </InfoLayout>
      </div>
        {role === "student" && (
          <CourseProgressSidebar
            course={course}
            onSelectSkill={(skillKey) => {
              setSelectedSkill(skillKey);
              setLearnTab("skills");
            }}
          />
        )}
        <ChatFilePreviewPanel />
      </div>
    </CourseProgressProvider>,
  );
}
