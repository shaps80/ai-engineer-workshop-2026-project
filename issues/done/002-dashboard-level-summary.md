Status: ready-for-agent
Labels: ready-for-agent
Type: AFK

## Parent PRD

`issues/student-gamification-prd.md`

## What to build

Make the dashboard show the student's private lifetime progress from the reward ledger.

The completed path is: a student with reward ledger entries opens the dashboard and sees total XP, level, rank, XP to next level, and a clear level-progress indicator. This slice should keep the summary global across all courses and use the professional rank names defined in the PRD.

Reference the PRD's Solution and Implementation Decisions for global levels, `100 XP` level boundaries, rank naming, and dashboard placement.

## Acceptance criteria

- [ ] The dashboard header shows total lifetime XP for the current student.
- [ ] The dashboard header shows global level and rank based on lifetime XP.
- [ ] The dashboard header shows XP remaining to the next level.
- [ ] Level calculation follows `100 XP` per level, with Level 1 starting at `0 XP`.
- [ ] Rank naming follows the PRD: Starter, Builder, Practitioner, Specialist, Expert, and Master for Level 6 and beyond.
- [ ] The dashboard remains usable for a student with no rewards, showing Level 1, Starter, and `0 XP`.
- [ ] Dashboard data is loaded only for the current student.
- [ ] Tests cover level boundaries, rank names, XP-to-next-level calculation, and dashboard summary behavior.

## Blocked by

- Blocked by `issues/001-lesson-completion-xp-feedback.md`

## User stories addressed

- User story 1
- User story 8
- User story 9
- User story 11
- User story 12
