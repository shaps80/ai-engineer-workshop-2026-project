# PRD: Private Student Gamification

Status: ready-for-agent
Labels: ready-for-agent
Type: PRD

## Problem Statement

Students currently complete lessons and courses without a durable, visible sense of accomplishment. Existing progress is mostly expressed as course-level lesson completion and a percentage bar, which does not answer the student concern that after finishing many lessons they have "nothing to show for it." This weakens motivation and may contribute to students dropping off after only a few lessons.

Cadence needs a private, professional gamification layer that makes accumulated learning progress visible over time, creates near-term milestones, rewards quiz completion, and nudges daily learning behavior without adding public competition.

## Solution

Add a private student gamification system built around lifetime XP, global levels, understated rank names, and streaks.

Students earn XP for verified first-time learning events: completing lessons, passing quizzes, and completing courses. Their total XP determines a global account level and rank, visible on their dashboard and compactly in the sidebar. Streaks are calculated from distinct UTC days on which the student completes a lesson for the first time or passes a quiz for the first time, with one automatic grace day per rolling 7-day period.

The feature should enrich the existing dashboard, sidebar, lesson completion flow, and quiz result flow. It should not create leaderboards, public profiles, or instructor/team-admin gamification analytics.

## User Stories

1. As a student, I want my learning activity to accumulate into lifetime XP, so that I can see durable evidence of progress across Cadence.
2. As a student, I want completed lessons to award XP the first time I complete them, so that steady course progress feels meaningful.
3. As a student, I want passed quizzes to award bonus XP, so that quizzes feel worthwhile instead of optional busywork.
4. As a student, I want course completion to award bonus XP, so that finishing a course feels like a meaningful milestone.
5. As a student, I want XP rewards to happen only once per lesson, quiz, or course, so that my progress feels earned rather than farmable.
6. As a student, I want quiz retakes to improve my best score without repeatedly awarding XP, so that retakes stay focused on learning.
7. As a student, I want failed quiz attempts to avoid affecting XP or streaks, so that I am not rewarded for incomplete mastery.
8. As a student, I want a global level across all courses, so that my Cadence learning identity persists beyond a single course.
9. As a student, I want the dashboard to show my level, rank, total XP, and XP to next level, so that I understand where I am and what milestone comes next.
10. As a student, I want the sidebar to show a compact level and rank, so that my progress is visible without leaving my current workflow.
11. As a student, I want levels to use professional rank names, so that motivation feels appropriate for a professional learning platform.
12. As a student, I want level progress to be easy to understand, so that I can quickly tell how much XP I need before the next level.
13. As a student, I want my current streak to show on the dashboard, so that I have a reason to keep learning consistently.
14. As a student, I want my longest streak to show on the dashboard, so that past consistency still feels valuable after a break.
15. As a student, I want streaks to be based on meaningful activity, so that opening the app without progressing does not inflate my streak.
16. As a student, I want completing multiple lessons or quizzes on one day to count as one streak day, so that streaks measure consistency rather than volume.
17. As a student, I want a reasonable automatic grace day for streaks, so that missing one day does not immediately erase motivation.
18. As a student, I want the app to show when my streak has been protected, so that I understand why the current streak continued.
19. As a student, I want XP feedback immediately after completing a lesson, so that I understand the reward attached to the action.
20. As a student, I want XP feedback immediately after passing a quiz for the first time, so that I understand why quizzes matter.
21. As a student, I want XP feedback when I complete a course, so that the milestone is clear.
22. As a student, I do not want XP feedback for actions that already earned XP, so that repeated actions do not feel misleading.
23. As a student with existing progress, I want my completed lessons and passed quizzes to be reflected at launch, so that prior work is respected.
24. As a student with a previously completed course, I want course completion XP to be present after launch, so that I have credit for past milestones.
25. As a student with historical learning activity, I want streak data to consider past completion dates, so that current and longest streaks are accurate from available data.
26. As a student whose last learning activity was weeks ago, I do not want the app to invent a current streak, so that the displayed streak remains trustworthy.
27. As a student, I want gamification data to remain private to me, so that I do not feel publicly ranked or compared.
28. As a student in a team-purchased seat, I want my XP, level, rank, and streak to remain private, so that team admins cannot inspect motivational metrics.
29. As an instructor, I want existing course progress and quiz score views to keep working, so that gamification does not disrupt teaching workflows.
30. As an instructor, I do not need to see student XP, levels, ranks, or streaks, so that the product keeps motivation metrics private.
31. As a team admin, I want existing seat and coupon management to keep working, so that gamification does not change team-purchase operations.
32. As a product stakeholder, I want gamification to be noncompetitive, so that Cadence remains appropriate for professional learners.
33. As a product stakeholder, I want no leaderboards or public profiles, so that the feature motivates privately rather than socially.
34. As a product stakeholder, I want quiz incentives tied to passing scores, so that XP aligns with demonstrated understanding.
35. As a product stakeholder, I want course completion to remain lesson-based for MVP, so that the feature does not redefine existing course progress semantics.
36. As a product stakeholder, I want the MVP to avoid badges and achievements, so that the team can validate the core retention mechanic first.
37. As an engineer, I want XP awards stored in a ledger, so that rewards are auditable, idempotent, and backfillable.
38. As an engineer, I want reward uniqueness enforced by event identity, so that repeated form submissions cannot duplicate XP.
39. As an engineer, I want streaks calculated from reward activity dates, so that the calculation can be tested independently.
40. As an engineer, I want course-completion XP awarded automatically when the final lesson is completed, so that the system does not depend on a separate manual action.
41. As an engineer, I want quiz pass logic to use each quiz's configured passing score, so that stored attempts, UI feedback, and XP awards agree.
42. As an engineer, I want launch backfill to be idempotent, so that migrations can run safely once per environment.
43. As a support operator, I want XP to be lifetime and non-reversible, so that unenrollment or progress reset does not create confusing point subtraction cases.
44. As a future product stakeholder, I want the ledger to preserve event provenance, so that activity history or analytics can be considered later without changing the source of truth.

