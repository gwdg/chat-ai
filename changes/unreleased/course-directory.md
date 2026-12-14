# Courses come from their own local directory

`courseDirectory` in `front.json` names a local course repository (for example
`../gaia-teaching-courses`). Vite serves it under `/course-source/` in
development and copies it into the bundle, and `utils/courseCatalog.js` reads
the course definitions from there instead of looking for course personas in the
persona catalogue.

A course repository keeps one definition per course at its root
(`<course-id>.json` with the `course` block) next to a `<course-id>/` folder with
the skills, quiz and learning pages. The GAIA sample config and the local
`dev/gaia` stack point at `../gaia-teaching-courses`; the stack mounts it into
the front container and `setup.sh` clones it when missing. Without a configured
directory the previous persona-catalogue behaviour is unchanged, so deployments
that keep their courses in `chat-ai-personas/courses` still load them.

A course chat that stored an older `courses/<id>.json` persona path keeps
working: the loader falls back to the persona library for that path.
