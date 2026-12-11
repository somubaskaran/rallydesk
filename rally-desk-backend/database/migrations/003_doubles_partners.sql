-- Run once on existing databases to add partner slots for doubles events.
ALTER TABLE tournament_registrations
  ADD COLUMN partnerPlayerId char(36) NULL AFTER playerId,
  ADD CONSTRAINT fk_registration_partner FOREIGN KEY (partnerPlayerId) REFERENCES players(id) ON DELETE RESTRICT;

ALTER TABLE tournament_matches
  ADD COLUMN player1PartnerId char(36) NULL AFTER player1Id,
  ADD COLUMN player2PartnerId char(36) NULL AFTER player2Id,
  ADD CONSTRAINT fk_match_player1_partner FOREIGN KEY (player1PartnerId) REFERENCES players(id) ON DELETE SET NULL,
  ADD CONSTRAINT fk_match_player2_partner FOREIGN KEY (player2PartnerId) REFERENCES players(id) ON DELETE SET NULL;
