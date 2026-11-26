/**
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */
export const shorthands = undefined;

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
export const up = (pgm) => {
    pgm.createTable("application_rate_limit", {
        id : {
            type: "uuid",
            primaryKey: true,
            default: pgm.func("gen_random_uuid()")
        },
        application_id: {
            type: "uuid",
            unique: true,
            notNull: true,
            references: "applications(id)",
            onDelete: "CASCADE"
        },
        algorithm: {
            type: "varchar(50)",
            notNull: true
        },
        script_name: {
            type: "varchar(100)",
            notNull: true
        },
        config: {
            type: "jsonb",
            notNull: true,
            default: pgm.func("'{}'::jsonb")
        },

        created_at: {
            type: "timestamp",
            notNull: true,
            default: pgm.func("CURRENT_TIMESTAMP")
        },

        updated_at: {
            type: "timestamp",
            notNull: true,
            default: pgm.func("CURRENT_TIMESTAMP")
        }
    });

    pgm.addConstraint(
        "application_rate_limit",
        "valid_rate_limit_algorithm",
        {
            check: `
            algorithm IN (
                'token-bucket',
                'leaky-bucket',
                'sliding-window',
                'sliding-counter',
                'fixed-window'
        )
            `
        }
    )
};

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
export const down = (pgm) => {
    pgm.dropTable("application_rate_limit");
};
