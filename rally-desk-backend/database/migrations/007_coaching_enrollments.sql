-- Run once on existing databases to link player profiles to coaching batches.
CREATE TABLE IF NOT EXISTS coaching_enrollments (
  id char(36) NOT NULL,
  batchId char(36) NOT NULL,
  playerId char(36) NOT NULL,
  enrolledAt date NOT NULL,
  monthlyFee decimal(10,2) NOT NULL DEFAULT 0,
  paymentStatus varchar(20) NOT NULL DEFAULT 'Pending',
  notes varchar(500) NOT NULL DEFAULT '',
  status varchar(20) NOT NULL DEFAULT 'Active',
  createdAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  KEY idx_coaching_enrollment_batch_player (batchId, playerId),
  CONSTRAINT fk_coaching_enrollment_batch FOREIGN KEY (batchId) REFERENCES coaching_batches(id) ON DELETE CASCADE,
  CONSTRAINT fk_coaching_enrollment_player FOREIGN KEY (playerId) REFERENCES players(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
