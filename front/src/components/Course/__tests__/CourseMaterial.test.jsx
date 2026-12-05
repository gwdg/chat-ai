import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  listCollections: vi.fn(),
  listFiles: vi.fn(),
  openPreview: vi.fn(),
  notifyError: vi.fn(),
  arcanaDisplayName: vi.fn(
    (collection) =>
      collection.shared
        ? `${collection.owner}__${collection.name}`
        : collection.name,
  ),
}));

vi.mock("../../../utils/arcanaDocumentPreview", () => ({
  openArcanaDocumentPreview: mocks.openPreview,
}));

vi.mock("../../../hooks/useToast", () => ({
  useToast: () => ({ notifyError: mocks.notifyError, notifySuccess: vi.fn() }),
}));

vi.mock("../../../workspace/arcanas", () => ({
  arcanasProvider: () => ({
    listCollections: mocks.listCollections,
    listFiles: mocks.listFiles,
  }),
  arcanaDisplayName: mocks.arcanaDisplayName,
}));

import i18n from "../../../i18n";
import CourseMaterial from "../CourseMaterial";

const collection = {
  name: "c-programmierung",
  collection: "alice/c-programmierung",
  owner: "alice",
  role: "reader",
  can_write: false,
  can_manage: false,
  shared: true,
  public: true,
  description: "Folien und Skript",
};

const course = {
  persona: { arcana: { id: "alice/c-programmierung" } },
};

beforeEach(async () => {
  await i18n.changeLanguage("en");
  mocks.listCollections.mockReset();
  mocks.listFiles.mockReset();
  mocks.openPreview.mockReset();
  mocks.notifyError.mockReset();
  mocks.arcanaDisplayName.mockClear();
  mocks.openPreview.mockResolvedValue(undefined);
  mocks.listCollections.mockResolvedValue([collection]);
  mocks.listFiles.mockResolvedValue([
    {
      name: "10_zeiger.pdf",
      size: 368709,
      status: "Success",
      chunks: 34,
      tags: ["zeiger", "folien"],
      markdown: true,
    },
  ]);
});

describe("CourseMaterial", () => {
  it("lists the files of the linked Arcana with their tags", async () => {
    render(
      <MemoryRouter>
        <CourseMaterial course={course} />
      </MemoryRouter>,
    );

    expect(await screen.findByText("10_zeiger.pdf")).toBeInTheDocument();
    expect(screen.getByText("zeiger")).toBeInTheDocument();
    expect(screen.getByText("folien")).toBeInTheDocument();
    expect(screen.getByText("360 KB")).toBeInTheDocument();
    expect(mocks.listFiles).toHaveBeenCalledWith("alice__c-programmierung", {
      includeTags: true,
    });
    expect(
      screen.getByRole("link", { name: /open collection/i }),
    ).toHaveAttribute("href", "/arcana/alice%2Fc-programmierung");
  });

  it("opens a file in the shared preview", async () => {
    render(
      <MemoryRouter>
        <CourseMaterial course={course} />
      </MemoryRouter>,
    );

    fireEvent.click(
      await screen.findByRole("button", { name: /10_zeiger\.pdf/i }),
    );

    await waitFor(() =>
      expect(mocks.openPreview).toHaveBeenCalledWith({
        document: {
          collection: "alice/c-programmierung",
          filename: "10_zeiger.pdf",
        },
        openFilePreview: expect.any(Function),
      }),
    );
  });

  it("shows an empty state when the course links no Arcana", () => {
    render(
      <MemoryRouter>
        <CourseMaterial course={{ persona: {} }} />
      </MemoryRouter>,
    );

    expect(
      screen.getByText(/not linked to any course-material Arcana/i),
    ).toBeInTheDocument();
    expect(mocks.listCollections).not.toHaveBeenCalled();
  });

  it("reports a linked collection the service does not offer", async () => {
    mocks.listCollections.mockResolvedValue([]);

    render(
      <MemoryRouter>
        <CourseMaterial course={course} />
      </MemoryRouter>,
    );

    expect(
      await screen.findByText(/not available in the document service/i),
    ).toBeInTheDocument();
    expect(mocks.listFiles).not.toHaveBeenCalled();
  });
});
