
-- Nearby donation notification migration for an existing FoodVai v2 database.
-- Run once after the original upgrade-v2.sql migration.

USE foodvai;

ALTER TABLE users
    ADD COLUMN service_area VARCHAR(255) NULL AFTER is_verified,
    ADD COLUMN latitude DECIMAL(10, 7) NULL AFTER service_area,
    ADD COLUMN longitude DECIMAL(10, 7) NULL AFTER latitude,
    ADD COLUMN notification_radius_km DECIMAL(5, 2) NOT NULL DEFAULT 10 AFTER longitude,
    ADD COLUMN notifications_enabled TINYINT(1) NOT NULL DEFAULT 1 AFTER notification_radius_km;

CREATE TABLE IF NOT EXISTS notification_dispatches (
    id INT AUTO_INCREMENT PRIMARY KEY,
    donation_id INT NOT NULL,
    user_id INT NOT NULL,
    email_status ENUM(
        'pending',
        'sent',
        'failed',
        'not_configured'
    ) NOT NULL DEFAULT 'pending',
    email_sent_at DATETIME NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    UNIQUE KEY uq_donation_recipient (donation_id, user_id),

    FOREIGN KEY (donation_id)
        REFERENCES donations(id)
        ON DELETE CASCADE,

    FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE
) ENGINE=InnoDB;