## Implementation Decisions

- Build a gamification domain module as a deep, testable module that owns XP policy, reward event creation, level calculation, rank naming, and summary derivation behind a small public interface.
- The main affected modules are:
  - Gamification domain: new reward ledger APIs, XP policy, level/rank calculation, streak calculation, and current-student summary generation.
  - Database schema and migrations: new ledger table, uniqueness constraints, indexes for summary/streak queries, and idempotent launch backfill.
  - Lesson progress: first-time lesson completion should award lesson XP, refresh gamification summary data for feedback, and trigger course-completion detection.
  - Enrollment/course completion: completing the final lesson in a course should mark the enrollment complete and award course-completion XP once.
  - Quiz scoring and quiz submission: quiz pass/fail should use the configured passing score, and first-time quiz passes should award quiz XP.
  - Dashboard experience: the dashboard loader and header UI should expose total XP, level, rank, XP to next level, current streak, and longest streak.
  - Sidebar experience: the app layout loader and sidebar user area should expose compact level/rank for the current student.
  - Feedback surfaces: lesson completion and quiz result flows should return/display newly earned XP and streak status when relevant.
  - Test utilities and fixtures: test database setup and seed-style fixtures should support the new ledger and representative gamification states.
- Add a reward/activity ledger as the source of truth for gamification. Each row records the user, event type, XP amount, awarded timestamp, and the relevant domain reference for the event.
- The ledger event types for MVP are `lesson_completed`, `quiz_passed`, and `course_completed`.
- Enforce idempotency with uniqueness by user, event type, and referenced entity so the same student cannot earn the same lesson, quiz, or course XP twice.
- Award `10 XP` for first-time lesson completion.
- Award `25 XP` for first-time quiz pass.
- Award `50 XP` for first-time course completion.
- Do not award XP for quiz retakes after the first pass, progress resets, lesson reviews, failed quiz attempts, logging in, opening a lesson, or video watch progress.
- Treat XP as lifetime and non-reversible for MVP. Unenrollment or reset progress should not delete or subtract prior ledger rows.
- Calculate levels globally from lifetime XP across all courses.
- Use `100 XP` per level: Level 1 starts at `0 XP`, Level 2 starts at `100 XP`, and each subsequent level adds another `100 XP`.
- Use professional rank names with the level number: Starter, Builder, Practitioner, Specialist, Expert, and Master for Level 6 and beyond.
- Show XP to next level where level progress is displayed.
- Use the existing course progress model for course completion: completing all lessons in a course marks the enrollment complete.
- Course completion should be detected automatically after lesson completion. When all lessons in the course are complete, set the enrollment completion timestamp and award `course_completed` XP once.
- Quizzes should not be required for course completion in MVP.
- Quiz XP should use the quiz's configured passing score, with passing defined as score greater than or equal to that threshold.
- Align quiz scoring behavior so the persisted attempt, UI result, and gamification award use the same passing rule.
- Streak activity days are distinct UTC dates with at least one first-time `lesson_completed` or first-time `quiz_passed` event.
- `course_completed` awards XP but does not count as a separate streak activity event because it is derived from lesson completion.
- Multiple qualifying reward events on the same UTC date count as one active streak day.
- Calculate current streak and longest streak from activity dates.
- Apply one automatic streak grace day per rolling 7-day period when a student misses exactly one day.
- Do not expose a manual streak-freeze inventory in MVP. If the automatic grace day protects the current streak, show a small "streak protected" state.
- Use UTC for streak day boundaries because the app does not currently store user timezones.
- Backfill existing progress during the migration that creates the ledger. Backfill should insert qualifying lesson, quiz, and course completion events idempotently.
- Backfill streak history from historical lesson completion and quiz attempt timestamps where available. Do not invent a current streak when the last qualifying activity is stale.
- Display the private gamification summary in the dashboard header with level, rank, total XP, XP to next level, current streak, and longest streak.
- Display compact level and rank in the sidebar user area for students.
- Show reward feedback in existing lesson completion and quiz result flows using compact factual messaging such as `+10 XP · Lesson complete`, `+25 XP · Quiz passed`, `+50 XP · Course complete`, and the current streak when relevant.
- Do not add a dedicated gamification page for MVP.
- Do not expose gamification data to instructors, admins, or team admins in MVP. Existing instructor progress and quiz-score views remain unchanged.
- Keep the implementation compatible with existing server-rendered loaders and form actions. Reward summaries should be loaded server-side for the current student only.
- Avoid a mutable XP total on the user record as the source of truth. Totals may be derived from the ledger, with caching considered later only if needed.

