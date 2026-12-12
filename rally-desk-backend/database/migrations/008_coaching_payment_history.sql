-- Run once on databases that already have coaching_enrollments.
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

-- Preserve the current status for enrollments created before history tracking.
INSERT INTO coaching_payment_history
  (id, enrollmentId, amount, paymentStatus, note, recordedBy, recordedAt)
SELECT UUID(), e.id,
  CASE WHEN e.paymentStatus = 'Paid' THEN e.monthlyFee ELSE 0 END,
  e.paymentStatus, 'Status at payment history setup', 'System', e.createdAt
FROM coaching_enrollments e
WHERE NOT EXISTS (SELECT 1 FROM coaching_payment_history h WHERE h.enrollmentId = e.id);
