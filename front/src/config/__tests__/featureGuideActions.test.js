import { beforeEach, describe, expect, it } from "vitest";

import {
  ensureTool,
  ensureToolsEnabled,
  openTools,
  openWorkspaceFiles,
} from "../featureGuideActions.js";

const filesTab = () =>
  document.querySelector('[data-guide="meta-tab-files"]');

describe("openTools", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("clicks the trigger while no panel is open", () => {
    document.body.innerHTML = '<button data-guide="tools"></button>';
    let clicks = 0;
    document.querySelector('[data-guide="tools"]').addEventListener("click", () => {
      clicks += 1;
    });

    openTools();

    expect(clicks).toBe(1);
  });

  it("leaves an open panel alone even without a master switch", () => {
    document.body.innerHTML =
      '<button data-guide="tools"></button>' +
      '<div data-guide="tools-panel"></div>';
    let clicks = 0;
    document.querySelector('[data-guide="tools"]').addEventListener("click", () => {
      clicks += 1;
    });

    openTools();

    expect(clicks).toBe(0);
  });
});

describe("ensureToolsEnabled", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("accepts an agent panel that has no master switch", () => {
    document.body.innerHTML =
      '<div data-guide="tools-panel"><ul data-guide="tools-grid"></ul></div>';
    expect(() => ensureToolsEnabled()).not.toThrow();
  });

  it("flips the master switch in a plain chat", () => {
    document.body.innerHTML =
      '<div data-guide="tools-panel"><button data-guide="tools-enable">' +
      '<input type="checkbox" /></button></div>';
    const button = document.querySelector('[data-guide="tools-enable"]');
    let clicks = 0;
    button.addEventListener("click", () => {
      clicks += 1;
      button.querySelector('input[type="checkbox"]').checked = true;
    });

    ensureToolsEnabled();

    expect(clicks).toBe(1);
  });
});

describe("ensureTool", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("flips the row in an agent panel without a master switch", () => {
    document.body.innerHTML =
      '<div data-guide="tools-panel"><ul data-guide="tools-grid">' +
      '<li data-guide="tool-web_search"><input type="checkbox" /></li>' +
      "</ul></div>";
    const row = document.querySelector('[data-guide="tool-web_search"]');
    let clicks = 0;
    row.addEventListener("click", () => {
      clicks += 1;
      row.querySelector('input[type="checkbox"]').checked = true;
    });

    ensureTool("web_search");

    expect(clicks).toBe(1);
  });
});

describe("openWorkspaceFiles", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("clicks the Files tab when the guide needs the workspace tree", () => {
    document.body.innerHTML =
      '<button data-guide="meta-tab-files" aria-selected="false"></button>';
    let clicks = 0;
    filesTab().addEventListener("click", () => {
      clicks += 1;
    });

    openWorkspaceFiles();

    expect(clicks).toBe(1);
  });

  it("leaves an already selected Files tab alone", () => {
    document.body.innerHTML =
      '<button data-guide="meta-tab-files" aria-selected="true"></button>';
    let clicks = 0;
    filesTab().addEventListener("click", () => {
      clicks += 1;
    });

    openWorkspaceFiles();

    expect(clicks).toBe(0);
  });
});
