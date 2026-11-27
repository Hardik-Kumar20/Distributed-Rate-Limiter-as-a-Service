
--[[
KEYS[1] = rate limit key

ARGV[1] = current timestamp (ms)
ARGV[2] = window size (ms)
ARGV[3] = limit
]]

local key = KEYS[1]
local now = tonumber(ARGV[1])
local window = tonumber(ARGV[2])
local limit = tonumber(ARGV[3])

-- Remove expired requests
redis.call("ZREMRANGEBYSCORE", key, 0, now - window)

-- Current request count
local count = redis.call("ZCARD", key)

if count < limit then

    local sequence_key = key .. ":sequence"
    local sequence = redis.call("INCR", sequence_key)

    redis.call("PEXPIRE", sequence_key, window)

    local request_id = now .. "-" .. sequence

    redis.call("ZADD", key, now, request_id)

    redis.call("PEXPIRE", key, window)

    local oldest = redis.call("ZRANGE", key, 0, 0, "WITHSCORES")

    local reset_time = now + window

    if oldest[2] ~= nil then
        reset_time = tonumber(oldest[2]) + window
    end

    return {
        1,
        limit - count - 1,
        reset_time
    }
end

return {
    0,
    0,
    now + window
}
