CREATE TABLE `desk_entries` (
	`owner` text NOT NULL,
	`key` text NOT NULL,
	`stamp` integer NOT NULL,
	`data` text NOT NULL,
	PRIMARY KEY(`owner`, `key`)
);
