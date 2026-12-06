DROP INDEX `invitation_owner_idx`;--> statement-breakpoint
CREATE UNIQUE INDEX `invitation_owner_unique` ON `invitation` (`owner_id`);