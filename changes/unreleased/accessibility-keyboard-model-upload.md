Fix screen-reader and keyboard access to the model picker and file-attachment controls.

- The model list in both selector variants now opens with focus in its search field. Arrow Down/Up and Home/End move focus through model buttons and group headers, so the screen reader reads each model; Enter selects, and Escape closes the picker and returns focus to its trigger. Enter in a non-empty search selects the first matching model.
- Give model buttons explicit names and expose the selected model with `aria-current`. Replace the pseudo-tabs for list/extended/grid view with labelled toggle buttons.
- Render the no-workspace paperclip as a labelled native button instead of a clickable icon, and hide its file input from the accessibility tree. Label and type the media-attachment button as well.
- Cover both selector variants and both attachment controls with keyboard tests.
