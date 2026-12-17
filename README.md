# LearnWise V7
Read START-HERE.md for the demo and SUPABASE.md for backend setup. Earlier release notes follow.

# LearnWise V1 — Study Studio
A responsive, static, local-first student workspace. Deployable files live in dist/.
V1: landing, dashboard, subjects, tasks, focus timer, notes, mood/reflection, progress, personalized preferences, rule-based study companion. No model API, login, or cloud sync. Local data stays in browser.
Planned V2: adaptive scheduling + accounts and durable storage; V3: real tutor and quizzes; V4: academic analytics and revision engine; V5: orchestrated agents, consent-based wellbeing support, reliability and deployment polish. Each phase retains existing functionality.

V1.1: Original illustrated cozy study room, woodland deer breathing and cosmic meditation spaces. Locally saved completed relaxation sessions, timed breathing cycles, optional original raga-inspired Web Audio soundscapes, volume control and responsive illustrations. No medical claims or clinical guidance.

V1.2: visual redesign with local Fraunces and DM Sans typography, editorial landing, illustrated destination cards, grouped navigation, new bento dashboard and live daily goal ring, responsive light/dark design. Existing data schema and all V1.1 tools preserved.

V2: task-based adaptive planner with 14-day estimate and 7-day interactive schedule, deadline and capacity checks, partial completion, student profile and availability preferences, illustrated planner and study companion scenes. The companion remains rule-based. Private signed-in academic backups use D1 with revision checks; backups are manual and exclude notes, chats and wellbeing entries. No access policy changes. Build with node scripts/build-worker.mjs; API tests: node scripts/test-api.mjs.

V3: Learning library with six original starter lessons, custom syllabus topics, notes and optional question authoring; local notes-based tutoring and recall cards; practice scoring, attempt history and weak-topic revision tasks. No connected generative model; tutor uses selected lesson content and does not claim open-ended expertise. Learning records and user-added syllabus content stay local in this release; V2 academic backup still covers planner data only. Tests: node scripts/test-learning.mjs.

V5: Daily study team coordinates local task priorities, review dates, lesson and quiz handoffs and optional breaks. Accepted sessions stay in local storage and expire daily. On supported browsers an opt-in LanguageModel workflow runs planning, tutoring and review sequentially using a step and its lesson notes. No external model credentials. Run node scripts/test-team.mjs for session checks and a simulated model test.
