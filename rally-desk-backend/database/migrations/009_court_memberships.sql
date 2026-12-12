-- Run once on existing databases to add recurring member batches and memberships.
CREATE TABLE IF NOT EXISTS membership_batches (
  id char(36) NOT NULL,
  name varchar(120) NOT NULL,
  court varchar(60) NOT NULL,
  daysOfWeek varchar(100) NOT NULL,
  startTime time NOT NULL,
  endTime time NOT NULL,
  capacity int NOT NULL DEFAULT 20,
  monthlyFee decimal(10,2) NOT NULL DEFAULT 0,
  status varchar(20) NOT NULL DEFAULT 'Active',
  createdAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updatedAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  KEY idx_membership_batches_court_time (court, startTime, endTime)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS court_memberships (
  id char(36) NOT NULL,
  playerId char(36) NOT NULL,
  batchId char(36) NOT NULL,
  joinedAt date NOT NULL,
  expiresAt date NULL,
  monthlyFee decimal(10,2) NOT NULL,
  paymentStatus varchar(20) NOT NULL DEFAULT 'Pending',
  status varchar(20) NOT NULL DEFAULT 'Active',
  notes varchar(500) NOT NULL DEFAULT '',
  createdAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updatedAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  UNIQUE KEY uq_court_membership_player (playerId),
  KEY idx_court_membership_batch_status (batchId, status),
  CONSTRAINT fk_court_membership_player FOREIGN KEY (playerId) REFERENCES players(id) ON DELETE RESTRICT,
  CONSTRAINT fk_court_membership_batch FOREIGN KEY (batchId) REFERENCES membership_batches(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
