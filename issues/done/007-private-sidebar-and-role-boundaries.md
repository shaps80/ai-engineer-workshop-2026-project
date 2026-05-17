Status: ready-for-agent
Labels: ready-for-agent
Type: AFK

## Parent PRD

`issues/student-gamification-prd.md`

## What to build

Add the compact private student gamification summary to the sidebar and verify that gamification data does not leak into instructor, admin, or team-admin views.

The completed path is: a student with XP sees compact `Level N · Rank` progress in the sidebar user area, while non-student management surfaces continue to show only their existing progress, quiz, team, and admin data. This slice should keep the feature private and noncompetitive.

Reference the PRD's Solution, Implementation Decisions, and Out of Scope sections for private-only visibility, no leaderboards, and no instructor/team-admin analytics.

## Acceptance criteria

- [ ] The student sidebar user area shows compact level and rank for the current student.
- [ ] The sidebar handles students with no rewards gracefully.
- [ ] The sidebar does not show another student's gamification data.
- [ ] Instructor course/student views do not expose XP, level, rank, or streak.
- [ ] Admin views do not expose XP, level, rank, or streak.
- [ ] Team-admin views do not expose XP, level, rank, or streak.
- [ ] Existing sidebar navigation, recent courses, theme toggle, settings, and logout behavior continue to work.
- [ ] Tests or focused checks verify current-student-only sidebar data and absence of gamification data from management surfaces where practical.

## Blocked by

- Blocked by `issues/002-dashboard-level-summary.md`

## User stories addressed

- User story 10
- User story 27
- User story 28
- User story 29
- User story 30
- User story 31
- User story 32
- User story 33
- User story 36
