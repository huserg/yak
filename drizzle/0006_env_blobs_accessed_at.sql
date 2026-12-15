ALTER TABLE `env_blobs` ADD `accessed_at` text;--> statement-breakpoint
UPDATE `env_blobs` SET `accessed_at` = datetime('now');
