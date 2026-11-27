
--[[
KEYS[1] = rate limit key

ARGV[1] = bucket capacity
ARGV[2] = leak rate (requests per second)
ARGV[3] = current timestamp (ms)
]]

local key = KEYS[1]

local capacity = tonumber(ARGV[1])
local leak_rate = tonumber(ARGV[2])
local now = tonumber(ARGV[3])

local water_key = key .. ":water"
local last_leak_key = key .. ":last_leak"

local current_water = tonumber(redis.call("GET", water_key)) or 0
local last_leak_time = tonumber(redis.call("GET", last_leak_key)) or now

-- Calculate elapsed time
local elapsed = math.max(0, now - last_leak_time)

-- Remove leaked water
local leaked = (elapsed / 1000) * leak_rate
current_water = math.max(0, current_water - leaked)

last_leak_time = now

-- Reject if adding this request would exceed capacity
if current_water + 1 > capacity then
    local wait_ms = math.ceil(
        (current_water - (capacity - 1)) * 1000 / leak_rate
    )

    return {
        0,
        0,
        now + wait_ms
    }
end

-- Add current request
current_water = current_water + 1

-- Save updated state
redis.call("SET", water_key, current_water)
redis.call("SET", last_leak_key, last_leak_time)

-- Auto cleanup (seconds)
local ttl = math.max(1, math.ceil((capacity / leak_rate) * 2))

redis.call("EXPIRE", water_key, ttl)
redis.call("EXPIRE", last_leak_key, ttl)

local remaining = math.max(0, math.floor(capacity - current_water))
local reset_time = now + math.ceil(1000 / leak_rate)

return {
    1,
    remaining,
    reset_time
}
