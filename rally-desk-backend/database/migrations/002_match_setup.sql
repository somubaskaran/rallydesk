-- Run once on existing databases to support per-match setup and official start.
ALTER TABLE tournament_matches
  ADD COLUMN bestOf int NOT NULL DEFAULT 3 AFTER status,
  ADD COLUMN pointsToWin int NOT NULL DEFAULT 21 AFTER bestOf,
  ADD COLUMN assignedOfficialName varchar(120) NULL AFTER pointsToWin,
  ADD COLUMN setupConfirmed boolean NOT NULL DEFAULT false AFTER assignedOfficialName,
  ADD COLUMN startedAt datetime NULL AFTER setupConfirmed;
