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
    // 1. Add plan to users.
    // Existing users initially receive the free plan.
    pgm.addColumn("users", {
        plan: {
            type: "varchar(50)",
            notNull: true,
            default: "free"
        }
    });

    // 2. Ensure each user has a consistent plan
    // across their existing applications.
    pgm.sql(`
        DO $$
        BEGIN
            IF EXISTS (
                SELECT owner_id
                FROM applications
                GROUP BY owner_id
                HAVING COUNT(DISTINCT plan) > 1
            ) THEN
                RAISE EXCEPTION
                'Migration stopped: some users have applications with different plans. Reconcile those plans first.';
            END IF;
        END $$;
    `);

    // 3. Transfer the existing application plan to its owner.
    // Users without applications remain on the free plan.
    pgm.sql(`
        UPDATE users AS u
        SET plan = a.plan
        FROM (
            SELECT owner_id, MIN(plan) AS plan
            FROM applications
            GROUP BY owner_id
        ) AS a
        WHERE u.id = a.owner_id;
    `);

    // 4. Restrict valid subscription names.
    pgm.addConstraint("users", "users_plan_check", {
        check: "plan IN ('free', 'premium', 'enterprise', 'enterprise-plus')"
    });

    // 5. Remove the old application-level plan.
    pgm.dropColumn("applications", "plan");
};

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
export const down = (pgm) => {
    // Restore the old application plan column.
    pgm.addColumn("applications", {
        plan: {
            type: "varchar(50)",
            notNull: true,
            default: "free"
        }
    });

    // Copy each owner's plan back to their applications.
    pgm.sql(`
        UPDATE applications AS a
        SET plan = u.plan
        FROM users AS u
        WHERE a.owner_id = u.id;
    `);

    pgm.dropColumn("users", "plan");
};
