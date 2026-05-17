Status: ready-for-agent
Labels: ready-for-agent
Type: AFK

## Parent PRD

`issues/student-gamification-prd.md`

## What to build

Make course completion happen automatically from the lesson completion path and award one course-completion XP reward.

The completed path is: a student completes the final incomplete lesson in a course, the enrollment is marked complete, the app records one `course_completed` reward worth `50 XP`, and the lesson completion feedback includes `+50 XP · Course complete` alongside the lesson completion result.

Reference the PRD's Implementation Decisions for lesson-based course completion, course-completion XP, and the decision that quizzes are not required for course completion in MVP.

## Acceptance criteria

- [ ] Completing the final incomplete lesson in a course marks the enrollment complete.
- [ ] Completing all lessons in a course creates exactly one `course_completed` reward worth `50 XP` for the current student and course.
- [ ] Repeating completion of the final lesson does not duplicate the course-completion reward.
- [ ] Course-completion XP is awarded based on lessons only; quizzes are not required.
- [ ] The lesson completion flow shows `+50 XP · Course complete` when course XP is newly earned.
- [ ] Existing dashboard completed-course behavior continues to work from the enrollment completion timestamp.
- [ ] Tests cover automatic enrollment completion, course XP creation, idempotency, and no quiz requirement.

## Blocked by

- Blocked by `issues/001-lesson-completion-xp-feedback.md`

## User stories addressed

- User story 4
- User story 21
- User story 35
- User story 40
- User story 43
