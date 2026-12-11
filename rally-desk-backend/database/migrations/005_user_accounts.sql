-- Run once on an existing Rally Desk MySQL/MariaDB database to enable login.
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
