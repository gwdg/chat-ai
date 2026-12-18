import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useSelector } from "react-redux";

import { chatCompletions } from "../apis/chatCompletions";
import {
  ensureCourseSynced,
  getCourseProfile,
  getMyKnowledgeTrace,
} from "../apis/saiaGaia";
import { modelSupportsTools } from "../apis/agentEndpoints";
import { useToast } from "./useToast";
import { extractMessageText } from "../utils/conversationSummary";
import { getDefaultChatAIModel } from "../utils/conversationUtils";
import { loadCourse } from "../utils/courseCatalog";
import { courseProgressReport } from "../utils/courseProgress";
import { knowledgeReport, normalizeKnowledgeTrace } from "../utils/courseKnowledge";
import { useCourseProgressConsent } from "./useCourseProgressConsent";
import {
  addExam as addExamToPlanner,
  addNextAction as addNextActionToPlanner,
  readPlanner,
  removeExam as removeExamFromPlanner,
  removeNextAction as removeNextActionFromPlanner,
  toggleNextAction as toggleNextActionInPlanner,
  upcomingItems,
  writePlanner,
} from "../utils/coursePlanner";
import { readAllCoursePlans, writeCoursePlan } from "./useCoursePlan";
import { selectTimeout, selectUserSettings } from "../Redux/reducers/userSettingsReducer";

const MAX_TOOL_ROUNDS = 6;

