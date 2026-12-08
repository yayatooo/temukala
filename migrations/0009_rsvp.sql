CREATE TABLE `rsvp` (
	`id` text PRIMARY KEY NOT NULL,
	`invitation_id` text NOT NULL,
	`guest_id` text NOT NULL,
	`attending` integer NOT NULL,
	`attendees` integer NOT NULL,
	`responded_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`invitation_id`) REFERENCES `invitation`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`guest_id`) REFERENCES `guest`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "rsvp_attendees_match_answer" CHECK(("rsvp"."attending" = 1 AND "rsvp"."attendees" BETWEEN 1 AND 10) OR ("rsvp"."attending" = 0 AND "rsvp"."attendees" = 0))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `rsvp_guest_unique` ON `rsvp` (`guest_id`);--> statement-breakpoint
CREATE INDEX `rsvp_invitation_idx` ON `rsvp` (`invitation_id`);--> statement-breakpoint
ALTER TABLE `guest` ADD `max_attendees` integer DEFAULT 2 NOT NULL;