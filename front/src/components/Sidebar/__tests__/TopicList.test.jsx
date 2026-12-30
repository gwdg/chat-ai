import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import TopicList, {
  CREATED_TOPIC_ID,
  DATE_TOPIC_ID,
  PINNED_COLLAPSE_ID,
  SIZE_TOPIC_ID,
  UNSORTED_TOPIC_ID,
  dateBucketCollapseId,
  sortTopics,
} from "../TopicList";
import {
  collapseTopics,
  expandTopics,
  setTopicSort,
  toggleTopic,
} from "../../../Redux/reducers/interfaceSettingsSlice";

const reduxMocks = vi.hoisted(() => ({
  collapsed: [],
  topicSort: "created",
  pathname: "/",
  dispatch: vi.fn(),
}));

vi.mock("react-redux", () => ({
  useDispatch: () => reduxMocks.dispatch,
  useSelector: (selector) =>
    selector({
      interface_settings: {
        collapsed_topics: reduxMocks.collapsed,
        topic_sort: reduxMocks.topicSort,
      },
    }),
}));
vi.mock("react-router", () => ({
  useLocation: () => ({ pathname: reduxMocks.pathname }),
}));
vi.mock("../../../modals/ModalContext", () => ({
  useModal: () => ({ openModal: vi.fn() }),
}));

const renderConversationRow = (conv, options = {}) => (
  <div
    data-testid={`conv-${conv.id}`}
    data-leading-dash={options.leadingDash === true ? "true" : "false"}
    data-accent={options.accentHex ?? ""}
    data-flush={options.flush === true ? "true" : "false"}
    data-neutral={options.neutral === true ? "true" : "false"}
  >
    {conv.title}
  </div>
);

const baseProps = {
  topics: [],
  pinnedTopics: [],
  pinnedConversations: [],
  conversationsByTopic: new Map(),
  unsortedConversations: [],
  sizeConversations: [],
  onCreateTopic: vi.fn(),
  onRenameTopic: vi.fn(),
  onDeleteTopic: vi.fn(),
  onToggleTopicPinned: vi.fn(),
  onDeleteUnsortedChats: vi.fn(),
  onOpenTopic: vi.fn(),
  onNewConversation: vi.fn(),
  draggingConversationId: null,
  dragOverTopicId: null,
  onDragEnterTopic: vi.fn(),
  onDragLeaveTopic: vi.fn(),
  onDropTopic: vi.fn(),
  renderConversationRow,
  dateGroups: [],
  creationDateGroups: [],
  isDark: false,
  grouping: "topic",
};

const pinnedChat = { id: "c1", title: "Pinned chat", lastModified: 1 };
const pinnedTopic = { id: "t1", name: "Pinned topic", color: "#B4388D" };

beforeEach(() => {
  reduxMocks.collapsed = [];
  reduxMocks.topicSort = "created";
  reduxMocks.pathname = "/";
  reduxMocks.dispatch.mockClear();
});

describe("TopicList topic row new chat", () => {
  it("starts a new chat in the topic from its + button, inheriting its settings", () => {
    const onNewConversation = vi.fn();
    render(
      <TopicList
        {...baseProps}
        onNewConversation={onNewConversation}
        topics={[{ id: "t1", name: "Project", color: "violet" }]}
      />,
    );

    const add = document.querySelector('[data-guide="topic-new-chat"]');
    expect(add).toHaveAttribute(
      "title",
      "New chat in this topic (inherits its settings)",
    );
    fireEvent.click(add);
    expect(onNewConversation).toHaveBeenCalledWith("t1");
  });
});

