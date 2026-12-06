# Courses in the GAIA sidebar

GAIA now shows a **Kurse** section in the left sidebar instead of requiring
students to open the persona library every time. It lists the courses the user
subscribed to, opens one on its existing `/course/<id>` page, and marks the open
course like the other sidebar rows.

The `+` control opens a subscribe dialog fed by the persona catalogue
(`listCourses`), with search, a subscribed state, an error/retry path, and an
unsubscribe action in each row's menu. Subscriptions are a bookmark list in
localStorage (`chatai.course-subscriptions.v1`) holding the course id, persona
path, title and description, so the sidebar still renders when the catalogue is
unreachable. The section is brand data (`ui.courses`), inherited by
`gaia-tutor`; no other brand renders it. A `courses_sidebar` feature guide and
its `FEATURE_GUIDE_AVAILABILITY` entry are added.

The course page now uses the normal app shell: the left sidebar/rail stays in
place and the course content fills the centre column. Its old "Back to chat"
control is gone (`InfoLayout` gained `showBack` / `showBrand`, and the course
page passes `false` for both), so switching courses happens in the sidebar
instead of leaving the course view.
