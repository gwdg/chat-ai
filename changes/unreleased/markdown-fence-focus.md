Keep the caret when typing an answer in a chat's quiz card.

- `MarkdownRenderer` built its `components` object (with an inline `code` renderer) inside
  `renderContentByMode`, so every re-render handed react-markdown a new component type and
  remounted every fence below it. The course quiz card writes its answer to the assistant
  message on each change, so typing in an open question lost the focus after every character;
  the same remount flashed an already rendered quiz card whenever the reply changed or finished
  streaming.
- The object is now created once and reads `isLoading` through a ref, so no message update or
  stream state change remounts a fence. That fixes every stateful fence in a message, not just
  the quiz.
- Regression test drives an open answer through the real GAIA quiz fence and asserts the caret
  stays in the field.
