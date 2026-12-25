ALTER TABLE inventory_items
  ADD COLUMN createdAt datetime(6) NULL AFTER unitPrice;

UPDATE inventory_items
SET createdAt = updatedAt
WHERE createdAt IS NULL;

ALTER TABLE inventory_items
  MODIFY COLUMN createdAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6);
