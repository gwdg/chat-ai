### LaTeX math with currency dollars and one-line display blocks

Math containing a literal dollar sign, such as `\(e=5.2\frac{\$}{€}\)` or `$p=25.6\$$`, no longer closes its expression early: the escaped dollar is rendered through KaTeX's `\char"24` instead of a dollar delimiter. A `$$…$$` formula on one line is now emitted as a proper display-math block instead of inline math.

LaTeX math inside the assistant reasoning/thinking block is now rendered through the same KaTeX pipeline instead of appearing as raw source.
