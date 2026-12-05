Add a skill tree to the course page.

The Learn view has a new **Skill tree** tab next to Skills. It lays the course's
skills out in prerequisite layers, draws every dependency as an edge, and lets a
topic filter narrow the graph to that topic plus the prerequisites it needs.
Selecting a skill highlights its immediate prerequisites and dependents and
opens the same actions as the list view: open its learning page, practise its
questions or ask the course tutor about it.

The layout is a small pure helper (`utils/courseSkillTree.js`), so it needs no
graph library and the course page keeps its existing bundle.
