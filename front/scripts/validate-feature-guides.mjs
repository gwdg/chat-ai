import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  FEATURE_CATEGORIES,
  FEATURE_GUIDE_AVAILABILITY,
  featureGuides,
} from "../src/config/featureGuides.js";
import {
  USE_CASE_AVAILABILITY,
  USE_CASE_CATEGORIES,
  useCases,
} from "../src/config/useCases.js";
import en from "../src/i18n/en.js";
import de from "../src/i18n/de.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const srcDir = path.join(root, "src");

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return walk(full);
    return /\.(jsx?|tsx?)$/.test(entry.name) ? [full] : [];
  });
}

const configDir = path.join(srcDir, "config") + path.sep;
// Brand folders live under `src/config` but hold their own UI components, so a
// brand's `data-guide` targets must count like any other source file.
const brandingDir = path.join(srcDir, "config", "branding") + path.sep;

const sourceText = walk(srcDir)
  .filter((file) => !file.startsWith(configDir) || file.startsWith(brandingDir))
  .map((file) => fs.readFileSync(file, "utf8"))
  .join("\n");

const staticGuideValues = new Set(
  [
    ...sourceText.matchAll(/data-guide="([^"]+)"/g),
    ...sourceText.matchAll(/dataGuide="([^"]+)"/g),
    // The shared approval card renders the accept button, so the target is a
    // prop of the card (`acceptGuide`) rather than an attribute of its caller.
    ...sourceText.matchAll(/acceptGuide="([^"]+)"/g),
  ].map((match) => match[1]),
);
const hasDynamicTools = sourceText.includes(
  "data-guide={`tool-${guideKey}`}",
);
const hasDynamicSettingsTabs = sourceText.includes(
  "data-guide={`settings-tab-${tab.id}`}",
);
const hasDynamicArcanaTabs = sourceText.includes(
  "data-guide={`arcana-tab-${id}`}",
);
const hasDynamicDataSubtabs = sourceText.includes(
  "data-guide={`data-subtab-${section.id}`}",
);
const hasDynamicProfileSubtabs = sourceText.includes(
  "data-guide={`profile-subtab-${section.id}`}",
);
const hasDynamicMetaTabs = sourceText.includes(
  'data-guide={"meta-tab-" + tab.id}',
);
const hasDynamicAttachmentCards = sourceText.includes(
  'data-guide={inHistory ? undefined : "attachment-card"}',
);
const hasDynamicMessageCitations = sourceText.includes(
  'data-guide={isMessage ? "message-citation" : undefined}',
);
const hasDynamicPersonaCourses = sourceText.includes('? "persona-courses"');
// The course page's tabs are one mapped button; the material tab names its
// target explicitly so the tour can point at that tab.
const hasDynamicCourseMaterialTab = sourceText.includes(
  '? "course-tab-material"',
);
const hasDynamicCourseTreeTab = sourceText.includes('? "course-tab-tree"');
const hasDynamicCourseQuizTab = sourceText.includes('? "course-tab-quiz"');
const hasDynamicCoursePathTab = sourceText.includes('? "course-tab-path"');
const hasDynamicCourseProgressTab = sourceText.includes(
  '? "course-tab-progress"',
);
const hasDynamicCourseKnowledgeTab = sourceText.includes(
  '? "course-tab-knowledge"',
);
const hasDynamicCourseAnalyticsTab = sourceText.includes(
  '? "course-tab-analytics"',
);
const hasDynamicCourseSessionTab = sourceText.includes('? "course-tab-session"');
const hasDynamicCourseMistakesTab = sourceText.includes('? "course-tab-mistakes"');
const hasDynamicCourseWorkedExamplesTab = sourceText.includes(
  '? "course-tab-worked-examples"',
);

function getKey(object, key) {
  return key.split(".").reduce((value, part) => value?.[part], object);
}

