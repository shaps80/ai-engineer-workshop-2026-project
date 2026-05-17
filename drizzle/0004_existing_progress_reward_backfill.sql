INSERT OR IGNORE INTO `reward_events` (
	`user_id`,
	`event_type`,
	`xp_amount`,
	`reference_id`,
	`awarded_at`
)
SELECT
	`lesson_progress`.`user_id`,
	'lesson_completed',
	10,
	`lesson_progress`.`lesson_id`,
	coalesce(min(`lesson_progress`.`completed_at`), '1970-01-01T00:00:00.000Z')
FROM `lesson_progress`
INNER JOIN `users` ON `users`.`id` = `lesson_progress`.`user_id`
WHERE `users`.`role` = 'student'
	AND `lesson_progress`.`status` = 'completed'
GROUP BY `lesson_progress`.`user_id`, `lesson_progress`.`lesson_id`;
--> statement-breakpoint
INSERT OR IGNORE INTO `reward_events` (
	`user_id`,
	`event_type`,
	`xp_amount`,
	`reference_id`,
	`awarded_at`
)
SELECT
	`quiz_attempts`.`user_id`,
	'quiz_passed',
	25,
	`quiz_attempts`.`quiz_id`,
	min(`quiz_attempts`.`attempted_at`)
FROM `quiz_attempts`
INNER JOIN `users` ON `users`.`id` = `quiz_attempts`.`user_id`
WHERE `users`.`role` = 'student'
	AND `quiz_attempts`.`passed` = 1
GROUP BY `quiz_attempts`.`user_id`, `quiz_attempts`.`quiz_id`;
--> statement-breakpoint
INSERT OR IGNORE INTO `reward_events` (
	`user_id`,
	`event_type`,
	`xp_amount`,
	`reference_id`,
	`awarded_at`
)
SELECT
	`enrollments`.`user_id`,
	'course_completed',
	50,
	`enrollments`.`course_id`,
	min(`enrollments`.`completed_at`)
FROM `enrollments`
INNER JOIN `users` ON `users`.`id` = `enrollments`.`user_id`
WHERE `users`.`role` = 'student'
	AND `enrollments`.`completed_at` IS NOT NULL
GROUP BY `enrollments`.`user_id`, `enrollments`.`course_id`;
