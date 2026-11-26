// We'll use this repository exclusively for the application_rate_limit table.

const pool = require("../db/postgres");
class ApplicationRateLimitRepo{
    
    async createOrUpdate(rateLimit){
        const query = `
            INSERT INTO application_rate_limit (application_id, algorithm, script_name, config)
            VALUES ($1, $2, $3, $4, )
            ON CONFLICT (application_id) 
            DO UPDATE SET
                algorithm = EXCLUDED.algorithm,
                script_name = EXCLUDED.script_name,
                config = EXCLUDED.config,
                updated_at = CURRENT_TIMESTAMP
            RETURNING *;

        `;

        const values = [
            rateLimit.applicationId,
            rateLimit.algorithm,
            rateLimit.scriptName,
            JSON.stringify(rateLimit.config)
        ];

        const result = await pool.query(query, values);
        return result.rows[0];
    }

    async findByApplicationId(applicationId){
        const query =`
            SELECT * FROM application_rate_limit
            WHERE application_id = $1;
        `;

        const app_id = [applicationId];

        const result = await pool.query(query, app_id);
        return result.rows[0];
    }
}


module.exports = new ApplicationRateLimitRepo();