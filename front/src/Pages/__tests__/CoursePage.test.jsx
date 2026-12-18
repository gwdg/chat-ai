import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router";

import i18n from "../../i18n";
import {
  buildCourseStats,
  parseQuizDocument,
  parseSkillsDocument,
} from "../../utils/gaiaContent";

const mocks = vi.hoisted(() => ({
  importConversation: vi.fn().mockResolvedValue(undefined),
  loadCourse: vi.fn(),
  loadCourseDocument: vi.fn(),
  setOverride: vi.fn(),
  brand: { brandId: "gaia" },
  profile: {
    overall: 5,
    skills: [
      {
        skill: "hello_world",
        level: 5,
        attempts: 1,
        correct: 1,
        next_review: null,
      },
    ],
  },
  statistics: {
    course: "c",
    participants: 2,
    attempts: 4,
    correct: 3,
    correct_rate: 0.75,
    average_level: 5.0,
    score_bands: [
      { min: 0, max: 2, students: 0 },
      { min: 2, max: 4, students: 1 },
      { min: 4, max: 6, students: 1 },
      { min: 6, max: 8, students: 0 },
      { min: 8, max: 10, students: 0 },
    ],
    skills: [
      {
        skill: "hello_world",
        students: 2,
        attempts: 4,
        correct: 3,
        correct_rate: 0.75,
        average_level: 5.0,
      },
    ],
    questions: [
      {
        question: "question-1",
        skills: ["hello_world"],
        served: 4,
        students: 2,
        attempts: 4,
        correct: 3,
        correct_rate: 0.75,
        quality: "good",
        last_attempt: 100,
      },
    ],
  },
}));

vi.mock("react-router", async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, useParams: () => ({ courseId: "c" }) };
});

vi.mock("react-redux", () => ({
  useSelector: (selector) =>
    selector({ user_settings: {}, interface_settings: {} }),
}));

vi.mock("../../config/BrandProvider", () => ({
  useBrand: () => ({
    brand: { name: "GAIA" },
    brandId: mocks.brand.brandId,
    canChangeBrand: true,
    setOverride: mocks.setOverride,
  }),
}));

vi.mock("../../apis/saiaGaia", () => ({
  ensureCourseSynced: vi.fn().mockResolvedValue({}),
  getCourseProfile: vi.fn().mockResolvedValue(mocks.profile),
  getCourseStatistics: vi.fn().mockResolvedValue(mocks.statistics),
  getCourseKnowledgeTrace: vi.fn().mockResolvedValue({
    scope: "course",
    summary: {},
    skills: [],
    questions: [],
    curves: { overall: [], skills: {} },
  }),
  getMyKnowledgeTrace: vi.fn().mockResolvedValue({
    scope: "learner",
    summary: {},
    skills: [],
    questions: [],
    curves: { overall: [], skills: {} },
  }),
  getLearningRecommendations: vi.fn().mockResolvedValue({ skills: [] }),
}));

vi.mock("../../hooks/useImportConversation", () => ({
  useImportConversation: () => mocks.importConversation,
}));

vi.mock("../../hooks/useToast", () => ({
  useToast: () => ({ notifyError: vi.fn(), notifySuccess: vi.fn() }),
}));

vi.mock("../../hooks/useCourseProgressConsent", () => ({
  useCourseProgressConsent: () => true,
}));

vi.mock("../../hooks/useUpdateModelsData", () => ({
  useUpdateModelsData: () => [],
}));

vi.mock("../../hooks/useUpdateUserData", () => ({
  useUpdateUserData: () => ({}),
}));

vi.mock("../../components/Header/Header", () => ({ default: () => null }));
vi.mock("../../components/Header/AnnouncementBar", () => ({
  default: () => null,
}));
vi.mock("../../components/Footer/CollapsibleFooter", () => ({
  default: () => null,
}));
vi.mock("../../components/Sidebar/SidebarWrapper", () => ({
  default: () => <div data-testid="app-sidebar" />,
}));

vi.mock("../../utils/courseCatalog", () => ({
  loadCourse: mocks.loadCourse,
  loadCourseDocument: mocks.loadCourseDocument,
}));

vi.mock("../../components/Layout/AppFrame", () => ({
  default: ({ children }) => (
    <div>
      <div data-testid="app-sidebar" />
      {children}
    </div>
  ),
}));

import CoursePage from "../CoursePage";

const skillsDoc = parseSkillsDocument({
  topics: [{ key: "intro", name: "Intro", description: "Basics" }],
  skills: [
    {
      key: "hello_world",
      topic_key: "intro",
      name: "Hello world",
      description: "Write your first program.",
      prerequisites: [],
    },
  ],
});

const quizDoc = parseQuizDocument({
  questions: [
    {
      type: "single_choice",
      question: "Which answer is correct?",
      answers: ["Wrong", "Right"],
      correct: [2],
      skills: ["hello_world"],
    },
  ],
});

const lernseiten = [
  {
    skill: "hello_world",
    file: "lernseiten/page.html",
    url: "https://raw.example/page.html",
    title: "Page one",
  },
];

