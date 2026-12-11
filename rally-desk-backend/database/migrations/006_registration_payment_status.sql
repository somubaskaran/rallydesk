-- Run once on existing databases to track tournament entry payment status.
ALTER TABLE tournament_registrations
  ADD COLUMN paymentStatus varchar(20) NOT NULL DEFAULT 'Pending' AFTER status;
