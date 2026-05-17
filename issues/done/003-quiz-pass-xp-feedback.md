Status: ready-for-agent
Labels: ready-for-agent
Type: AFK

## Parent PRD

`issues/student-gamification-prd.md`

## What to build

Award XP from the quiz submission path when a student passes a quiz for the first time, and align quiz pass logic with the quiz's configured passing score.

The completed path is: a student submits quiz answers, the app scores the attempt using the quiz's stored passing score, a first passing attempt records one `quiz_passed` reward worth `25 XP`, and the quiz result feedback shows `+25 XP · Quiz passed`. Failed attempts and later passing retakes should not award or show new XP.

Reference the PRD's Implementation Decisions for configured passing scores, first-pass quiz XP, retake behavior, and failed-attempt behavior.

## Acceptance criteria

- [ ] Quiz pass/fail uses the quiz's configured passing score, with pass defined as score greater than or equal to the threshold.
- [ ] First-time quiz pass creates exactly one `quiz_passed` reward worth `25 XP` for the current student and quiz.
- [ ] Failed quiz attempts create no XP reward and do not count as newly earned XP feedback.
- [ ] Passing retakes after an earlier pass do not create duplicate XP rewards.
- [ ] Passing a quiz after earlier failed attempts creates the XP reward exactly once.
- [ ] The quiz result flow shows `+25 XP · Quiz passed` only when quiz XP is newly earned.
- [ ] Existing quiz attempt recording and best-score behavior continue to work.
- [ ] Tests cover configured passing-score behavior, failed attempt behavior, first pass award behavior, and retake idempotency.

## Blocked by

- Blocked by `issues/001-lesson-completion-xp-feedback.md`

## User stories addressed

- User story 3
- User story 6
- User story 7
- User story 20
- User story 22
- User story 34
- User story 38
- User story 41
