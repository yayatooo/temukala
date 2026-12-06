CREATE TABLE `invitation` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`slug` text NOT NULL,
	`theme_id` text NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`draft_content` text NOT NULL,
	`published_content` text,
	`published_theme_id` text,
	`published_at` integer,
	`link_expiry_days` integer DEFAULT 7 NOT NULL,
	`suspended_at` integer,
	`activated_at` integer,
	`access_expires_at` integer,
	`activation_source` text,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`owner_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "invitation_link_expiry_days_range" CHECK("invitation"."link_expiry_days" BETWEEN 2 AND 7)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `invitation_slug_unique` ON `invitation` (`slug`);--> statement-breakpoint
CREATE INDEX `invitation_owner_idx` ON `invitation` (`owner_id`);