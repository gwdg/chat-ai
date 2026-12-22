import { describe, expect, it } from "vitest";

import { preprocessLaTeX } from "../MarkdownRenderer";

describe("preprocessLaTeX", () => {
  it("leaves fenced code untouched, backtick and tilde alike", () => {
    const backtick = "```\nprint('\\\\(x\\\\)')\n```";
    const tilde = "~~~\nprint('\\\\(x\\\\)')\n~~~";

    expect(preprocessLaTeX(backtick)).toBe(backtick);
    expect(preprocessLaTeX(tilde)).toBe(tilde);
  });

  it("leaves inline code untouched", () => {
    expect(preprocessLaTeX("use `\\(` to open a group")).toBe(
      "use `\\(` to open a group",
    );
  });

  it("still converts inline LaTeX outside code", () => {
    expect(preprocessLaTeX("Euler: \\(e^{i\\pi}+1=0\\)")).toBe(
      "Euler: $e^{i\\pi}+1=0$",
    );
  });
});

describe("preprocessLaTeX math blocks and escaped dollars", () => {
  it("turns a one-line $$ formula into a display-math block", () => {
    const source =
      "**Reaktionsfunktionen:**\n$$g_1=\\rho_1(g_2)=\\max\\{0,\\,(90-g_2)/2\\},\\qquad g_2=\\rho_2(g_1)=\\max\\{0,\\,(90-g_1)/2\\}.$$";
    expect(preprocessLaTeX(source)).toContain(
      "$$\ng_1=\\rho_1(g_2)=\\max\\{0,\\,(90-g_2)/2\\},\\qquad g_2=\\rho_2(g_1)=\\max\\{0,\\,(90-g_1)/2\\}.\n$$",
    );
  });

  it("wraps a standalone one-line $$ formula in blank lines", () => {
    expect(preprocessLaTeX("$$a^2+b^2=c^2$$")).toBe(
      "\n\n$$\na^2+b^2=c^2\n$$\n\n",
    );
  });

  it("turns a one-line \\[...\\] display formula into a display-math block", () => {
    expect(preprocessLaTeX("\\[x = \\frac{1}{2}\\]")).toBe(
      "\n\n$$\nx = \\frac{1}{2}\n$$\n\n",
    );
  });

  it("turns \\(...\\) into inline math", () => {
    expect(preprocessLaTeX("area \\(\\pi r^2\\) here")).toBe(
      "area $\\pi r^2$ here",
    );
  });

  it("keeps raw $...$ inline math and its delimiters intact", () => {
    expect(preprocessLaTeX("raw $x^2$ stays inline")).toBe(
      "raw $x^2$ stays inline",
    );
  });

  it("keeps literal currency dollars inside math from closing the expression", () => {
    const source =
      "The exchange rate is \\(e=5.2\\frac{\\$}{€}\\) , and the price is $p=25.6\\$$.";
    const result = preprocessLaTeX(source);
    expect(result).toContain(
      '$e=5.2\\frac{\\char"24 }{€}$',
    );
    expect(result).toContain('$p=25.6\\char"24 $.');
  });

  it("protects escaped literal dollars in $$ and \\[...\\] display math", () => {
    expect(preprocessLaTeX("$$\\frac{\\$}{€}$$")).toBe(
      '\n\n$$\n\\frac{\\char"24 }{€}\n$$\n\n',
    );
    expect(preprocessLaTeX("\\[\\text{cost} = \\$5\\]")).toBe(
      '\n\n$$\n\\text{cost} = \\char"24 5\n$$\n\n',
    );
  });

  it("escapes currency-like dollars outside math", () => {
    expect(preprocessLaTeX("Between $20,000 and $30,000.")).toBe(
      "Between \\$20,000 and \\$30,000.",
    );
    expect(preprocessLaTeX("Only $5.")).toBe("Only \\$5.");
    expect(preprocessLaTeX("A bare $ sign.")).toBe("A bare \\$ sign.");
    expect(preprocessLaTeX("Already escaped \\$7 stays escaped.")).toBe(
      "Already escaped \\$7 stays escaped.",
    );
  });

  it("converts multiple mixed expressions without leaving placeholders", () => {
    const source =
      "Inline \\(a+b\\), raw $c+d$, and\n$$e+f=g$$\nThen \\[h=i\\] and $j=25.6\\$$.";
    const result = preprocessLaTeX(source);

    expect(result).toContain("Inline $a+b$, raw $c+d$, and");
    expect(result).toContain("\n\n$$\ne+f=g\n$$\n\n");
    expect(result).toContain("\n\n$$\nh=i\n$$\n\n");
    expect(result).toContain('$j=25.6\\char"24 $.');
    expect(result).not.toMatch(/<<LATEX_\d+>>/);
  });

  it("leaves fenced blocks and inline code untouched while converting math outside them", () => {
    const source = [
      "```tex",
      "$$\\frac{\\$}{€}$$",
      "\\[x\\]",
      "\\(y\\)",
      "```",
      "~~~",
      "$z$ \\$5",
      "~~~",
      "Use `$a$` and `\\(b\\)`, then \\(c\\).",
    ].join("\n");

    expect(preprocessLaTeX(source)).toBe(
      [
        "```tex",
        "$$\\frac{\\$}{€}$$",
        "\\[x\\]",
        "\\(y\\)",
        "```",
        "~~~",
        "$z$ \\$5",
        "~~~",
        "Use `$a$` and `\\(b\\)`, then $c$.",
      ].join("\n"),
    );
  });

  it("does not rewrite \\\\[4pt] row separators inside display math", () => {
    const source =
      "\\[\\begin{aligned} a &= b \\\\[4pt] c &= d \\end{aligned}\\]";
    expect(preprocessLaTeX(source)).toBe(
      "\n\n$$\n\\begin{aligned} a &= b \\\\[4pt] c &= d \\end{aligned}\n$$\n\n",
    );
  });
});
