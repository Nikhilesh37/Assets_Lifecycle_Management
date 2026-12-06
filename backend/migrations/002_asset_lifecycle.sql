-- Select the application database before running this migration.
-- Skip columns already present in a fresh schema or from a previous run.
SET @migration_sql = IF(
    EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = DATABASE() AND table_name = 'assets' AND column_name = 'category'
    ),
    'DO 0',
    'ALTER TABLE assets ADD COLUMN category VARCHAR(100) NOT NULL DEFAULT ''Uncategorized'' AFTER name'
);
PREPARE migration_step FROM @migration_sql;
EXECUTE migration_step;
DEALLOCATE PREPARE migration_step;

SET @migration_sql = IF(
    EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = DATABASE() AND table_name = 'asset_history' AND column_name = 'from_status'
    ),
    'DO 0',
    'ALTER TABLE asset_history
        ADD COLUMN from_status VARCHAR(24) NULL AFTER event_type,
        ADD COLUMN to_status VARCHAR(24) NULL AFTER from_status'
);
PREPARE migration_step FROM @migration_sql;
EXECUTE migration_step;
DEALLOCATE PREPARE migration_step;