describe("TopicList pinned variant", () => {
  it("renders only the pinned topics and chats", () => {
    render(
      <TopicList
        {...baseProps}
        variant="pinned"
        topics={[{ id: "t9", name: "Other topic", color: "violet" }]}
        pinnedTopics={[pinnedTopic]}
        pinnedConversations={[pinnedChat]}
      />,
    );

    expect(screen.getByTestId("conv-c1")).toBeInTheDocument();
    expect(screen.getByText("Pinned topic")).toBeInTheDocument();
    expect(screen.queryByText("Other topic")).not.toBeInTheDocument();
    expect(
      document.querySelector('[data-guide="pinned-items"]'),
    ).not.toBeNull();
  });

  it("marks pinned chats with a dash instead of a group marker", () => {
    const { container } = render(
      <TopicList
        {...baseProps}
        variant="pinned"
        pinnedConversations={[pinnedChat]}
      />,
    );

    expect(screen.getByTestId("conv-c1").dataset.leadingDash).toBe("true");

    // No chevron on the chat row and no vertical connector line.
    const chatRow = screen.getByTestId("conv-c1");
    expect(container.querySelector(".border-l")).toBeNull();
    expect(chatRow.closest('[aria-expanded]')).toBeNull();
  });

  it("owns no header or collapse toggle of its own", () => {
    render(
      <TopicList
        {...baseProps}
        variant="pinned"
        pinnedTopics={[pinnedTopic]}
        pinnedConversations={[pinnedChat]}
      />,
    );

    // The top-level PinnedSection owns both.
    expect(screen.queryByText("Pinned")).not.toBeInTheDocument();
    expect(
      document.querySelector('[data-guide="pinned-section"]'),
    ).toBeNull();
  });

  it("leaves pinned rows out of the default chats variant", () => {
    render(
      <TopicList
        {...baseProps}
        pinnedTopics={[pinnedTopic]}
        pinnedConversations={[pinnedChat]}
      />,
    );

    expect(screen.queryByTestId("conv-c1")).not.toBeInTheDocument();
    expect(screen.queryByText("Pinned topic")).not.toBeInTheDocument();
  });

  it("opens the options menu on a pinned topic and unpins it", () => {
    const pinned = { ...pinnedTopic, pinned: true };
    const onToggleTopicPinned = vi.fn();
    render(
      <TopicList
        {...baseProps}
        variant="pinned"
        pinnedTopics={[pinned]}
        onToggleTopicPinned={onToggleTopicPinned}
      />,
    );

    // The pinned variant used to return before the menu was mounted, so its
    // "…" button toggled a menu that never appeared.
    fireEvent.click(screen.getByRole("button", { name: "Topic options" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Unpin topic" }));

    expect(onToggleTopicPinned).toHaveBeenCalledWith({
      id: "t1",
      name: "Pinned topic",
      color: "#B4388D",
      icon: undefined,
      pinned: true,
    });
  });
});

describe("TopicList group colours", () => {
  // Violet is a real swatch, so the row colours are deterministic.
  const violetTopic = { id: "t2", name: "Violet topic", color: "violet" };
  const violetChat = { id: "c2", title: "Topic chat", lastModified: 1 };
  const props = {
    ...baseProps,
    pinnedTopics: [violetTopic],
    pinnedConversations: [pinnedChat],
    conversationsByTopic: new Map([["t2", [violetChat]]]),
  };
  const rowFor = (name) => screen.getByText(name).closest("[style]");
  const rulesFor = () => screen.getByTestId("conv-c2").parentElement;
  const ruleStrips = (container) => [
    ...container.querySelectorAll('[data-guide="group-rule"]'),
  ];

  it("washes the group name in its colour and brackets its chats on both sides", () => {
    render(<TopicList {...props} variant="pinned" />);

    const row = rowFor("Violet topic");
    expect(row).toHaveAttribute("data-guide", "topic-row");
    expect(row.querySelector('[role="button"]')).toBeTruthy();
    // #7C3AED: 6% behind the name in light mode.
    expect(row.style.getPropertyValue("--group-tint")).toBe(
      "rgba(124, 58, 237, 0.06)",
    );
    expect(row.style.getPropertyValue("--group-tint-hover")).toBe(
      "rgba(124, 58, 237, 0.09)",
    );
    // The name row carries no vertical rules; only the chats below it are bracketed.
    expect(row.className).not.toContain("border-l-2");
    expect(row.className).not.toContain("border-r-2");

    const rules = rulesFor();
    // Bracketed left and right by a rule that fades down the list, not a solid bar.
    expect(rules.className).not.toContain("border-x-2");
    expect(rules.className).toContain("mr-1");
    const strips = ruleStrips(rules);
    expect(strips.map((strip) => strip.dataset.side)).toEqual([
      "left",
      "right",
    ]);
    for (const strip of strips) {
      expect(strip.style.background).toContain("linear-gradient");
      expect(strip.style.background).toContain("rgba(124, 58, 237, 0.28)");
    }
  });

  it("strengthens the wash and the rules in dark mode", () => {
    render(<TopicList {...props} variant="pinned" isDark />);

    const row = rowFor("Violet topic");
    expect(row.style.getPropertyValue("--group-tint")).toBe(
      "rgba(124, 58, 237, 0.09)",
    );
    expect(ruleStrips(rulesFor())[1].style.background).toContain(
      "rgba(124, 58, 237, 0.4)",
    );
  });

  it("gives its chats its own colour to wear when one is open", () => {
    render(<TopicList {...props} variant="pinned" />);

    // Under the topic: the topic's colour, running between its two rules.
    expect(screen.getByTestId("conv-c2")).toHaveAttribute(
      "data-accent",
      "#7C3AED",
    );
    expect(screen.getByTestId("conv-c2")).toHaveAttribute(
      "data-flush",
      "true",
    );
    // A pinned chat has no rules to fill, so it keeps its own rounded shape.
    expect(screen.getByTestId("conv-c1")).toHaveAttribute(
      "data-flush",
      "false",
    );
  });

  it("marks the open group with a stronger wash and an accent name", () => {
    reduxMocks.pathname = "/topic/t2";
    render(<TopicList {...props} variant="pinned" />);

    const row = rowFor("Violet topic");
    expect(row.style.getPropertyValue("--group-tint")).toBe(
      "rgba(124, 58, 237, 0.16)",
    );
    expect(row.className).toContain("text-accent");
  });

  it("keeps Unsorted Chats on the sidebar's own colour, never at band strength", () => {
    const looseChat = { id: "c9", title: "Loose chat", lastModified: 1 };
    render(<TopicList {...baseProps} unsortedConversations={[looseChat]} />);

    const row = rowFor("Unsorted Chats");
    // Rest is the sidebar itself — no wash at all, so it cannot read as a band.
    expect(row.style.getPropertyValue("--group-tint")).toBe(
      "rgba(15, 23, 42, 0)",
    );
    expect(row.style.getPropertyValue("--group-tint-hover")).toBe(
      "rgba(15, 23, 42, 0.008)",
    );
    // Its chats follow the same near-transparent scale, not a slate wash.
    expect(screen.getByTestId("conv-c9")).toHaveAttribute(
      "data-neutral",
      "true",
    );
  });

  it("draws Unsorted Chats' brackets as a trace instead of the slate default", () => {
    const looseChat = { id: "c10", title: "Loose chat", lastModified: 1 };
    render(<TopicList {...baseProps} unsortedConversations={[looseChat]} />);

    const brackets = rowFor("Unsorted Chats").parentElement.querySelector(
      '[data-guide="topic-chats"]',
    );
    const strips = ruleStrips(brackets);
    expect(strips).toHaveLength(2);
    for (const strip of strips) {
      expect(strip.style.background).toBe(
        "linear-gradient(rgba(15, 23, 42, 0.05), rgba(15, 23, 42, 0.03))",
      );
    }
  });

  it("gives Unsorted Chats no glyph slot at all, so its name can start at the icon", () => {
    const looseChat = { id: "c11", title: "Loose chat", lastModified: 1 };
    render(
      <TopicList
        {...baseProps}
        topics={[{ id: "t5", name: "Violet topic", color: "violet" }]}
        unsortedConversations={[looseChat]}
      />,
    );

    const slotFor = (name) =>
      rowFor(name)
        .querySelector('button[role="button"]')
        .querySelector("span.h-6.w-6");
    // A colourless group has no colour to show, so it keeps no slot: the name
    // moves into the space the icon would have taken.
    expect(slotFor("Unsorted Chats")).toBeNull();
    expect(rowFor("Unsorted Chats").querySelector(".rounded-full")).toBeNull();
    expect(slotFor("Violet topic")).not.toBeNull();
    // Its number still sits where a topic's number sits, beside the ••• menu.
    expect(rowFor("Unsorted Chats").lastElementChild.tagName).toBe("BUTTON");
    expect(
      rowFor("Unsorted Chats").lastElementChild.getAttribute("aria-label"),
    ).toBe("Unsorted chats options");
  });
});

describe("TopicList collapse all", () => {
  const pinnedGroup = { id: "t1", name: "Pinned topic", color: "#B4388D" };
  const regularGroup = { id: "t3", name: "Regular topic", color: "violet" };
  const unsortedChat = { id: "c3", title: "Unsorted chat", lastModified: 1 };
  const props = {
    ...baseProps,
    topics: [regularGroup],
    pinnedTopics: [pinnedGroup],
    unsortedConversations: [unsortedChat],
  };
  const allTopicIds = [pinnedGroup.id, regularGroup.id, UNSORTED_TOPIC_ID];
  const button = (name) => screen.getByRole("button", { name });

  it("collapses pinned, regular and unsorted topics from the new-topic row", () => {
    render(<TopicList {...props} />);

    fireEvent.click(button("Collapse all topics"));

    expect(reduxMocks.dispatch).toHaveBeenCalledWith(
      collapseTopics(allTopicIds),
    );
  });

  it("expands every topic again once they are all collapsed", () => {
    reduxMocks.collapsed = [...allTopicIds];
    render(<TopicList {...props} />);

    fireEvent.click(button("Expand all topics"));

    expect(reduxMocks.dispatch).toHaveBeenCalledWith(expandTopics(allTopicIds));
  });

  it("keeps collapsing while at least one topic is open", () => {
    reduxMocks.collapsed = [pinnedGroup.id, UNSORTED_TOPIC_ID];
    render(<TopicList {...props} />);

    fireEvent.click(button("Collapse all topics"));

    expect(reduxMocks.dispatch).toHaveBeenCalledWith(
      collapseTopics(allTopicIds),
    );
  });

  it("leaves section, workspace and agent collapse ids alone", () => {
    reduxMocks.collapsed = [PINNED_COLLAPSE_ID, "__chats__", "ws-1"];
    render(<TopicList {...props} />);

    fireEvent.click(button("Collapse all topics"));

    const [action] = reduxMocks.dispatch.mock.calls.at(-1);
    expect(action.payload).toEqual(allTopicIds);
  });

  it("hides the control when there is nothing to collapse", () => {
    render(<TopicList {...baseProps} />);

    expect(
      screen.queryByRole("button", { name: /all topics/ }),
    ).not.toBeInTheDocument();
  });
});

describe("TopicList grouping headings", () => {
  const chat = { id: "c6", title: "Grouped chat", lastModified: 1 };
  const dateGroup = { key: "today", conversations: [chat] };
  const button = (name) => screen.getByRole("button", { name });

  it("wears the all-caps section type of the by-date and by-size labels", () => {
    render(
      <TopicList
        {...baseProps}
        topics={[{ id: "t6", name: "Named topic", color: "violet" }]}
      />,
    );

    const label = screen.getByText("Topics");
    expect(label.className).toContain("text-[10px]");
    expect(label.className).toContain("font-semibold");
    expect(label.className).toContain("uppercase");
    expect(label.className).toContain("tracking-wider");
    expect(label.className).toContain("text-base-content/70");
  });

  it("sits tight under the CHATS band instead of floating below it", () => {
    render(
      <TopicList
        {...baseProps}
        topics={[{ id: "t7", name: "Named topic", color: "violet" }]}
      />,
    );

    const heading = screen.getByText("Topics").parentElement;
    // No padding of its own on top: the band's own 4px margin and the list's gap
    // are the whole distance, so the label sits ~8px under the band, not 16px.
    expect(heading.className).toContain("pt-0");
    expect(heading.className).not.toContain("py-1");
  });

  it("folds every date bucket from the by-date heading", () => {
    render(
      <TopicList {...baseProps} grouping="date" dateGroups={[dateGroup]} />,
    );

    expect(screen.getByText("By date")).toBeInTheDocument();
    fireEvent.click(button("Collapse all chats"));

    expect(reduxMocks.dispatch).toHaveBeenCalledWith(
      collapseTopics([dateBucketCollapseId(DATE_TOPIC_ID, "today")]),
    );
  });

  it("folds the creation-date buckets under their own parent id", () => {
    render(
      <TopicList
        {...baseProps}
        grouping="created"
        creationDateGroups={[dateGroup]}
      />,
    );

    fireEvent.click(button("Collapse all chats"));

    expect(reduxMocks.dispatch).toHaveBeenCalledWith(
      collapseTopics([dateBucketCollapseId(CREATED_TOPIC_ID, "today")]),
    );
  });

  it("expands the buckets again once all of them are folded", () => {
    reduxMocks.collapsed = [dateBucketCollapseId(DATE_TOPIC_ID, "today")];
    render(
      <TopicList {...baseProps} grouping="date" dateGroups={[dateGroup]} />,
    );

    fireEvent.click(button("Expand all chats"));

    expect(reduxMocks.dispatch).toHaveBeenCalledWith(
      expandTopics([dateBucketCollapseId(DATE_TOPIC_ID, "today")]),
    );
  });

  it("folds the single storage-size list and hides its chats", () => {
    reduxMocks.collapsed = [SIZE_TOPIC_ID];
    render(
      <TopicList {...baseProps} grouping="size" sizeConversations={[chat]} />,
    );

    expect(screen.getByText("By storage size")).toBeInTheDocument();
    expect(screen.queryByTestId("conv-c6")).not.toBeInTheDocument();
    fireEvent.click(button("Expand all chats"));

    expect(reduxMocks.dispatch).toHaveBeenCalledWith(
      expandTopics([SIZE_TOPIC_ID]),
    );
  });

  it("draws no control when a heading has nothing to fold", () => {
    render(<TopicList {...baseProps} grouping="date" dateGroups={[]} />);

    expect(
      screen.queryByRole("button", { name: /all chats/ }),
    ).not.toBeInTheDocument();
  });
});

describe("TopicList row controls", () => {
  it("puts the disclosure arrow at the leading edge of the topic row", () => {
    const topic = { id: "t4", name: "Trailing topic", color: "violet" };
    render(
      <TopicList
        {...baseProps}
        topics={[topic]}
        conversationsByTopic={
          new Map([["t4", [{ id: "c4", title: "Topic chat", lastModified: 1 }]]])
        }
      />,
    );

    const row = screen
      .getByText("Trailing topic")
      .closest('[data-guide="topic-row"]');
    const toggle = row.querySelector('button[aria-label="Collapse topic"]');
    const openButton = row.querySelector('button[role="button"]');

    // The chevron opens the row, like the Chats and Workspaces bands; the
    // open/rename target is a sibling button so interactive controls are not
    // nested inside one another.
    expect(row.firstElementChild).toBe(toggle);
    expect(openButton.contains(toggle)).toBe(false);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    // Nothing folds the topic from the tail any more.
    expect(row.lastElementChild.contains(toggle)).toBe(false);
  });

  it("keeps the count and the options menu in one flush tail group", () => {
    const topic = { id: "t4", name: "Trailing topic", color: "violet" };
    render(
      <TopicList
        {...baseProps}
        topics={[topic]}
        conversationsByTopic={
          new Map([["t4", [{ id: "c4", title: "Topic chat", lastModified: 1 }]]])
        }
      />,
    );

    const row = screen
      .getByText("Trailing topic")
      .closest('[data-guide="topic-row"]');
    const openButton = row.querySelector('button[role="button"]');
    // The count lives in the open target; the menu is its own sibling button.
    expect(openButton.textContent).toContain("1");
    // The two tail actions (new chat, options) stay flush, without a gap utility.
    const tail = [...row.children].slice(-2);
    expect(tail.map((b) => b.getAttribute("aria-label"))).toEqual([
      "New chat in this topic (inherits its settings)",
      "Topic options",
    ]);
    const menu = row.lastElementChild;
    expect(menu.tagName).toBe("BUTTON");
    expect(menu.getAttribute("aria-label")).toBe("Topic options");
    // The band is the same 40px box as a workspace band.
    expect(row.className).toContain("min-h-9");
    expect(row.className).toContain("px-1");
    expect(row.className).not.toContain("py-2");
  });
});

describe("TopicList unsorted menu", () => {
  const looseChat = { id: "c12", title: "Loose chat", lastModified: 1 };

  it("offers Remove all chats for the unsorted bucket", () => {
    const onDeleteUnsortedChats = vi.fn();
    render(
      <TopicList
        {...baseProps}
        unsortedConversations={[looseChat]}
        onDeleteUnsortedChats={onDeleteUnsortedChats}
      />,
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Unsorted chats options" }),
    );
    fireEvent.click(screen.getByRole("menuitem", { name: "Remove all chats" }));

    expect(onDeleteUnsortedChats).toHaveBeenCalledWith([looseChat]);
  });

  it("offers no menu while the bucket is empty", () => {
    render(<TopicList {...baseProps} unsortedConversations={[]} />);

    expect(
      screen.queryByRole("button", { name: "Unsorted chats options" }),
    ).toBeNull();
  });
});

describe("TopicList double click", () => {
  const topic = { id: "t5", name: "Double topic", color: "violet" };
  const props = {
    ...baseProps,
    topics: [topic],
    conversationsByTopic: new Map([
      ["t5", [{ id: "c5", title: "Topic chat", lastModified: 1 }]],
    ]),
  };

  it("folds a topic from a double click on its label", () => {
    vi.useFakeTimers();
    try {
      const onOpenTopic = vi.fn();
      render(<TopicList {...props} onOpenTopic={onOpenTopic} />);

      // A real user double-clicks the topic name, not the bare row element.
      const label = screen.getByText("Double topic");
      fireEvent.click(label, { detail: 1 });
      fireEvent.click(label, { detail: 2 });
      fireEvent.doubleClick(label);
      act(() => vi.advanceTimersByTime(400));

      expect(reduxMocks.dispatch).toHaveBeenCalledWith(toggleTopic("t5"));
      expect(onOpenTopic).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it("opens a topic after a single click once no second click follows", () => {
    vi.useFakeTimers();
    try {
      const onOpenTopic = vi.fn();
      render(<TopicList {...props} onOpenTopic={onOpenTopic} />);

      const label = screen.getByText("Double topic");
      fireEvent.click(label, { detail: 1 });

      expect(onOpenTopic).not.toHaveBeenCalled();
      act(() => vi.advanceTimersByTime(400));
      expect(onOpenTopic).toHaveBeenCalledWith("t5");
    } finally {
      vi.useRealTimers();
    }
  });

  it("leaves the disclosure arrow in charge of its own clicks", () => {
    render(<TopicList {...props} />);

    const row = screen
      .getByText("Double topic")
      .closest('[data-guide="topic-row"]');
    const toggle = row.querySelector('button[aria-label="Collapse topic"]');

    fireEvent.doubleClick(toggle);

    expect(reduxMocks.dispatch).not.toHaveBeenCalled();
  });
});

describe("TopicList sorting", () => {
  const topics = [
    { id: "t1", name: "Beta", color: "violet", createdAt: 300 },
    { id: "t2", name: "alpha", color: "violet", createdAt: 100 },
    { id: "t3", name: "Gamma", color: "violet", createdAt: 200 },
  ];
  const conversationsByTopic = new Map([
    ["t1", [{ id: "c1", title: "Older", lastModified: 400 }]],
    ["t2", [{ id: "c2", title: "Newest", lastModified: 600 }]],
    ["t3", [{ id: "c3", title: "Middle", lastModified: 500 }]],
  ]);
  const visibleNames = () =>
    screen
      .getAllByText(/^(alpha|Beta|Gamma)$/)
      .map((element) => element.textContent);

  it("sorts a copy by activity and name while keeping default order", () => {
    expect(sortTopics(topics, "created", conversationsByTopic)).toBe(topics);
    expect(
      sortTopics(topics, "activity", conversationsByTopic).map((topic) => topic.id),
    ).toEqual(["t2", "t3", "t1"]);
    expect(
      sortTopics(topics, "name", conversationsByTopic).map((topic) => topic.name),
    ).toEqual(["alpha", "Beta", "Gamma"]);
    // An empty topic counts from its own creation time.
    expect(
      sortTopics(topics, "activity", new Map()).map((topic) => topic.id),
    ).toEqual(["t1", "t3", "t2"]);
    // A topic created after its chats were last active still counts its own
    // creation as the latest change.
    const olderChats = new Map([
      ["t1", [{ id: "c1", title: "Older", lastModified: 10 }]],
      ["t2", [{ id: "c2", title: "Newest", lastModified: 40 }]],
      ["t3", [{ id: "c3", title: "Middle", lastModified: 20 }]],
    ]);
    expect(
      sortTopics(topics, "activity", olderChats).map((topic) => topic.id),
    ).toEqual(["t1", "t3", "t2"]);
  });

  it("cycles the sort setting from the Topics header", () => {
    render(<TopicList {...baseProps} topics={[topics[0]]} />);

    const button = screen.getByRole("button", { name: /Sort topics/i });
    expect(button).toHaveAttribute("title", "Sort topics: Creation date");
    expect(button.querySelector("span")).toBeNull();
    expect(button.querySelector("svg")).not.toBeNull();
    fireEvent.click(button);

    expect(reduxMocks.dispatch).toHaveBeenCalledWith(setTopicSort("activity"));
  });

  it("shows the current sort mode in a tooltip", () => {
    render(<TopicList {...baseProps} topics={[topics[0]]} />);

    const button = screen.getByRole("button", { name: /Sort topics/i });
    fireEvent.mouseOver(button);

    expect(screen.getByRole("tooltip")).toHaveTextContent(
      "Sort topics: Creation date",
    );
  });

  it("uses a different icon for each topic sort mode", () => {
    const iconMarkup = (mode) => {
      reduxMocks.topicSort = mode;
      const { unmount } = render(
        <TopicList {...baseProps} topics={[topics[0]]} />,
      );
      const svg = document.querySelector('[data-guide="sort-topics"] svg');
      const markup = svg ? svg.innerHTML : "";
      unmount();
      return markup;
    };

    const icons = ["created", "activity", "name"].map(iconMarkup);

    expect(icons.every(Boolean)).toBe(true);
    expect(new Set(icons).size).toBe(3);
  });

  it("applies the saved sort to pinned topics as well", () => {
    reduxMocks.topicSort = "name";
    render(
      <TopicList
        {...baseProps}
        variant="pinned"
        pinnedTopics={topics}
        conversationsByTopic={conversationsByTopic}
      />,
    );

    expect(visibleNames()).toEqual(["alpha", "Beta", "Gamma"]);
  });

  it("orders regular topics by recent activity", () => {
    reduxMocks.topicSort = "activity";
    render(
      <TopicList
        {...baseProps}
        topics={topics}
        conversationsByTopic={conversationsByTopic}
      />,
    );

    expect(visibleNames()).toEqual(["alpha", "Gamma", "Beta"]);
  });
});

describe("TopicList menu accessibility and viewport placement", () => {
  it("portals the menu, keeps it on screen, navigates by keyboard and restores focus", () => {
    const originalWidth = window.innerWidth;
    const originalHeight = window.innerHeight;
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 390 });
    Object.defineProperty(window, "innerHeight", { configurable: true, value: 844 });
    try {
    const topic = { id: "t9", name: "Phone topic", color: "violet" };
    render(
      <TopicList
        {...baseProps}
        topics={[topic]}
        conversationsByTopic={new Map([["t9", []]])}
      />,
    );

    const trigger = screen.getByRole("button", { name: "Topic options" });
    trigger.getBoundingClientRect = () => ({
      top: 500,
      bottom: 530,
      left: 350,
      right: 374,
      width: 24,
      height: 30,
      x: 350,
      y: 500,
      toJSON: () => ({}),
    });
    fireEvent.click(trigger);

    const menu = screen.getByRole("menu", { name: "Topic options" });
    expect(menu.parentElement).toBe(document.body);
    const left = Number.parseFloat(menu.style.left);
    const top = Number.parseFloat(menu.style.top);
    expect(left).toBeGreaterThanOrEqual(8);
    expect(left + 160).toBeLessThanOrEqual(390 - 8);
    expect(top).toBeGreaterThanOrEqual(8);
    expect(top + 220).toBeLessThanOrEqual(844 - 8);

    const items = screen.getAllByRole("menuitem");
    expect(document.activeElement).toBe(items[0]);
    fireEvent.keyDown(menu, { key: "ArrowDown" });
    expect(document.activeElement).toBe(items[1]);
    fireEvent.keyDown(menu, { key: "Escape" });
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(document.activeElement).toBe(trigger);
    } finally {
      Object.defineProperty(window, "innerWidth", { configurable: true, value: originalWidth });
      Object.defineProperty(window, "innerHeight", { configurable: true, value: originalHeight });
    }
  });
});
