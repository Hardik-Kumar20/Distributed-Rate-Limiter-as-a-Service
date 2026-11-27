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
    pgm.addColumns("policies", {
        max_applications : {
            type: "integer",

        },
        max_api_keys_per_application : {
            type: "integer",
            
        },
        max_capacity : {
            type: "integer",
            
        },
        max_requests_per_second : {
            type: "integer",
            
        },
        analytics_retention_days : {
            type: "integer",
            
        }
    })

    pgm.sql(`
            UPDATE policies
            SET 
                max_applications = CASE plan
                    WHEN 'free' THEN 3
                    WHEN 'premium' THEN 20
                    WHEN 'enterprise' THEN 100
                    WHEN 'enterprise-plus' THEN 500
            END,
             max_api_keys_per_application = CASE plan
                WHEN 'free' THEN 5
                WHEN 'premium' THEN 20
                WHEN 'enterprise' THEN 100
                WHEN 'enterprise-plus' THEN 500
            END,

            max_capacity = CASE plan
                WHEN 'free' THEN 100
                WHEN 'premium' THEN 1000
                WHEN 'enterprise' THEN 10000
                WHEN 'enterprise-plus' THEN 50000
            END,

            max_requests_per_second = CASE plan
                WHEN 'free' THEN 100
                WHEN 'premium' THEN 1000
                WHEN 'enterprise' THEN 10000
                WHEN 'enterprise-plus' THEN 50000
            END,

            analytics_retention_days = CASE plan
                WHEN 'free' THEN 7
                WHEN 'premium' THEN 30
                WHEN 'enterprise' THEN 90
                WHEN 'enterprise-plus' THEN 365
            END;
        `)

        pgm.alterColumn("policies", "max_applications", {
            notNull: true
        });
    
        pgm.alterColumn("policies", "max_api_keys_per_application", {
            notNull: true
        });
    
        pgm.alterColumn("policies", "max_capacity", {
            notNull: true
        });
    
        pgm.alterColumn("policies", "max_requests_per_second", {
            notNull: true
        });
    
        pgm.alterColumn("policies", "analytics_retention_days", {
            notNull: true
        });
};

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
export const down = (pgm) => {
    pgm.dropColumns("policies", [
        "max_applications",
        "max_api_keys_per_application",
        "max_capacity",
        "max_requests_per_second",
        "analytics_retention_days"
    ]);
};
