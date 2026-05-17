Status: ready-for-agent
Labels: ready-for-agent
Type: AFK

## Parent PRD

`issues/student-gamification-prd.md`

## What to build

Build the first narrow gamification tracer: when a student completes a lesson for the first time, Cadence records a durable reward event and the lesson flow shows `+10 XP · Lesson complete`.

This slice should establish the minimum reward ledger needed for real behavior, but it should not try to build every gamification surface. The completed path is: student submits lesson completion, the app persists one `lesson_completed` reward worth `10 XP`, and the existing lesson UI gives specific XP feedback only when XP was newly earned.

Reference the PRD's Solution and Implementation Decisions for the XP ledger, first-time reward, lifetime XP, and idempotency rules.

## Acceptance criteria

- [ ] First-time lesson completion creates exactly one `lesson_completed` reward worth `10 XP` for the current student and lesson.
- [ ] Repeating lesson completion for the same student and lesson does not create a duplicate reward.
- [ ] Repeating lesson completion does not show newly earned XP feedback.
- [ ] The lesson completion flow shows `+10 XP · Lesson complete` when lesson XP is newly earned.
- [ ] Existing lesson progress behavior still works: completed lessons remain completed, in-progress handling still works, and course navigation is not broken.
- [ ] XP rewards are treated as lifetime records and are not removed by existing reset or review behavior in this slice.
- [ ] Service-level tests cover first-time award creation, duplicate prevention, and no duplicate feedback result.
- [ ] The implementation keeps the reward ledger as the source of truth rather than adding a mutable XP total to the user record.

## Blocked by

None - can start immediately

## User stories addressed

- User story 1
- User story 2
- User story 5
- User story 19
- User story 22
- User story 37
- User story 38
- User story 43
- User story 44
