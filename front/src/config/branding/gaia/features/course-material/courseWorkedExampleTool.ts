import { ensureCourse } from "../../../../../utils/courseCatalog";
import {
  COURSE_WORKED_EXAMPLE_TOOL,
  formatWorkedExampleToolResult,
  pickCourseWorkedExample,
} from "./courseWorkedExamplePrompt";

const DESCRIPTION = [
  "Show one of this course's worked examples (guided step-by-step examples, Musterbeispiele) to the learner as a card.",
  "Call it when the learner asks for a worked example, a guided example, or help working through an example for a skill.",
  "Pass search with the learner's own words, or skill with a skill key or name, to choose a suitable example.",
  "The card loads the example from the course and links to its player on the course page, so never copy its steps or questions into the reply. Put the returned block exactly once at the end of your reply.",
].join(" ");

const PARAMETERS = {
  type: "object",
  properties: {
    search: {
      type: "string",
      description:
        "Words from the learner's request (a topic, term or phrase). Omit for any worked example.",
    },
    skill: {
      type: "string",
      description:
        "A skill key or skill name of this course, when the learner names one.",
    },
  },
  additionalProperties: false,
};

/**
 * The `show_course_worked_example` function tool for one course chat.
 */
export function courseWorkedExampleTool({ courseId } = {}) {
  const id = String(courseId || "").trim();
  if (!id) return null;

  return {
    definitions: [
      {
        type: "function",
        function: {
          name: COURSE_WORKED_EXAMPLE_TOOL,
          description: DESCRIPTION,
          parameters: PARAMETERS,
        },
      },
    ],
    run: async (name: string, args: Record<string, unknown> = {}) => {
      if (name !== COURSE_WORKED_EXAMPLE_TOOL) {
        throw new Error(`Unknown tool: ${name}`);
      }
      let course;
      try {
        course = await ensureCourse(id);
      } catch {
        return "The course's worked examples could not be loaded right now. Tell the learner that the example is unavailable and offer the course page instead.";
      }
      const example = pickCourseWorkedExample(course, args || {});
      if (!example) {
        return "This course has no worked examples. Tell the learner so and offer the course page instead.";
      }
      return formatWorkedExampleToolResult({ course, example });
    },
  };
}
