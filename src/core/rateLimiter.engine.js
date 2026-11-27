
const redisStore = require("../store/redis.store");
const applicationRateLimitRepo = require(
    "../api/repositories/application-rate-limit.repository"
);
const algorithms = require("../algorithms");

class RateLimiterEngine {
    buildArguments(algorithm, config, now) {
        switch (algorithm) {
            case "token-bucket":
                // ARGV: now, refill rate (tokens/ms), capacity
                return [
                    now,
                    config.refillRate,
                    config.capacity
                ];

            case "leaky-bucket":
                // ARGV: capacity, leak rate (requests/sec), now
                return [
                    config.capacity,
                    config.leakRate,
                    now
                ];

            case "fixed-window":
                // ARGV: limit, window size (ms), now
                return [
                    config.capacity,
                    config.windowSize,
                    now
                ];

            case "sliding-window":
            case "sliding-counter":
                // ARGV: now, window size (ms), limit
                return [
                    now,
                    config.windowSize,
                    config.capacity
                ];

            default:
                throw new Error(`Unknown algorithm: ${algorithm}`);
        }
    }

    validateConfig(algorithm, config) {
        if (!config || typeof config !== "object") {
            throw new Error("Invalid rate-limit configuration");
        }

        const positive = (value) =>
            typeof value === "number" &&
            Number.isFinite(value) &&
            value > 0;

        if (!Number.isInteger(config.capacity) || !positive(config.capacity)) {
            throw new Error("Invalid capacity");
        }

        switch (algorithm) {
            case "token-bucket":
                if (!positive(config.refillRate)) {
                    throw new Error("Invalid token bucket refillRate");
                }
                break;

            case "leaky-bucket":
                if (!positive(config.leakRate)) {
                    throw new Error("Invalid leaky bucket leakRate");
                }
                break;

            case "fixed-window":
            case "sliding-window":
            case "sliding-counter":
                if (!Number.isInteger(config.windowSize) ||
                    !positive(config.windowSize)) {
                    throw new Error("Invalid windowSize");
                }
                break;

            default:
                throw new Error(`Unknown algorithm: ${algorithm}`);
        }
    }

    async checkLimit({ applicationId, key }) {
        if (!applicationId) {
            throw new Error("applicationId is required");
        }

        if (!key) {
            throw new Error("Rate-limit key is required");
        }

        // 1. Fetch application-specific configuration
        const rateLimitConfig =
            await applicationRateLimitRepo.findByApplicationId(applicationId);

        if (!rateLimitConfig) {
            throw new Error(
                `No rate-limit configuration found for application: ${applicationId}`
            );
        }

        const { algorithm, config } = rateLimitConfig;

        // 2. Verify algorithm exists in registry
        if (!algorithms[algorithm]) {
            throw new Error(`Unsupported algorithm: ${algorithm}`);
        }

        // 3. Validate stored configuration defensively
        this.validateConfig(algorithm, config);

        // 4. Build arguments expected by the Lua script
        const now = Date.now();
        const args = this.buildArguments(algorithm, config, now);

        // 5. Namespace Redis state by application and identity
        const redisKey = `rl:${applicationId}:${key}`;

        // 6. Execute the selected Lua script
        return redisStore.executeScript(
            algorithm,
            [redisKey],
            args
        );
    }
}

module.exports = new RateLimiterEngine();
