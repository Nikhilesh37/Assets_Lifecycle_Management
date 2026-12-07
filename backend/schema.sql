CREATE TABLE IF NOT EXISTS employees (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(254) NOT NULL,
    created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),

    removed_at TIMESTAMP(6) NULL,

    -- A removed employee keeps their audit references while releasing their email for reuse.
    active_email VARCHAR(254) GENERATED ALWAYS AS (
        CASE WHEN removed_at IS NULL THEN email ELSE NULL END
    ) VIRTUAL,
    CONSTRAINT uq_employees_active_email UNIQUE (active_email)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS assets (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    serial_number VARCHAR(128) NOT NULL,
    name VARCHAR(150) NOT NULL,
    category VARCHAR(100) NOT NULL DEFAULT 'Uncategorized',
    status VARCHAR(24) NOT NULL DEFAULT 'AVAILABLE',
    assigned_employee_id INT UNSIGNED NULL,
    created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),

    CONSTRAINT uq_assets_serial_number UNIQUE (serial_number),
    -- Compare exact bytes so the table collation does not accept lowercase or accents.
    CONSTRAINT chk_assets_status CHECK (
        CAST(status AS BINARY) IN ('AVAILABLE', 'ASSIGNED', 'IN_REPAIR', 'RETIRED')
    ),
    CONSTRAINT fk_assets_assigned_employee
        FOREIGN KEY (assigned_employee_id) REFERENCES employees (id)
        ON DELETE RESTRICT
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS asset_history (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    asset_id INT UNSIGNED NOT NULL,
    employee_id INT UNSIGNED NULL,
    event_type VARCHAR(50) NOT NULL,
    from_status VARCHAR(24) NULL,
    to_status VARCHAR(24) NULL,
    notes TEXT NULL,
    occurred_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),

    INDEX idx_asset_history_asset_time (asset_id, occurred_at),
    -- Keep referenced records available so historical events retain their context.
    CONSTRAINT fk_asset_history_asset
        FOREIGN KEY (asset_id) REFERENCES assets (id)
        ON DELETE RESTRICT,
    CONSTRAINT fk_asset_history_employee
        FOREIGN KEY (employee_id) REFERENCES employees (id)
        ON DELETE RESTRICT
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;
