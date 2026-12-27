-- Rally Desk schema for MySQL 8+ and current MariaDB releases.
-- Create/select the rallydesk database in phpMyAdmin, then import this file.

CREATE TABLE IF NOT EXISTS app_users (
  id char(36) NOT NULL,
  email varchar(254) NOT NULL,
  passwordHash varchar(255) NOT NULL,
  displayName varchar(120) NOT NULL,
  active boolean NOT NULL DEFAULT true,
  createdAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updatedAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  UNIQUE KEY uq_app_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS roles (
  id char(36) NOT NULL,
  code varchar(40) NOT NULL,
  name varchar(80) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_roles_code (code),
  UNIQUE KEY uq_roles_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS user_roles (
  userId char(36) NOT NULL,
  roleId char(36) NOT NULL,
  PRIMARY KEY (userId, roleId),
  CONSTRAINT fk_user_roles_user FOREIGN KEY (userId) REFERENCES app_users(id) ON DELETE CASCADE,
  CONSTRAINT fk_user_roles_role FOREIGN KEY (roleId) REFERENCES roles(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO roles (id, code, name) VALUES
  (UUID(), 'admin', 'Admin'),
  (UUID(), 'organizer', 'Organizer'),
  (UUID(), 'manager', 'Manager'),
  (UUID(), 'receptionist', 'Receptionist'),
  (UUID(), 'coach', 'Coach'),
  (UUID(), 'umpire', 'Umpire'),
  (UUID(), 'referee', 'Referee'),
  (UUID(), 'player', 'Player')
ON DUPLICATE KEY UPDATE name = VALUES(name);

CREATE TABLE IF NOT EXISTS tournament (
  id char(36) NOT NULL,
  name varchar(255) NOT NULL,
  venue varchar(255) NOT NULL,
  startDate date NOT NULL,
  endDate date NOT NULL,
  registrationDeadline date NOT NULL,
  status varchar(20) NOT NULL DEFAULT 'draft',
  createdAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  KEY idx_tournament_start_date (startDate)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS tournament_event (
  id char(36) NOT NULL,
  name varchar(255) NOT NULL,
  ageGroup varchar(255) NOT NULL,
  format varchar(20) NOT NULL DEFAULT 'Knockout',
  entryFee int NOT NULL,
  maxEntries int NOT NULL,
  tournamentId char(36) NOT NULL,
  PRIMARY KEY (id),
  KEY idx_tournament_event_tournament (tournamentId),
  CONSTRAINT fk_tournament_event_tournament FOREIGN KEY (tournamentId) REFERENCES tournament(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS players (
  id char(36) NOT NULL,
  name varchar(120) NOT NULL,
  club varchar(120) NOT NULL DEFAULT '',
  email varchar(254) NOT NULL DEFAULT '',
  phone varchar(30) NOT NULL DEFAULT '',
  category varchar(60) NOT NULL DEFAULT 'Men''s singles',
  ageGroup varchar(30) NOT NULL DEFAULT 'Open',
  skillLevel varchar(30) NOT NULL DEFAULT 'Intermediate',
  playingHand varchar(10) NOT NULL DEFAULT 'Right',
  membership varchar(20) NOT NULL DEFAULT 'Active',
  coach varchar(120) NOT NULL DEFAULT '',
  membershipExpiresAt date NULL,
  profilePhoto longtext NULL,
  createdAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updatedAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  KEY idx_players_name (name),
  KEY idx_players_membership (membership)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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

CREATE TABLE IF NOT EXISTS court_membership_payments (
  id char(36) NOT NULL,
  membershipId char(36) NOT NULL,
  billingMonth char(7) NOT NULL,
  dueDate date NOT NULL,
  amount decimal(10,2) NOT NULL,
  paymentStatus varchar(20) NOT NULL DEFAULT 'Pending',
  paidAt date NULL,
  note varchar(500) NOT NULL DEFAULT '',
  recordedBy varchar(120) NOT NULL DEFAULT 'System',
  recordedAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updatedAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  UNIQUE KEY uq_membership_payment_month (membershipId, billingMonth),
  KEY idx_membership_payment_due (membershipId, dueDate),
  CONSTRAINT fk_membership_payment_membership FOREIGN KEY (membershipId) REFERENCES court_memberships(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS tournament_registrations (
  id char(36) NOT NULL,
  tournamentId char(36) NOT NULL,
  eventId char(36) NOT NULL,
  playerId char(36) NOT NULL,
  partnerPlayerId char(36) NULL,
  seed int NULL,
  status varchar(20) NOT NULL DEFAULT 'Registered',
  paymentStatus varchar(20) NOT NULL DEFAULT 'Pending',
  registeredAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  UNIQUE KEY uq_registration_event_player (eventId, playerId),
  KEY idx_registration_tournament_event (tournamentId, eventId),
  CONSTRAINT fk_registration_tournament FOREIGN KEY (tournamentId) REFERENCES tournament(id) ON DELETE CASCADE,
  CONSTRAINT fk_registration_event FOREIGN KEY (eventId) REFERENCES tournament_event(id) ON DELETE CASCADE,
  CONSTRAINT fk_registration_player FOREIGN KEY (playerId) REFERENCES players(id) ON DELETE RESTRICT,
  CONSTRAINT fk_registration_partner FOREIGN KEY (partnerPlayerId) REFERENCES players(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS tournament_draws (
  id char(36) NOT NULL,
  tournamentId char(36) NOT NULL,
  eventId char(36) NOT NULL,
  format varchar(20) NOT NULL DEFAULT 'Knockout',
  status varchar(20) NOT NULL DEFAULT 'Active',
  generatedAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  UNIQUE KEY uq_tournament_draw_event (eventId),
  CONSTRAINT fk_draw_tournament FOREIGN KEY (tournamentId) REFERENCES tournament(id) ON DELETE CASCADE,
  CONSTRAINT fk_draw_event FOREIGN KEY (eventId) REFERENCES tournament_event(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS tournament_matches (
  id char(36) NOT NULL,
  drawId char(36) NOT NULL,
  roundNumber int NOT NULL,
  matchNumber int NOT NULL,
  player1Id char(36) NULL,
  player1PartnerId char(36) NULL,
  player2Id char(36) NULL,
  player2PartnerId char(36) NULL,
  winnerId char(36) NULL,
  score text NULL,
  status varchar(20) NOT NULL DEFAULT 'Waiting',
  bestOf int NOT NULL DEFAULT 3,
  pointsToWin int NOT NULL DEFAULT 21,
  assignedOfficialName varchar(120) NULL,
  setupConfirmed boolean NOT NULL DEFAULT false,
  startedAt datetime NULL,
  court varchar(60) NULL,
  scheduledAt datetime NULL,
  PRIMARY KEY (id),
  UNIQUE KEY idx_draw_match_round (drawId, roundNumber, matchNumber),
  CONSTRAINT fk_match_draw FOREIGN KEY (drawId) REFERENCES tournament_draws(id) ON DELETE CASCADE,
  CONSTRAINT fk_match_player1 FOREIGN KEY (player1Id) REFERENCES players(id) ON DELETE SET NULL,
  CONSTRAINT fk_match_player1_partner FOREIGN KEY (player1PartnerId) REFERENCES players(id) ON DELETE SET NULL,
  CONSTRAINT fk_match_player2 FOREIGN KEY (player2Id) REFERENCES players(id) ON DELETE SET NULL,
  CONSTRAINT fk_match_player2_partner FOREIGN KEY (player2PartnerId) REFERENCES players(id) ON DELETE SET NULL,
  CONSTRAINT fk_match_winner FOREIGN KEY (winnerId) REFERENCES players(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS tournament_match_points (
  id char(36) NOT NULL,
  matchId char(36) NOT NULL,
  gameNumber int NOT NULL,
  rallyNumber int NOT NULL,
  pointWinnerId char(36) NOT NULL,
  player1Score int NOT NULL,
  player2Score int NOT NULL,
  gameWinnerId char(36) NULL,
  recordedAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  UNIQUE KEY idx_match_point_order (matchId, gameNumber, rallyNumber),
  CONSTRAINT fk_point_match FOREIGN KEY (matchId) REFERENCES tournament_matches(id) ON DELETE CASCADE,
  CONSTRAINT fk_point_winner FOREIGN KEY (pointWinnerId) REFERENCES players(id) ON DELETE RESTRICT,
  CONSTRAINT fk_point_game_winner FOREIGN KEY (gameWinnerId) REFERENCES players(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS court_bookings (
  id char(36) NOT NULL,
  court varchar(60) NOT NULL,
  bookingDate date NOT NULL,
  startTime time NOT NULL,
  endTime time NOT NULL,
  customer varchar(120) NOT NULL,
  status varchar(20) NOT NULL DEFAULT 'Booked',
  price decimal(10,2) NOT NULL DEFAULT 0,
  paymentMethod varchar(20) NOT NULL DEFAULT 'Unpaid',
  createdAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updatedAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  KEY idx_court_bookings_date_court (bookingDate, court),
  KEY idx_court_booking_slot (court, bookingDate, startTime, endTime)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS coaching_batches (
  id char(36) NOT NULL,
  name varchar(120) NOT NULL,
  coach varchar(120) NOT NULL,
  schedule varchar(160) NOT NULL,
  enrolled int NOT NULL DEFAULT 0,
  capacity int NOT NULL DEFAULT 20,
  status varchar(20) NOT NULL DEFAULT 'Active',
  createdAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updatedAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  KEY idx_coaching_batches_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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

CREATE TABLE IF NOT EXISTS coaching_payment_history (
  id char(36) NOT NULL,
  enrollmentId char(36) NOT NULL,
  amount decimal(10,2) NOT NULL DEFAULT 0,
  paymentStatus varchar(20) NOT NULL,
  note varchar(255) NOT NULL DEFAULT '',
  recordedBy varchar(254) NOT NULL DEFAULT 'System',
  recordedAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  KEY idx_coaching_payment_enrollment_date (enrollmentId, recordedAt),
  CONSTRAINT fk_coaching_payment_enrollment FOREIGN KEY (enrollmentId) REFERENCES coaching_enrollments(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS coaching_payment_history (
  id char(36) NOT NULL,
  enrollmentId char(36) NOT NULL,
  amount decimal(10,2) NOT NULL DEFAULT 0,
  paymentStatus varchar(20) NOT NULL,
  note varchar(255) NOT NULL DEFAULT '',
  recordedBy varchar(254) NOT NULL DEFAULT 'System',
  recordedAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  KEY idx_coaching_payment_enrollment_date (enrollmentId, recordedAt),
  CONSTRAINT fk_coaching_payment_enrollment FOREIGN KEY (enrollmentId) REFERENCES coaching_enrollments(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS inventory_items (
  id char(36) NOT NULL,
  name varchar(120) NOT NULL,
  kind varchar(20) NOT NULL DEFAULT 'Stock',
  quantity int NOT NULL DEFAULT 0,
  reorderAt int NOT NULL DEFAULT 5,
  unitPrice decimal(10,2) NOT NULL DEFAULT 0,
  createdAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updatedAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  UNIQUE KEY uq_inventory_items_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS finance_entries (
  id char(36) NOT NULL,
  description varchar(160) NOT NULL,
  amount decimal(12,2) NOT NULL,
  kind varchar(20) NOT NULL,
  method varchar(20) NOT NULL,
  entryDate date NOT NULL,
  status varchar(30) NOT NULL DEFAULT 'Recorded',
  createdAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  KEY idx_finance_entries_date (entryDate)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