const course = {
  id: "c",
  title: "C-Programmierung",
  subtitle: "Skills and quiz",
  personaPath: "courses/c.json",
  personaUrl: "https://raw.example/courses/c.json",
  persona: {
    title: "C-Programmierung",
    messages: [{ role: "system", content: "Tutor" }],
  },
  entry: { category: "courses" },
  baseUrl: "https://raw.example/courses/c/",
  skillsDoc,
  quizDoc,
  questions: quizDoc.questions,
  groups: skillsDoc.groups,
  overviews: {
    skills: "https://raw.example/courses/c/skills.html",
    quiz: "https://raw.example/courses/c/quiz.html",
  },
  lernseiten,
  stats: buildCourseStats({ skillsDoc, quizDoc, lernseiten }),
};

beforeEach(async () => {
  await i18n.changeLanguage("en");
  mocks.importConversation.mockClear();
  mocks.setOverride.mockClear();
  mocks.brand.brandId = "gaia";
  mocks.loadCourse.mockReset();
  mocks.loadCourse.mockResolvedValue(course);
  mocks.loadCourseDocument.mockReset();
  mocks.loadCourseDocument.mockResolvedValue("<html>overview</html>");
});

const renderPage = () =>
  render(
    <MemoryRouter>
      <CoursePage />
    </MemoryRouter>,
  );

describe("CoursePage", () => {
  it("loads the course and lists its skills and statistics", async () => {
    renderPage();

    expect(
      await screen.findByRole("heading", { level: 1, name: "C-Programmierung" }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("app-sidebar")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Back to chat" }),
    ).not.toBeInTheDocument();
    const skillsPanel = document.querySelector('[data-guide="course-skills"]');
    expect(within(skillsPanel).getByText("Hello world")).toBeInTheDocument();
    expect(screen.getByText("1 topics")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Help" }),
    ).toHaveAttribute("href", "/gaia/studierende.html");

    fireEvent.click(screen.getByRole("tab", { name: "Quiz" }));

    expect(screen.getByText("Which answer is correct?")).toBeInTheDocument();
  });

  it("gives a learner a progress tab with the knowledge trace", async () => {
    renderPage();

    await screen.findByRole("heading", { level: 1, name: "C-Programmierung" });
    fireEvent.click(screen.getByRole("tab", { name: "Progress" }));

    expect(
      await screen.findByText("Your learning progress"),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("tab", { name: "Knowledge" }),
    ).not.toBeInTheDocument();
  });

  it("starts the course chat with the course persona", async () => {
    renderPage();

    await screen.findByRole("heading", { level: 1, name: "C-Programmierung" });
    fireEvent.click(
      screen.getByRole("button", { name: /start course chat/i }),
    );

    await waitFor(() => expect(mocks.importConversation).toHaveBeenCalled());
    const [persona, inline, topicId, options] =
      mocks.importConversation.mock.calls[0];
    expect(persona.messages[0].role).toBe("system");
    expect(inline).toBe(false);
    expect(topicId).toBeNull();
    expect(options.persona).toMatchObject({
      title: "C-Programmierung",
      courseId: "c",
    });
  });

  it("gives a trainer the analytics and the review pages", async () => {
    mocks.brand.brandId = "gaia-tutor";
    renderPage();

    await screen.findByRole("heading", { level: 1, name: "C-Programmierung" });
    // A teaching account starts in the review view; the analytics tab is first.
    expect(await screen.findByText("Participants")).toBeInTheDocument();
    expect(screen.getByText("Question quality")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Help" }),
    ).toHaveAttribute("href", "/gaia/lehrende.html");

    fireEvent.click(screen.getByRole("tab", { name: "Skills" }));

    expect(await screen.findByText("Coverage")).toBeInTheDocument();
    expect(mocks.loadCourseDocument).toHaveBeenCalledWith(
      "https://raw.example/courses/c/skills.html",
    );
  });

  it("gives a trainer a knowledge tab with the aggregate trace", async () => {
    mocks.brand.brandId = "gaia-tutor";
    renderPage();

    await screen.findByRole("heading", { level: 1, name: "C-Programmierung" });
    fireEvent.click(screen.getByRole("tab", { name: "Knowledge" }));

    expect(await screen.findByText("Knowledge tracing")).toBeInTheDocument();
    expect(
      screen.queryByRole("tab", { name: "Progress" }),
    ).not.toBeInTheDocument();
  });

  it("offers the role switch for the test phase and hides review from students", async () => {
    renderPage();

    await screen.findByRole("heading", { level: 1, name: "C-Programmierung" });
    expect(
      screen.queryByRole("tab", { name: "Analytics" }),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Trainer view" }));

    expect(mocks.setOverride).toHaveBeenCalledWith("gaia-tutor");
    expect(
      await screen.findByRole("tab", { name: "Analytics" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Review" }),
    ).not.toBeInTheDocument();
  });

  it("offers a retry when the course cannot be loaded", async () => {
    mocks.loadCourse.mockRejectedValue(new Error("boom"));
    renderPage();

    expect(
      await screen.findByText("The course could not be loaded."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /retry/i })).toBeInTheDocument();
  });
});
