import { describe, expect, it } from "vitest";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkMath from "remark-math";
import remarkRehype from "remark-rehype";
import rehypeKatex from "rehype-katex";

import { preprocessLaTeX } from "../MarkdownRenderer";

const collectNodes = (node, type, result = []) => {
  if (node.type === type) result.push(node);
  for (const child of node.children ?? []) {
    collectNodes(child, type, result);
  }
  return result;
};

const parse = (source) => {
  const processed = preprocessLaTeX(source);
  const ast = unified().use(remarkParse).use(remarkMath).parse(processed);
  return { processed, ast };
};

const render = (source) => {
  const processor = unified()
    .use(remarkParse)
    .use(remarkMath)
    .use(remarkRehype)
    .use(rehypeKatex, {
      output: "htmlAndMathml",
      throwOnError: true,
      strict: false,
      trust: false,
    });
  const processed = preprocessLaTeX(source);
  const mdast = processor.parse(processed);
  const hast = processor.runSync(mdast);
  return { processed, mdast, hast };
};

const hasClass = (node, className) => {
  if (node.type === "element") {
    const classes = node.properties?.className;
    if (Array.isArray(classes) && classes.includes(className)) return true;
  }
  return (node.children ?? []).some((child) => hasClass(child, className));
};

const katexErrorCount = (node) => {
  let count = hasClass(node, "katex-error") ? 1 : 0;
  for (const child of node.children ?? []) {
    count += katexErrorCount(child);
  }
  return count;
};

describe("LaTeX math markdown pipeline", () => {
  it("parses the one-line reaction-functions regression as one display math node", () => {
    const source =
      "**Reaktionsfunktionen:**\n$$g_1=\\rho_1(g_2)=\\max\\{0,\\,(90-g_2)/2\\},\\qquad g_2=\\rho_2(g_1)=\\max\\{0,\\,(90-g_1)/2\\}.$$";
    const { ast } = parse(source);
    const displayMath = collectNodes(ast, "math");
    const inlineMath = collectNodes(ast, "inlineMath");

    expect(inlineMath).toHaveLength(0);
    expect(displayMath).toHaveLength(1);
    expect(displayMath[0].value).toBe(
      "g_1=\\rho_1(g_2)=\\max\\{0,\\,(90-g_2)/2\\},\\qquad g_2=\\rho_2(g_1)=\\max\\{0,\\,(90-g_1)/2\\}.",
    );
    const text = collectNodes(ast, "text")
      .map((node) => node.value)
      .join("");
    expect(text).toContain("Reaktionsfunktionen:");
    expect(text).not.toContain("$$");

    const { hast } = render(source);
    expect(katexErrorCount(hast)).toBe(0);
    expect(hasClass(hast, "katex-display")).toBe(true);
  });

  it("parses the currency regression as two inline math nodes without a KaTeX error", () => {
    const source =
      "The exchange rate is \\(e=5.2\\frac{\\$}{€}\\) , and the price is $p=25.6\\$$.";
    const { ast } = parse(source);
    const displayMath = collectNodes(ast, "math");
    const inlineMath = collectNodes(ast, "inlineMath");

    expect(displayMath).toHaveLength(0);
    expect(inlineMath.map((node) => node.value)).toEqual([
      'e=5.2\\frac{\\char"24 }{€}',
      'p=25.6\\char"24 ',
    ]);

    const { hast } = render(source);
    expect(katexErrorCount(hast)).toBe(0);
    expect(hasClass(hast, "katex")).toBe(true);
    expect(hasClass(hast, "katex-display")).toBe(false);
  });

  it("parses mixed Delimiters as block and inline math with the expected values", () => {
    const source = [
      "Inline \\(a+b\\) and raw $c+d$.",
      "",
      "\\[E = mc^2\\]",
      "",
      "$$\\frac{\\$}{€} = 1.1$$",
      "",
      "Price $p=25.6\\$$.",
    ].join("\n");
    const { ast } = parse(source);

    expect(collectNodes(ast, "math").map((node) => node.value)).toEqual([
      "E = mc^2",
      '\\frac{\\char"24 }{€} = 1.1',
    ]);
    expect(collectNodes(ast, "inlineMath").map((node) => node.value)).toEqual([
      "a+b",
      "c+d",
      'p=25.6\\char"24 ',
    ]);

    const { hast } = render(source);
    expect(katexErrorCount(hast)).toBe(0);
    expect(hasClass(hast, "katex-display")).toBe(true);
  });

  it("does not turn currency-like dollars outside math into math nodes", () => {
    const source = "Between $20,000 and $30,000, the fee is $5.";
    const { processed, ast } = parse(source);

    expect(processed).toBe(
      "Between \\$20,000 and \\$30,000, the fee is \\$5.",
    );
    expect(collectNodes(ast, "math")).toHaveLength(0);
    expect(collectNodes(ast, "inlineMath")).toHaveLength(0);
    expect(
      collectNodes(ast, "text")
        .map((node) => node.value)
        .join(""),
    ).toBe(source);
  });

  it("keeps math syntax inside fenced and inline code out of the math nodes", () => {
    const source = [
      "```tex",
      "$$\\frac{\\$}{€}$$",
      "\\[x\\]",
      "```",
      "",
      "Use `\\(y\\)` and `$z$` literally, then \\(w\\).",
    ].join("\n");
    const { ast } = parse(source);

    expect(collectNodes(ast, "math")).toHaveLength(0);
    expect(collectNodes(ast, "inlineMath").map((node) => node.value)).toEqual(
      ["w"],
    );
    const codeValues = collectNodes(ast, "code").map((node) => node.value);
    expect(codeValues).toContain("$$\\frac{\\$}{€}$$\n\\[x\\]");
    const inlineCodeValues = collectNodes(ast, "inlineCode").map(
      (node) => node.value,
    );
    expect(inlineCodeValues).toContain("\\(y\\)");
    expect(inlineCodeValues).toContain("$z$");

    const { hast } = render(source);
    expect(katexErrorCount(hast)).toBe(0);
  });

  it("keeps \\\\[4pt] row separators and renders aligned display math", () => {
    const source =
      "\\[\\begin{aligned} a &= b \\\\[4pt] c &= d \\end{aligned}\\]";
    const { ast } = parse(source);
    const displayMath = collectNodes(ast, "math");

    expect(displayMath).toHaveLength(1);
    expect(displayMath[0].value).toBe(
      "\\begin{aligned} a &= b \\\\[4pt] c &= d \\end{aligned}",
    );

    const { hast } = render(source);
    expect(katexErrorCount(hast)).toBe(0);
    expect(hasClass(hast, "katex-display")).toBe(true);
  });

  it("keeps an existing multiline $$ block as display math", () => {
    const { ast } = parse("$$\na+b=c\n$$");
    const displayMath = collectNodes(ast, "math");

    expect(displayMath).toHaveLength(1);
    expect(displayMath[0].value.trim()).toBe("a+b=c");
    expect(collectNodes(ast, "inlineMath")).toHaveLength(0);
    expect(
      collectNodes(ast, "text")
        .map((node) => node.value)
        .join(""),
    ).not.toContain("$$");
  });
});
