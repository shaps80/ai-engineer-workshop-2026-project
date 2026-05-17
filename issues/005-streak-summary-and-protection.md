Status: ready-for-agent
Labels: ready-for-agent
Type: AFK

## Parent PRD

`issues/student-gamification-prd.md`

## What to build

Show private learning streaks based on qualifying reward activity, with the agreed automatic grace-day protection.

The completed path is: a student with lesson-completion and quiz-pass reward activity opens the dashboard and sees current streak and longest streak. When new qualifying activity updates the streak, the lesson or quiz feedback can show the current streak. If a one-day miss is protected by the grace rule, the UI can show a small protected-streak state.

Reference the PRD's Implementation Decisions for UTC day boundaries, qualifying event types, distinct active dates, current/longest streaks, and one automatic grace day per rolling 7-day period.

## Acceptance criteria

- [ ] Current streak is calculated from distinct UTC dates with first-time `lesson_completed` or `quiz_passed` rewards.
- [ ] Longest streak is calculated from the same qualifying activity dates.
- [ ] Multiple qualifying rewards on the same UTC date count as one streak day.
- [ ] `course_completed` rewards do not count as separate streak activity.
- [ ] One automatic grace day per rolling 7-day period protects a streak when exactly one day is missed.
- [ ] A current streak is not invented when the student's last qualifying activity is stale.
- [ ] The dashboard shows current streak and longest streak for the current student.
- [ ] Lesson or quiz feedback can include current streak status when relevant.
- [ ] The UI can indicate when the current streak was protected by the automatic grace rule.
- [ ] Tests cover UTC date grouping, same-day events, current streak, longest streak, grace-day protection, exhausted grace behavior, and stale activity.

## Blocked by

- Blocked by `issues/001-lesson-completion-xp-feedback.md`
- Blocked by `issues/003-quiz-pass-xp-feedback.md`

## User stories addressed

- User story 13
- User story 14
- User story 15
- User story 16
- User story 17
- User story 18
- User story 25
- User story 26
- User story 39
