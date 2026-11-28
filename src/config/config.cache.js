// The cache will:
// - Check Redis first.
// - On a cache miss, fetch the configuration from PostgreSQL.
// - Store the result in Redis for 5 minutes.
// - Return the configuration to the engine.
// - Support invalidation when the user updates the configuration.


const redisStore = require("../store/redis.store");
const applicationRateLimitRepo = require("../api/repositories/application-rate-limit.repository");
const { ca } = require("zod/locales");


const CONFIG_CACHE_TTL = 300; // 5 minutes in seconds

class configCache{
    getKey(applicationId){
        return `application-rate-limit-config:${applicationId}`;
    }

    async getApplicationConfig(applicationId){
        const key = this.getKey(applicationId);


        //1. checking redis first

        const cachedConfig = await redisStore.get(key);

        if(cachedConfig){
            try {
                return JSON.parse(cachedConfig);
            } catch (error) {
                // Remove corrupted cache entry
                await redisStore.del(key);
            }
        }

        //2. cache miss, check the postgresql
        const config = await applicationRateLimitRepo.findByApplicationId(applicationId);

        if(!config){
            return null;
        }

        //3. Store the result in Redis for 5 minutes
        await redisStore.set(
            key,
            JSON.stringify(config),
            CONFIG_CACHE_TTL
        )

        return config;

    }





    async invalidateApplicationConfig(applicationId) {
        const key = this.getKey(applicationId);
        await redisStore.del(key);
    }
}


module.exports = new configCache();