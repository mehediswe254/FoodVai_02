
-- Run this only when upgrading the original FoodVai MySQL database.
-- Back up the foodvai database before applying this migration.

USE foodvai;

ALTER TABLE users
    ADD COLUMN organization_name VARCHAR(160) NULL AFTER role,
    ADD COLUMN is_verified TINYINT(1) NOT NULL DEFAULT 0 AFTER organization_name;

ALTER TABLE donations
    ADD COLUMN latitude DECIMAL(10, 7) NULL AFTER pickup_address,
    ADD COLUMN longitude DECIMAL(10, 7) NULL AFTER latitude,
    MODIFY COLUMN status ENUM(
        'pending',
        'approved',
        'reserved',
        'pickup_assigned',
        'on_the_way',
        'delivered',
        'completed',
        'rejected',
        'expired'
    ) NOT NULL DEFAULT 'pending';

CREATE INDEX idx_donation_geo
    ON donations(latitude, longitude);

CREATE TABLE food_requests (
    id INT AUTO_INCREMENT PRIMARY KEY,
    donation_id INT NOT NULL,
    ngo_id INT NOT NULL,
    requested_quantity VARCHAR(100) NOT NULL,
    message TEXT NULL,
    status ENUM(
        'pending',
        'accepted',
        'rejected',
        'cancelled',
        'fulfilled'
    ) NOT NULL DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    UNIQUE KEY uq_donation_ngo (donation_id, ngo_id),

    FOREIGN KEY (donation_id)
        REFERENCES donations(id)
        ON DELETE CASCADE,

    FOREIGN KEY (ngo_id)
        REFERENCES users(id)
        ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE pickup_tasks (
    id INT AUTO_INCREMENT PRIMARY KEY,
    donation_id INT NOT NULL UNIQUE,
    request_id INT NULL,
    volunteer_id INT NULL,
    pickup_note TEXT NULL,
    status ENUM(
        'open',
        'assigned',
        'picked_up',
        'on_the_way',
        'delivered',
        'cancelled'
    ) NOT NULL DEFAULT 'open',
    pickup_at DATETIME NULL,
    delivered_at DATETIME NULL,
    proof_url VARCHAR(500) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    FOREIGN KEY (donation_id)
        REFERENCES donations(id)
        ON DELETE CASCADE,

    FOREIGN KEY (request_id)
        REFERENCES food_requests(id)
        ON DELETE SET NULL,

    FOREIGN KEY (volunteer_id)
        REFERENCES users(id)
        ON DELETE SET NULL,

    INDEX idx_task_volunteer (volunteer_id, status)
) ENGINE=InnoDB;

CREATE TABLE notifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    title VARCHAR(160) NOT NULL,
    message VARCHAR(500) NOT NULL,
    link VARCHAR(255) NULL,
    is_read TINYINT(1) NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    INDEX idx_notice_user (user_id, is_read, created_at)
) ENGINE=InnoDB;

CREATE TABLE reward_events (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    points INT NOT NULL,
    reason VARCHAR(180) NOT NULL,
    reference_type VARCHAR(40) NULL,
    reference_id INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    INDEX idx_rewards_user (user_id, created_at)
) ENGINE=InnoDB;

CREATE TABLE ai_feedback (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NULL,
    question VARCHAR(1000) NOT NULL,
    answer TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE SET NULL
) ENGINE=InnoDB;


-- Permanent monthly/yearly winner and certificate archive.
CREATE TABLE IF NOT EXISTS awards (
    id INT AUTO_INCREMENT PRIMARY KEY,
    award_type ENUM('monthly', 'yearly') NOT NULL,
    category ENUM('donor', 'ngo', 'volunteer') NOT NULL,
    period_year SMALLINT UNSIGNED NOT NULL,
    period_month TINYINT UNSIGNED NOT NULL DEFAULT 0,
    winner_id INT NOT NULL,
    winner_name VARCHAR(120) NOT NULL,
    winner_role VARCHAR(30) NOT NULL,
    winner_photo LONGTEXT NOT NULL,
    certificate_code VARCHAR(40) NOT NULL UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    UNIQUE KEY uq_award_period (
        award_type,
        category,
        period_year,
        period_month
    ),

    INDEX idx_award_archive (
        award_type,
        period_year,
        period_month
    ),

    FOREIGN KEY (winner_id)
        REFERENCES users(id)
        ON DELETE RESTRICT
) ENGINE=InnoDB;
