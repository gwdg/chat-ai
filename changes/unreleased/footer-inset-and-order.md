# Align the footer's left edge and swap its two right-hand controls

The desktop footer put the first link 4 px from the window edge; the released
"main" footer started at 12 px. The link row now keeps the 12 px inset on
desktop (`md:px-3`) and the small 4 px margin on a phone.

The "Install app" button and the light/dark switch changed places, so the
footer's right side reads ISO claim, install, theme, language. A unit test pins
the new order.
