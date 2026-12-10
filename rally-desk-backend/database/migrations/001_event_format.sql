-- Run once on an existing Rally Desk database to add per-event draw format.
ALTER TABLE tournament_event
  ADD COLUMN format varchar(20) NOT NULL DEFAULT 'Knockout' AFTER ageGroup;
