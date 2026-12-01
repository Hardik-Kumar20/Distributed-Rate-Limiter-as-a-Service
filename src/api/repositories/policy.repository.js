const pool = require("../db/postgres");
class PolicyRepo{
    async create(policy){
        const query = `
            INSERT INTO policies
            (plan, algorithm, capacity, refill_rate, window_size, request_limit, leak_rate, max_applications,
            max_api_keys_per_application,
            max_capacity,
            max_requests_per_second,
            analytics_retention_days)
            VALUES($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
            RETURNING *;
        `;
        // we have written $1,$2.. cause it helps to prevent the SQL Injection attacks


        const values  = [
            policy.plan,
            policy.algorithm,
            policy.capacity,
            policy.refill_rate,
            policy.window_size,
            policy.request_limit,
            policy.leak_rate,
            policy.max_applications,
            policy.max_api_keys_per_application,
            policy.max_capacity,
            policy.max_requests_per_second,
            policy.analytics_retention_days
        ];

        const result = await pool.query(query, values);

        return result.rows[0];
    }


    async findByPlan(plan){
        const result = await pool.query(
            "SELECT * FROM policies WHERE plan = $1",
            [plan]
        );
        return result.rows[0];
    }

    async findAll(){
        const result = await pool.query(
            "SELECT * FROM policies"
        );
        return result.rows;
    }
}

module.exports = new PolicyRepo();