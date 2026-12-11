-- Run once on existing databases to add player email addresses.
ALTER TABLE players
  ADD COLUMN email varchar(254) NOT NULL DEFAULT '' AFTER club;
