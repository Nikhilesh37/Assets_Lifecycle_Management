-- Run in the application database before starting the updated backend.
SET @employee_migration = IF(
    EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = DATABASE() AND table_name = 'employees' AND column_name = 'removed_at'
    ),
    'DO 0',
    'ALTER TABLE employees
        ADD COLUMN removed_at TIMESTAMP(6) NULL,
        ADD COLUMN active_email VARCHAR(254) GENERATED ALWAYS AS (
            CASE WHEN removed_at IS NULL THEN email ELSE NULL END
        ) VIRTUAL,
        DROP INDEX uq_employees_email,
        ADD CONSTRAINT uq_employees_active_email UNIQUE (active_email)'
);
PREPARE employee_migration_statement FROM @employee_migration;
EXECUTE employee_migration_statement;
DEALLOCATE PREPARE employee_migration_statement;