const COURSE_META_TOOLS = [
  {
    type: "function",
    function: {
      name: "list_courses",
      description:
        "List every course the user follows, with its id, title and description.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "get_course_planner",
      description:
        "Read the local course planner: per-course learning plans (goal date, weekly sessions, focus, notes), exams and open next actions, sorted by date.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "get_course_overview",
      description:
        "Load the followed courses and report their skill, question, learning-page and topic counts next to the learning plan.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "get_course_progress",
      description:
        "Read the learner's own skill levels for one course: which skills are mastered, practised, not started or due for repetition, with the topic grouping. Use this for questions like what the learner can already do in a course. The course can be an id or a title. Set include_gain when the user asks whether they improved or how much they gained; it adds the traced initial and final level per skill.",
      parameters: {
        type: "object",
        properties: {
          course: {
            type: "string",
            description: "Course id or title, for example c-programmierung.",
          },
          include_gain: {
            type: "boolean",
            description:
              "Add the BKT learning gain and initial/final level per practised skill.",
          },
        },
        required: ["course"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "update_course_plan",
      description:
        "Store the learning plan for one course. Only the fields that are given are changed.",
      parameters: {
        type: "object",
        properties: {
          courseId: { type: "string", description: "The course id." },
          goalDate: {
            type: "string",
            description: "Exam or goal date as YYYY-MM-DD, or an empty string.",
          },
          weeklySessions: {
            type: "integer",
            description: "Sessions per week, 1 to 7.",
          },
          focusSkill: {
            type: "string",
            description: "Skill key to focus on, or an empty string.",
          },
          notes: { type: "string", description: "Free-form plan note." },
        },
        required: ["courseId"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "add_exam",
      description:
        "Add an exam or deadline to the local course planner. Ask for the course and date when they are missing.",
      parameters: {
        type: "object",
        properties: {
          courseId: { type: "string", description: "The course id." },
          title: { type: "string", description: "Exam or deadline title." },
          date: { type: "string", description: "Date as YYYY-MM-DD." },
          note: { type: "string", description: "Optional note." },
        },
        required: ["title", "date"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "add_next_action",
      description:
        "Add a next step or task to the local course planner.",
      parameters: {
        type: "object",
        properties: {
          courseId: { type: "string", description: "The course id." },
          text: { type: "string", description: "What to do next." },
          due: { type: "string", description: "Optional due date YYYY-MM-DD." },
        },
        required: ["text"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "complete_next_action",
      description: "Mark one planned next action as done or open again.",
      parameters: {
        type: "object",
        properties: {
          id: { type: "string", description: "The next-action id." },
          done: { type: "boolean" },
        },
        required: ["id"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "remove_planner_item",
      description: "Remove one exam or next action from the local planner.",
      parameters: {
        type: "object",
        properties: {
          kind: { type: "string", enum: ["exam", "next"] },
          id: { type: "string", description: "The entry id." },
        },
        required: ["kind", "id"],
      },
    },
  },
];

const courseTitle = (courses, courseId) =>
  (courses || []).find((course) => course.id === courseId)?.title || courseId;

function buildSystemPrompt({ courses, planner, modelId }) {
  const today = new Date().toISOString().slice(0, 10);
  const plans = readAllCoursePlans((courses || []).map((course) => course.id));
  const items = upcomingItems(planner, courses);
  return `You are the Course Meta chat in GAIA, a planning assistant across ALL of the user's courses. You are not a single-course tutor: compare courses, keep the overall plan coherent and say what to do next.

Today is ${today}. The user's followed courses: ${JSON.stringify(
    (courses || []).map((course) => ({
      id: course.id,
      title: course.title,
      description: course.description,
    })),
  )}.

Per-course learning plans: ${JSON.stringify(plans)}.
Local planner (exams, open next actions): ${JSON.stringify(
    items.map((item) => ({
      kind: item.kind,
      id: item.id,
      courseId: item.courseId,
      course: item.courseTitle,
      title: item.title || item.text,
      date: item.date,
      daysLeft: item.daysLeft,
      overdue: item.overdue,
    })),
  )}.
Planner note: ${JSON.stringify(planner?.notes || "")}.

The planner is stored in this browser. Use the tools for the live state instead of repeating this snapshot when the user changed something. When the user asks to enter a plan, exam, deadline, focus or "what's next", call update_course_plan, add_exam or add_next_action with the values they gave; ask for a missing course or date instead of inventing one. Confirm what was stored in one short sentence. You may suggest a plan, but do not claim an exam date, deadline or course exists unless a tool returned it.

When the user asks what they can already do in a course, which skills are strong or weak, or where they stand, call get_course_progress with that course. It returns the learner's own levels and the topic grouping. When they ask whether they improved or how much they gained, set include_gain: true; it adds the traced initial and final level per practised skill. Never invent a level, a gain, a mastered skill or a progress value. Without the chat-content consent (or with the progress service down) the answer must say that levels and gains are unavailable and may still name the course's skills from the tool result; do not guess them.

Link a course as [<course title>](/course/<course id>). Student help: /gaia/studierende.html, teacher help: /gaia/lehrende.html.

Answer in the user's language. Be concrete: name the course, the next step and the date. Do not invent progress, grades or course content. If the user asks about skill levels or course analytics, explain that those live on the course page, and link the course. Do not ask for passwords or personal data.

The current model is ${modelId}.`;
}

export function createCourseToolRunner({ courses, consent }) {
  const courseIds = new Set((courses || []).map((course) => course.id));
  const normalize = (value) =>
    String(value || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "");
  const resolveCourse = (value) => {
    const needle = String(value || "").trim().toLowerCase();
    const needleKey = normalize(needle);
    if (!needle) return null;
    const list = courses || [];
    const exactId = list.find(
      (course) => String(course.id || "").toLowerCase() === needle,
    );
    if (exactId) return exactId;
    const exactTitle = list.find(
      (course) => String(course.title || "").toLowerCase() === needle,
    );
    if (exactTitle) return exactTitle;
    const contains = list.find((course) =>
      String(course.title || "").toLowerCase().includes(needle),
    );
    if (contains) return contains;
    // A learner often writes a slightly different spelling ("C-programmieren"
    // for "C-Programmierung"). Match the first letters of the normalised title
    // before giving up, so the tool still finds the course.
    const prefix = needleKey.slice(0, Math.min(8, needleKey.length));
    if (prefix.length < 4) return null;
    return (
      list.find((course) => normalize(course.title).startsWith(prefix)) ||
      null
    );
  };
  const validCourse = (courseId) => {
    const id = String(courseId || "").trim();
    return id && courseIds.has(id) ? id : "";
  };
  return async function runCourseTool(name, args = {}) {
    switch (name) {
      case "list_courses":
        return JSON.stringify(
          (courses || []).map((course) => ({
            id: course.id,
            title: course.title,
            description: course.description,
          })),
        );
      case "get_course_planner":
        return JSON.stringify({
          plans: readAllCoursePlans([...courseIds]),
          planner: readPlanner(),
          upcoming: upcomingItems(readPlanner(), courses),
        });
      case "get_course_overview": {
        const rows = [];
        for (const course of courses || []) {
          try {
            const loaded = await loadCourse(course.id);
            rows.push({
              id: course.id,
              title: course.title,
              skills: loaded.stats?.skills ?? 0,
              questions: loaded.stats?.questions ?? 0,
              lernseiten: loaded.stats?.lernseiten ?? 0,
              topics: loaded.stats?.topics ?? 0,
              plan: readAllCoursePlans([course.id])[0],
            });
          } catch (error) {
            rows.push({
              id: course.id,
              title: course.title,
              error: error?.message || "Could not load the course.",
            });
          }
        }
        return JSON.stringify(rows);
      }
      case "get_course_progress": {
        const course = resolveCourse(args.course);
        if (!course) {
          return `Unknown course "${args.course}"; call list_courses first.`;
        }
        let loaded;
        try {
          loaded = await loadCourse(course.id);
        } catch (error) {
          return `Could not load ${course.title || course.id}: ${
            error?.message || error
          }`;
        }
        if (!consent) {
          return JSON.stringify(
            courseProgressReport(loaded, null, { consent: false }),
          );
        }
        try {
          const profile = await getCourseProfile(
            loaded.id,
            (loaded.skillsDoc?.skills || []).map((skill) => skill.key),
          );
          let report = courseProgressReport(loaded, profile);
          if (args.include_gain) {
            try {
              await ensureCourseSynced(loaded);
              const trace = await getMyKnowledgeTrace(loaded.id, {
                includeCurves: false,
              });
              report = {
                ...report,
                learningGain: knowledgeReport(
                  normalizeKnowledgeTrace(trace, "learner"),
                ),
              };
            } catch (gainError) {
              report = {
                ...report,
                learningGainError:
                  gainError?.code === "TOOL_UNAVAILABLE"
                    ? "Knowledge tracing is not available on this deployment."
                    : "The learning gain could not be loaded.",
              };
            }
          }
          return JSON.stringify(report);
        } catch (error) {
          const report = courseProgressReport(loaded, null, { consent: true });
          return JSON.stringify({
            ...report,
            error:
              error?.message ||
              "The learning progress could not be loaded.",
          });
        }
      }
      case "update_course_plan": {
        const id = validCourse(args.courseId);
        if (!id) return "Unknown course id; call list_courses first.";
        const patch = {};
        if (args.goalDate !== undefined) patch.goalDate = String(args.goalDate || "");
        if (args.weeklySessions !== undefined) {
          const value = Number(args.weeklySessions);
          if (Number.isFinite(value)) {
            patch.weeklySessions = Math.min(7, Math.max(1, Math.round(value)));
          }
        }
        if (args.focusSkill !== undefined) {
          patch.focusSkill = String(args.focusSkill || "");
        }
        if (args.notes !== undefined) patch.notes = String(args.notes || "");
        const next = writeCoursePlan(id, patch);
        return `Stored the plan for ${courseTitle(courses, id)}: ${JSON.stringify(next)}`;
      }
      case "add_exam": {
        const title = String(args.title || "").trim();
        const date = String(args.date || "").trim();
        if (!title || !date) return "An exam needs a title and a date (YYYY-MM-DD).";
        const courseId = validCourse(args.courseId);
        const planner = addExamToPlanner(readPlanner(), {
          courseId,
          title,
          date,
          note: String(args.note || ""),
        });
        writePlanner(planner);
        return `Added the exam "${title}" on ${date}${
          courseId ? ` for ${courseTitle(courses, courseId)}` : ""
        }.`;
      }
      case "add_next_action": {
        const text = String(args.text || "").trim();
        if (!text) return "A next action needs text.";
        const courseId = validCourse(args.courseId);
        const planner = addNextActionToPlanner(readPlanner(), {
          courseId,
          text,
          due: String(args.due || ""),
        });
        writePlanner(planner);
        return `Added "${text}"${courseId ? ` for ${courseTitle(courses, courseId)}` : ""}.`;
      }
      case "complete_next_action": {
        const id = String(args.id || "").trim();
        if (!id) return "A next-action id is required.";
        writePlanner(toggleNextActionInPlanner(readPlanner(), id, args.done));
        return `Updated next action ${id}.`;
      }
      case "remove_planner_item": {
        const id = String(args.id || "").trim();
        if (!id) return "An entry id is required.";
        writePlanner(
          args.kind === "exam"
            ? removeExamFromPlanner(readPlanner(), id)
            : removeNextActionFromPlanner(readPlanner(), id),
        );
        return `Removed ${args.kind || "next"} ${id}.`;
      }
      default:
        return `Unknown tool: ${name}`;
    }
  };
}

/**
 * The Course Meta chat's send function. It reuses the normal chat transport and
 * tool loop but keeps a course-only system prompt, so it never mixes app
 * administration into a study plan.
 */
export function useCourseMetaChatSend(modelsData = [], courses = []) {
  const timeout = useSelector(selectTimeout);
  const userSettings = useSelector(selectUserSettings);
  const consent = useCourseProgressConsent();
  const { t } = useTranslation();
  const { notifySuccess } = useToast();

  return useCallback(
    async ({ localState, setLocalState }) => {
      if (!setLocalState) return;

      const modelId =
        (typeof localState.settings?.model === "string"
          ? localState.settings.model
          : localState.settings?.model?.id) ||
        getDefaultChatAIModel(userSettings);
      if (!modelId) {
        setLocalState((prev) => ({
          ...prev,
          messages: [
            ...prev.messages,
            {
              role: "assistant",
              content: [{ type: "text", text: "" }],
              loading: false,
              meta: { error: t("course.meta.no_model") },
              createdAt: Date.now(),
            },
            { role: "user", content: [{ type: "text", text: "" }] },
          ],
        }));
        return;
      }

      const history = localState.messages
        .filter(
          (message) => message.role === "user" || message.role === "assistant",
        )
        .map((message) => ({
          role: message.role,
          content: extractMessageText(message).trim(),
        }))
        .filter((message) => message.content.length > 0);

      const runTool = createCourseToolRunner({ courses, consent });
      const payload = {
        settings: {
          model: { id: modelId, name: modelId },
          temperature: localState.settings?.temperature ?? 0.5,
          top_p: localState.settings?.top_p ?? 0.5,
          enable_tools: false,
          tools: {},
          ...(modelSupportsTools({ id: modelId })
            ? {
                function_tools: COURSE_META_TOOLS,
                tool_choice: "auto",
              }
            : {}),
        },
        messages: [
          {
            role: "system",
            content: buildSystemPrompt({
              courses,
              planner: readPlanner(),
              modelId,
            }),
          },
          ...history,
        ],
      };

      const conversationId = localState.id;
      const timeoutMs =
        timeout >= 5000 && timeout <= 900000 ? timeout : 300000;

      setLocalState((prev) => {
        const now = Date.now();
        const messages = [...prev.messages];
        const lastIndex = messages.length - 1;
        if (messages[lastIndex]?.role === "user" && !messages[lastIndex].createdAt) {
          messages[lastIndex] = { ...messages[lastIndex], createdAt: now };
        }
        return {
          ...prev,
          messages: [
            ...messages,
            {
              role: "assistant",
              content: [{ type: "text", text: "" }],
              loading: true,
              createdAt: now,
            },
            { role: "user", content: [{ type: "text", text: "" }] },
          ],
        };
      });

      let accumulated = "";
      let errorMeta = null;
      let wrotePlan = false;

      const updateAssistant = () =>
        setLocalState((prev) => {
          if (prev.id !== conversationId) return prev;
          const messages = [...prev.messages];
          const index = messages.length - 2;
          if (messages[index]?.role !== "assistant") return prev;
          messages[index] = {
            ...messages[index],
            content: [{ type: "text", text: accumulated }],
          };
          return { ...prev, messages };
        });

      try {
        for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
          const toolCalls = [];
          let roundText = "";

          for await (const chunk of chatCompletions(payload, timeoutMs, true)) {
            const delta = chunk?.choices?.[0]?.delta;
            if (typeof delta?.content === "string" && delta.content) {
              roundText += delta.content;
              accumulated += delta.content;
              updateAssistant();
            }
            for (const call of delta?.tool_calls ?? []) {
              const index = call.index ?? 0;
              const entry =
                toolCalls[index] ||
                (toolCalls[index] = {
                  id: "",
                  type: "function",
                  function: { name: "", arguments: "" },
                });
              if (call.id) entry.id = call.id;
              if (call.function?.name) entry.function.name += call.function.name;
              if (call.function?.arguments) {
                entry.function.arguments += call.function.arguments;
              }
            }
          }

          const calls = toolCalls.filter(Boolean);
          if (calls.length === 0) break;

          payload.messages.push({
            role: "assistant",
            content: roundText || null,
            tool_calls: calls.map((call, index) => {
              if (!call.id) call.id = `call_${round}_${index}`;
              return call;
            }),
          });

          for (const call of calls) {
            let result;
            try {
              const args = call.function.arguments
                ? JSON.parse(call.function.arguments)
                : {};
              if (
                [
                  "add_exam",
                  "add_next_action",
                  "update_course_plan",
                  "complete_next_action",
                  "remove_planner_item",
                ].includes(call.function.name)
              ) {
                wrotePlan = true;
              }
              result = await runTool(call.function.name, args);
            } catch (toolError) {
              result = `Tool error: ${toolError.message}`;
            }
            payload.messages.push({
              role: "tool",
              tool_call_id: call.id,
              content: typeof result === "string" ? result : JSON.stringify(result),
            });
          }
        }
      } catch (error) {
        if (error?.name !== "AbortError") {
          console.error("Course Meta chat failed", error);
          errorMeta = { error: error?.message || t("course.meta.error") };
        }
      } finally {
        setLocalState((prev) => {
          if (prev.id !== conversationId) return prev;
          const messages = [...prev.messages];
          const index = messages.length - 2;
          if (messages[index]?.role !== "assistant") return prev;
          if (!messages[index].loading) return prev;
          messages[index] = {
            ...messages[index],
            content: accumulated
              ? [{ type: "text", text: accumulated }]
              : messages[index].content,
            loading: false,
            ...(errorMeta ? { meta: errorMeta } : {}),
          };
          return { ...prev, messages };
        });
        if (wrotePlan) notifySuccess(t("course.meta.saved"));
      }
    },
    [consent, courses, modelsData, notifySuccess, t, timeout, userSettings],
  );
}
