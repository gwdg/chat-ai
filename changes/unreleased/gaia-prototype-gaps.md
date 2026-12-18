Close the remaining GAIA prototype gaps that fit the Arcana/course architecture.

- Worked examples now include an LLM tutor chat in the player and chat card: the model sees only
  visible events, the current question's reference answer/instruction and `tutor_prompt`; tutor
  messages persist in the local session; `weiter`/`continue` advance the lesson without a model call.
- Chat answers that used Arcana Tools are sentence-verified against the cited excerpts by an LLM
  judge. Flagged sentences get inline verdict markers and a dialog with the excerpt number, quote and
  AI notice; a failed check leaves the answer intact.
- Arcana images: the `get_image` MCP tool (saia-rag-cli) serves embedded image bytes; `search_arcana`,
  `read_arcana_document` and `retrieve_document` return image blocks for vision models, plain-chat tools
  attach them to the reply and send them to image-capable models, and source-card / Markdown previews
  resolve `![Image](id)` references.
- Adds Meta-chat use cases for the new features, gated by their deployment and brand
  features: worked example with tutor chat, open quiz AI judge, worked example in the course
  chat, and Arcana source/image answer verification.
- Adds tests for verification, tutor prompts, images, use-case gating and the new UI markers.
