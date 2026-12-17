Keep typed text in the prompt box while an answer is streaming.

Assistant streaming updates replace the conversation message list on every
chunk, which used to make the prompt box sync back to the empty draft and wipe
input typed during generation. The prompt now only adopts the stored draft
when the conversation or the draft text itself changes.