## Testing Decisions

- Good tests should assert external behavior: which rewards are created, what summaries are returned, how streaks are calculated, and what actions return to callers. Tests should avoid coupling to private helper functions or implementation details.
- Add service-level tests for first-time lesson completion awarding exactly one `lesson_completed` reward.
- Add service-level tests proving repeated lesson completion does not duplicate XP.
- Add service-level tests for quiz pass awarding exactly one `quiz_passed` reward when the score meets the quiz's passing score.
- Add service-level tests proving failed quiz attempts and later passing retakes behave correctly: failed attempts award no XP, the first pass awards XP, and later passing retakes do not.
- Add service-level tests for course completion detection after the final lesson is completed.
- Add service-level tests proving course completion XP is awarded once and enrollment completion is marked once.
- Add tests for level calculation at boundaries, including `0 XP`, `99 XP`, `100 XP`, `199 XP`, `200 XP`, and Level 6+ rank naming.
- Add tests for XP-to-next-level calculation.
- Add tests for current streak and longest streak using distinct UTC activity dates.
- Add tests for multiple reward events on the same UTC day counting as one streak day.
- Add tests for the automatic grace day rule, including a protected one-day gap and a broken streak after the allowed grace is exhausted.
- Add migration or integration coverage for backfill idempotency where practical. The important behavior is that running the backfill logic twice does not duplicate ledger rows.
- Add loader/action-level tests only where service tests cannot cover visible behavior, such as reward feedback returned from lesson completion or quiz submission actions.
- Prior art exists in the current service test suite for progress, enrollment, quiz, course, team, category, coupon, PPP, and country behavior. Follow those patterns: isolated in-memory database setup, seeded domain data, and direct assertions on service outputs.

## Out of Scope

- Leaderboards.
- Public profiles.
- Public rank display.
- Instructor gamification analytics.
- Team-admin gamification analytics.
- Badges and achievements.
- A dedicated gamification history or activity ledger page.
- User-configurable timezones.
- Capturing or storing user timezones.
- Manual streak freeze inventory.
- Purchasing or earning explicit streak-freeze items.
- XP subtraction or reversal.
- Making quizzes required for course completion.
- Social sharing.
- Notifications or emails about XP, levels, or streaks.
- Admin tools for manually editing XP.
- Analytics dashboards for retention impact.

## Further Notes

- This PRD comes from Sarah Chen's product request to improve retention with private, professional gamification.
- The current app already has users, enrollments, lesson progress, course progress calculations, quizzes, quiz attempts, dashboard progress cards, and lesson-level quiz submission. The MVP should build on those concepts instead of replacing them.
- The current quiz scoring path should be reviewed because the schema supports per-quiz passing scores while at least one scoring path appears to hardcode a threshold. Gamification depends on a single authoritative pass decision.
- The current lesson flow marks lessons in progress when viewed and complete when submitted. It does not appear to automatically complete enrollments in the live lesson flow, so course-completion automation is part of this feature.
- The agreed product stance is private, noncompetitive, and professional: enough motivation to make progress visible, without turning Cadence into a game or social ranking product.
