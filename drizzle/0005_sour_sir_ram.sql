CREATE TABLE `env_blobs` (
	`user_hash` text PRIMARY KEY NOT NULL,
	`version` integer DEFAULT 0 NOT NULL,
	`blob` text NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL
);
