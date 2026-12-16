CREATE TABLE `rooms` (
	`code` text PRIMARY KEY NOT NULL,
	`revision` text NOT NULL,
	`version` integer NOT NULL,
	`canvas_version` integer NOT NULL,
	`expires_at` integer NOT NULL,
	`snapshot` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `rooms_expiry` ON `rooms` (`expires_at`);