function checkTarget(target, featureId, label, errors) {
  const selectors = Array.isArray(target) ? target : [target];
  for (const selector of selectors) {
    if (typeof selector !== "string" || !selector.trim()) {
      errors.push(`${featureId}: ${label} has an invalid target`);
      continue;
    }

    if (selector.startsWith("[data-guide=")) {
      const value = selector.match(/"([^"]+)"/)?.[1];
      if (!value) {
        errors.push(`${featureId}: ${label} has an invalid data-guide target`);
        continue;
      }
      if (
        !staticGuideValues.has(value) &&
        !(value.startsWith("tool-") && hasDynamicTools) &&
        !(value.startsWith("settings-tab-") && hasDynamicSettingsTabs) &&
        !(value.startsWith("arcana-tab-") && hasDynamicArcanaTabs) &&
        !(value.startsWith("data-subtab-") && hasDynamicDataSubtabs) &&
        !(value.startsWith("profile-subtab-") && hasDynamicProfileSubtabs) &&
        !(value.startsWith("meta-tab-") && hasDynamicMetaTabs) &&
        !(value === "attachment-card" && hasDynamicAttachmentCards) &&
        !(value === "message-citation" && hasDynamicMessageCitations) &&
        !(value === "persona-courses" && hasDynamicPersonaCourses) &&
        !(value === "course-tab-material" && hasDynamicCourseMaterialTab) &&
        !(value === "course-tab-tree" && hasDynamicCourseTreeTab) &&
        !(value === "course-tab-quiz" && hasDynamicCourseQuizTab) &&
        !(value === "course-tab-path" && hasDynamicCoursePathTab) &&
        !(value === "course-tab-progress" && hasDynamicCourseProgressTab) &&
        !(value === "course-tab-knowledge" && hasDynamicCourseKnowledgeTab) &&
        !(value === "course-tab-analytics" && hasDynamicCourseAnalyticsTab) &&
        !(value === "course-tab-session" && hasDynamicCourseSessionTab) &&
        !(value === "course-tab-mistakes" && hasDynamicCourseMistakesTab) &&
        !(
          value === "course-tab-worked-examples" &&
          hasDynamicCourseWorkedExamplesTab
        )
      ) {
        errors.push(`${featureId}: ${label} targets missing data-guide="${value}"`);
      }
      continue;
    }

    if (selector.startsWith(".")) {
      if (!sourceText.includes(selector.slice(1))) {
        errors.push(`${featureId}: ${label} targets missing class ${selector}`);
      }
      continue;
    }

    errors.push(`${featureId}: ${label} uses an unsupported selector ${selector}`);
  }
}

const errors = [];
const categorised = new Set();

for (const [featureId, guide] of Object.entries(featureGuides)) {
  if (!guide.titleKey) errors.push(`${featureId}: missing titleKey`);
  if (!guide.prompt) errors.push(`${featureId}: missing prompt`);
  if (!Array.isArray(guide.keywords) || guide.keywords.length === 0) {
    errors.push(`${featureId}: missing keywords`);
  }
  if (!Array.isArray(guide.steps) || guide.steps.length === 0) {
    errors.push(`${featureId}: missing steps`);
  }

  for (const [index, step] of (guide.steps || []).entries()) {
    const label = `step ${index + 1}`;
    if (!step.textKey) errors.push(`${featureId}: ${label} missing textKey`);
    if (!step.target) errors.push(`${featureId}: ${label} missing target`);
    else checkTarget(step.target, featureId, label, errors);
    if (step.prepare !== undefined && typeof step.prepare !== "function") {
      errors.push(`${featureId}: ${label} has a non-function prepare`);
    }
  }

  for (const [locale, messages] of Object.entries({ en, de })) {
    if (guide.titleKey && !getKey(messages, guide.titleKey)) {
      errors.push(`${featureId}: missing ${locale} title ${guide.titleKey}`);
    }
    for (const [index, step] of (guide.steps || []).entries()) {
      if (step.textKey && !getKey(messages, step.textKey)) {
        errors.push(
          `${featureId}: missing ${locale} step ${index + 1} ${step.textKey}`,
        );
      }
    }
  }
}

for (const key of [
  "feature_guide.catalog.open",
  "feature_guide.catalog.close",
  "feature_guide.catalog.search",
  "feature_guide.catalog.empty",
  "feature_guide.catalog.completed",
  "feature_guide.catalog.completed_successfully",
  "feature_guide.catalog.hide_completed",
  "feature_guide.catalog.start",
  "feature_guide.catalog.replay",
  "feature_guide.complete_step",
  "feature_guide.status_title",
  "feature_guide.status_waiting",
  "feature_guide.status_ready",
  "feature_guide.status_manual",
  "feature_guide.status_done",
  "feature_guide.dont_show_again",
  "feature_guide.walkthrough_complete",
  "feature_guide.completed_title",
  "feature_guide.more_tutorials",
]) {
  if (!getKey(en, key)) errors.push(`missing en string ${key}`);
  if (!getKey(de, key)) errors.push(`missing de string ${key}`);
}

for (const [category, ids] of Object.entries(FEATURE_CATEGORIES)) {
  if (!getKey(en, `feature_guide.categories.${category}`)) {
    errors.push(`missing en category label: ${category}`);
  }
  if (!getKey(de, `feature_guide.categories.${category}`)) {
    errors.push(`missing de category label: ${category}`);
  }
  for (const id of ids) {
    if (!featureGuides[id]) {
      errors.push(`category ${category} references unknown guide ${id}`);
    }
    if (categorised.has(id)) {
      errors.push(`guide ${id} is in more than one category`);
    }
    categorised.add(id);
  }
}

for (const id of Object.keys(featureGuides)) {
  if (!categorised.has(id)) errors.push(`guide ${id} has no category`);
}

