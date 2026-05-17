CREATE TABLE `reward_events` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` integer NOT NULL,
	`event_type` text NOT NULL,
	`xp_amount` integer NOT NULL,
	`reference_id` integer NOT NULL,
	`awarded_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `reward_events_identity_unique` ON `reward_events` (`user_id`,`event_type`,`reference_id`);--> statement-breakpoint
CREATE INDEX `reward_events_user_awarded_at_idx` ON `reward_events` (`user_id`,`awarded_at`);