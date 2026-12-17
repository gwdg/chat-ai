# Ensure existing character rows really get their current system prompts

The profile refresh now recognises the first enriched catalogue revision as well (92 known historical
prompt hashes in total), rescans instead of skipping permanently, and a regression test verifies that
a catalogue character's profile is sent verbatim as the API system message. This fixes existing team
members that still held an older prompt even after the catalogue was updated.