// A guide can only start when this deployment renders what it highlights. The
// tools and Meta-chat categories exist only behind a module or feature, so every
// guide in them must say so; a new one without an entry would be offered with
// its panel switched off.
for (const [featureId, available] of Object.entries(FEATURE_GUIDE_AVAILABILITY)) {
  if (!featureGuides[featureId]) {
    errors.push(`availability names unknown guide ${featureId}`);
  }
  if (typeof available !== "function") {
    errors.push(`availability for ${featureId} is not a function`);
  }
}
for (const featureId of FEATURE_CATEGORIES.tools) {
  if (!FEATURE_GUIDE_AVAILABILITY[featureId]) {
    errors.push(`guide ${featureId} is a tools guide without an availability entry`);
  }
}
for (const featureId of FEATURE_CATEGORIES.meta_chat) {
  if (!FEATURE_GUIDE_AVAILABILITY[featureId]) {
    errors.push(`guide ${featureId} is a Meta-chat guide without an availability entry`);
  }
}

const useCasesCategorised = new Set();

for (const [useCaseId, useCase] of Object.entries(useCases)) {
  if (!Array.isArray(useCase.steps) || useCase.steps.length === 0) {
    errors.push(`use case ${useCaseId}: missing steps`);
  }
  for (const key of [
    `use_cases.${useCaseId}.title`,
    `use_cases.${useCaseId}.description`,
  ]) {
    if (!getKey(en, key)) errors.push(`missing en string ${key}`);
    if (!getKey(de, key)) errors.push(`missing de string ${key}`);
  }
  for (const [index, step] of (useCase.steps || []).entries()) {
    if (!step.target) {
      errors.push(`use case ${useCaseId}: step ${index + 1} missing target`);
    } else {
      checkTarget(
        step.target,
        `use case ${useCaseId}`,
        `step ${index + 1}`,
        errors,
      );
    }
    if (step.prepare !== undefined && typeof step.prepare !== "function") {
      errors.push(
        `use case ${useCaseId}: step ${index + 1} has a non-function prepare`,
      );
    }
    if (step.tutorialId && !featureGuides[step.tutorialId]) {
      errors.push(
        `use case ${useCaseId}: step ${index + 1} references unknown tutorial ${step.tutorialId}`,
      );
    }
    if (!getKey(en, step.textKey)) {
      errors.push(`missing en string ${step.textKey}`);
    }
    if (!getKey(de, step.textKey)) {
      errors.push(`missing de string ${step.textKey}`);
    }
  }
}

for (const [category, ids] of Object.entries(USE_CASE_CATEGORIES)) {
  if (!getKey(en, `use_cases.categories.${category}`)) {
    errors.push(`missing en use-case category label: ${category}`);
  }
  if (!getKey(de, `use_cases.categories.${category}`)) {
    errors.push(`missing de use-case category label: ${category}`);
  }
  for (const id of ids) {
    if (!useCases[id]) {
      errors.push(`use-case category ${category} references unknown ${id}`);
    }
    if (useCasesCategorised.has(id)) {
      errors.push(`use case ${id} is in more than one category`);
    }
    useCasesCategorised.add(id);
  }
}

for (const id of Object.keys(useCases)) {
  if (!useCasesCategorised.has(id)) {
    errors.push(`use case ${id} has no category`);
  }
}

for (const [useCaseId, available] of Object.entries(USE_CASE_AVAILABILITY)) {
  if (!useCases[useCaseId]) {
    errors.push(`use-case availability names unknown use case ${useCaseId}`);
  }
  if (typeof available !== "function") {
    errors.push(`use-case availability for ${useCaseId} is not a function`);
  }
}
// A walkthrough that steps through a gated tutorial cannot run when that
// tutorial's module is off, so it must carry the same gate.
for (const [useCaseId, useCase] of Object.entries(useCases)) {
  const gatedTutorial = (useCase.steps || []).find(
    (step) => step.tutorialId && FEATURE_GUIDE_AVAILABILITY[step.tutorialId],
  );
  if (gatedTutorial && !USE_CASE_AVAILABILITY[useCaseId]) {
    errors.push(
      `use case ${useCaseId} uses gated tutorial ${gatedTutorial.tutorialId} without an availability entry`,
    );
  }
}

for (const key of [
  "use_cases.common.start_new_chat",
  "use_cases.catalog.open",
  "use_cases.catalog.close",
  "use_cases.catalog.search",
  "use_cases.catalog.empty",
  "use_cases.catalog.completed_successfully",
  "use_cases.catalog.hide_completed",
  "use_cases.catalog.show_tutorial",
  "use_cases.catalog.start_walkthrough",
  "use_cases.catalog.walk_through_again",
]) {
  if (!getKey(en, key)) errors.push(`missing en string ${key}`);
  if (!getKey(de, key)) errors.push(`missing de string ${key}`);
}

if (errors.length > 0) {
  console.error("Feature guide validation failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exitCode = 1;
} else {
  console.log(
    `Feature guide validation passed (${Object.keys(featureGuides).length} guides, ${Object.keys(useCases).length} use cases).`,
  );
}
