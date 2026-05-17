Status: ready-for-agent
Labels: ready-for-agent
Type: AFK

## Parent PRD

`issues/student-gamification-prd.md`

## What to build

Backfill gamification rewards from existing learning progress so current students immediately see credit for prior work.

The completed path is: after running migrations/backfill against existing data, an existing student opens the dashboard and sees XP, level, and streak data derived from historical completed lessons, passed quizzes, and completed courses. The backfill must be idempotent so running it more than once does not duplicate rewards.

Reference the PRD's Implementation Decisions for launch backfill, historical timestamps, idempotency, and not inventing current streaks from stale activity.

## Acceptance criteria

- [ ] Existing completed lesson progress is backfilled into `lesson_completed` rewards worth `10 XP` each.
- [ ] Existing passed quiz attempts are backfilled into `quiz_passed` rewards worth `25 XP` each.
- [ ] Existing completed enrollments are backfilled into `course_completed` rewards worth `50 XP` each.
- [ ] Backfilled reward timestamps preserve the best available historical event timestamp for streak calculations.
- [ ] Running the backfill more than once does not create duplicate rewards.
- [ ] After backfill, the dashboard summary reflects historical XP and level for existing students.
- [ ] After backfill, streak calculations use historical activity dates but do not create a current streak when the last activity is stale.
- [ ] Tests or migration checks cover representative backfill rows and idempotency.

## Blocked by

- Blocked by `issues/001-lesson-completion-xp-feedback.md`
- Blocked by `issues/003-quiz-pass-xp-feedback.md`
- Blocked by `issues/004-course-completion-xp-feedback.md`
- Blocked by `issues/005-streak-summary-and-protection.md`

## User stories addressed

- User story 23
- User story 24
- User story 25
- User story 26
- User story 42
