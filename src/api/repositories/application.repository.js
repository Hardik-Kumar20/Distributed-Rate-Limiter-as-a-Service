const pool = require("../db/postgres");
class ApplicationRepo{
    async create(application){
        const query = 
            `INSERT INTO applications 
             (name, owner_id, plan) 
             VALUES($1, $2, $3)
                RETURNING *;
            `

            const values = [
                application.name,
                application.owner_id,
                application.plan
            ]

            const result = await pool.query(query, values);
            return result.rows[0];
    }

    async findAll(owner_id){
        const query = 
        `SELECT *
        FROM applications
        WHERE owner_id = $1
        ORDER BY created_at DESC;
        `
        
        const result = await pool.query(query, [owner_id]);
        return result.rows;
    }
    
    async findById(id){
        const query = 
        `SELECT * FROM applications
         WHERE id = $1;
        `
        const result = await pool.query(query, [id]);
        return result.rows[0];
    }



    async findByIdAndOwner(id, owner_id){
        const query = 
        `
        SELECT * FROM applications
        WHERE id = $1 AND owner_id = $2;
        `;

        const result = await pool.query(query, [id,owner_id]);
        return result.rows[0];
    }


    async deleteApp(id, owner_id){
        const query =
        `DELETE FROM applications
         WHERE id = $1
         AND owner_id = $2
         RETURNING *;
        `
        const result = await pool.query(query, [id, owner_id]);
        return result.rows[0];
    }


    async countByOwner(owner_id){
        const query = `
            SELECT COUNT(*)::INTEGER AS count
            FROM applications
            WHERE owner_id = $1;
        `

        const result = await pool.query(query, [owner_id]);
        return result.rows[0].count;
    }
}

module.exports = new ApplicationRepo();