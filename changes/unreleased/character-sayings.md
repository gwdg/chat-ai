# Character-specific saying instead of the generic suggestion heading

Each catalogue character now has a typical suggestion opening stored in English and German
(`team/sayings.ts`, exposed as `saying` on catalogue entries and saved on newly added participant
rows). When a character's reply suggestions render, their saying replaces the generic "Suggested
follow-ups" heading ("Mein Vorschlag" / "My suggestion" is the fallback for custom members), keeping
normal capitalization rather than the uppercase label style.
