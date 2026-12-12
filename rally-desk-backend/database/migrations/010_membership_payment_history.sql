-- Add month-by-month court membership payments. Safe to run after migration 009.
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

-- Preserve each existing membership's current status as its joining-month record.
INSERT IGNORE INTO court_membership_payments
  (id, membershipId, billingMonth, dueDate, amount, paymentStatus, paidAt, note, recordedBy)
SELECT UUID(), id, DATE_FORMAT(joinedAt, '%Y-%m'), joinedAt, monthlyFee, paymentStatus,
  CASE WHEN paymentStatus = 'Paid' THEN DATE(updatedAt) ELSE NULL END,
  'Imported from existing membership status', 'System'
FROM court_memberships;
