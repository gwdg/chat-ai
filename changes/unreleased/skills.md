### File-based task skills

Chats can load reusable skills from `.skills/<name>/SKILL.md` in the chat folder or an attached workspace. The picker shows name and description, `/skill-name` invokes a matching skill, and only invoked skills are injected into the prompt. A skill can include text resources; scripts are listed but never executed or injected automatically.

Personas can link curated skills stored under `_skills/` in the persona repository; loading a persona imports those files into the new chat. A global preference selects manual invocation, confirmation before the assistant loads a skill, or automatic selection by the assistant.
