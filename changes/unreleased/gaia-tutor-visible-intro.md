Make the GAIA worked-example tutor see the course intro and a first section.

- The tutor's context block was JSON (`infotext` plus `visible_events: []`), and the model
  answered "die Ansicht ist bei mir leer" although the intro was present. The visible content
  is now plain text that names the intro as visible, and the tutor rules forbid claiming an
  empty view and tell it to correct an older such answer from the current context.
- Starting an example reveals its first event right away (course page and chat card), so the
  tutor never opens on a session that has nothing but the intro. "Weiter" reveals the next
  event as before.
- Tests cover the empty-events prompt, the auto-reveal and the tutor request.
