import { renderToStaticMarkup } from "react-dom/server";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";

import { workedExampleImageResolver } from "./workedExamples";

const FILENAME_UNSAFE = /[\\/:*?"<>|]+/g;
const CLEANUP_DELAY_MS = 60_000;

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

function markdownToHtml(content, example) {
  if (!content) return "";
  const resolveImage = workedExampleImageResolver(example);
  return renderToStaticMarkup(
    <ReactMarkdown
      remarkPlugins={[remarkGfm, remarkMath]}
      rehypePlugins={[rehypeKatex]}
      components={{
        img: ({ node: _node, src, ...props }) => (
          <img src={resolveImage(src) || src} {...props} />
        ),
      }}
    >
      {content}
    </ReactMarkdown>,
  );
}

function section(heading, html) {
  if (!html.trim()) return "";
  return `<section class="mb-3">
    <h3 class="mb-1 text-xs font-bold tracking-wider uppercase">${escapeHtml(heading)}</h3>
    <div class="prose prose-sm max-w-none text-base-content">${html}</div>
  </section>`;
}

function renderItem(item, stepNumber, labels, example) {
  if (item.type === "question") {
    return `<article class="mb-6 break-inside-avoid border-t border-base-300 pt-4">
      ${section(labels.question, markdownToHtml(item.question, example))}
    </article>`;
  }
  const thoughts = markdownToHtml(item.thoughts, example);
  const exampleHtml = markdownToHtml(item.example, example);
  return `<article class="mb-6 break-inside-avoid border-t border-base-300 pt-4">
    <h2 class="mb-3 text-lg font-bold">${escapeHtml(labels.step)} ${stepNumber}: ${escapeHtml(item.heading)}</h2>
    <div class="flex gap-6">
      <div class="min-w-1/4 flex-1">${section(labels.info, thoughts)}</div>
      <div class="flex-1 rounded-lg border border-base-300 bg-base-200 p-4">${section(labels.example, exampleHtml)}</div>
    </div>
  </article>`;
}

function buildBody(example, labels) {
  let stepNumber = 0;
  const items = (example.content || [])
    .map((item) => {
      if (item.type === "step") stepNumber += 1;
      return renderItem(item, stepNumber, labels, example);
    })
    .join("");
  return `<main class="mx-auto max-w-4xl p-8 text-base-content">
    <h1 class="mb-6 text-3xl font-bold">${escapeHtml(example.title)}</h1>
    <div class="mb-6">${section(labels.intro, markdownToHtml(example.infotext, example))}</div>
    ${items}
  </main>`;
}

/** Print (or save as PDF) a worked example through a hidden iframe. */
export async function printWorkedExample(example, labels) {
  if (typeof document === "undefined" || !example) return;
  const styles = [...document.querySelectorAll('link[rel="stylesheet"], style')]
    .map((node) => node.outerHTML)
    .join("");
  const title = escapeHtml(
    String(example.title || "worked-example")
      .replace(FILENAME_UNSAFE, " ")
      .trim(),
  );
  const iframe = document.createElement("iframe");
  iframe.title = "Worked example print frame";
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.cssText =
    "position:fixed;left:-10000px;top:0;width:210mm;height:297mm;border:0;";
  document.body.appendChild(iframe);
  const frame = iframe.contentWindow;
  if (!frame) {
    iframe.remove();
    return;
  }
  frame.document.open();
  frame.document.write(
    `<!doctype html><html lang="${document.documentElement.lang}"><head><meta charset="utf-8"><title>${title}</title>${styles}</head><body>${buildBody(example, labels)}</body></html>`,
  );
  frame.document.close();
  await new Promise((resolve) => {
    const ready = () =>
      Promise.all(
        [...frame.document.images]
          .filter((img) => !img.complete)
          .map(
            (img) =>
              new Promise((done) => {
                img.onload = img.onerror = done;
              }),
          ),
      ).then(() => resolve());
    if (frame.document.readyState === "complete") {
      ready();
    } else {
      frame.addEventListener("load", ready);
    }
  });
  frame.focus();
  frame.print();
  window.setTimeout(() => iframe.remove(), CLEANUP_DELAY_MS);
}
