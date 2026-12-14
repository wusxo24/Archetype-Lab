CREATE TABLE `journal_records` (
  `owner` text NOT NULL,
  `kind` text NOT NULL,
  `id` text NOT NULL,
  `revision` integer NOT NULL,
  `payload` text NOT NULL,
  PRIMARY KEY (`owner`, `kind`, `id`)
);
