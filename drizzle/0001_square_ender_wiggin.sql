CREATE TABLE `running_timer` (
	`id` integer PRIMARY KEY NOT NULL,
	`project_id` integer NOT NULL,
	`label` text,
	`started_at` integer NOT NULL,
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE no action
);
