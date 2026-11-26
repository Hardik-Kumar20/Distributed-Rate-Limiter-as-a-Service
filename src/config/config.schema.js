const {z} =  require ("zod");


const tokenBucketSchema = z.object({
    capacity: z.number().int().positive(),
    refillRate: z.number().positive()
})

const leakyBucketSchema = z.object({
    capacity: z.number().int().positive(),
    leakRate: z.number().positive()
})

const slidingWindowSchema = z.object({
    capacity: z.number().int().positive(),
    windowSize: z.number().int().positive()
})

const slidingCounterSchema = z.object({
    capacity: z.number().int().positive(),
    windowSize: z.number().int().positive() 
})

const fixedWindowSchema = z.object({
    capacity: z.number().int().positive(),
    windowSize: z.number().int().positive()
})


module.exports = {
    tokenBucketSchema,
    leakyBucketSchema,
    slidingWindowSchema,
    slidingCounterSchema,
    fixedWindowSchema
}