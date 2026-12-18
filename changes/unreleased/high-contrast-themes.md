Add dark and bright high contrast themes to the Chat AI brand's theme chooser.

The footer now opens a theme chooser on the Chat AI brand with **High contrast
(dark)** (white on black, bright accent colours) and **High contrast (bright)**
(black on white, bright yellow user bubbles, strong accent colours) alongside
Light and Dark. Both themes use thicker 2px borders and are stored in the
existing device-local `interface_settings.theme` setting, so they survive a
reload and keep their dark/bright scheme. The theme chooser is a real button
menu with pressed states, and its guide text mentions the high contrast
options.
