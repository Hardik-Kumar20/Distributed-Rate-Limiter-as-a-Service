const express = require('express');
const router = express.Router();
const path = require("path");
const userRepo = require("../../repositories/user.repository");
const applicationController = require('../../controllers/application.controller');
const configService = require("../../../config/config.service");
const authMiddleware = require("../../../auth/auth.middleware");
const applicationRateLimitRepo = require("../../repositories/application-rate-limit.repository");
const algorithms = require("../../../../src/algorithms");
const applicationRepo = require("../../repositories/application.repository");
const { tokenBucketSchema,
        leakyBucketSchema,
        slidingWindowSchema,
        slidingCounterSchema,
        fixedWindowSchema } = require("../../../config/config.schema");

const configCache = require("../../../config/config.cache");



        function calculateRequestsPerSecond(algorithm, config) {
            switch (algorithm) {
                case "token-bucket":
                    return config.refillRate * 1000;
        
                case "leaky-bucket":
                    return config.leakRate;
        
                case "fixed-window":
                case "sliding-window":
                case "sliding-counter":
                    return config.capacity / (config.windowSize / 1000);
        
                default:
                    throw new Error("Unsupported algorithm");
            }
        }

router.post("/", authMiddleware, async (req, res) => {
    try{
        const {name} = req.body;
        const owner_id = req.user.id;
        const result = await applicationController.createApplication({name, owner_id});
        res.json(result);
    }catch(err){
        console.error(err);
        res.status(500).json({
            error: err.message
        });
    }
})


router.get("/", authMiddleware, async (req, res) => {
    try {
        const result = await applicationController.findAll(req.user.id);
        res.json(result);
    } catch (error){
        console.error(error);
        res.status(500).json({
            error: error.message
        });
    }
})


router.get("/:id", async (req, res) => {
    try {
        const {id} = req.params;
        const result = await applicationController.findById(id);
        res.json(result);
    } catch (error){
        console.error(error);
        res.status(500).json({
            error: error.message
        });
    }
})



router.delete("/:id", authMiddleware, async (req, res) => {
    try {
        const {id} = req.params;
        const result = await applicationController.deleteApp(id, req.user.id);
        res.json(result);
    } catch (error){
        console.error(error);
        res.status(500).json({
            error: error.message
        });
    }
})





// This is the route for the user to post their configuration and their choice of script they would like as a service for their website.
router.post("/:id/rate-limit-config", authMiddleware, async (req, res) => {
    try{
    const id = req.params.id;
    const { algorithm, config: rateLimitConfig } = req.body;


    const schemas = {
        "token-bucket": tokenBucketSchema,
        "leaky-bucket": leakyBucketSchema,
        "sliding-window": slidingWindowSchema,
        "sliding-counter": slidingCounterSchema,
        "fixed-window": fixedWindowSchema
    }

    const schema = schemas[algorithm];

    if(!schema){
        return res.status(400).json({
            error: "Unsupported algorithm"
        })
    }

    const result = schema.safeParse(rateLimitConfig);

    if(!result.success){
        return res.status(400).json({
            error: result.error
        })
    }

    const config = result.data;

    // checking application Ownership 
    const application = await applicationRepo.findByIdAndOwner(id, req.user.id);
    if (!application) {
        return res.status(404).json({
            error: "Application not found or access denied"
        });
    }

    //Retrieve the user's actual subscription plan
        const user = await userRepo.findPlanById(req.user.id);

        if (!user) {
            return res.status(404).json({
                error: "User not found"
            });
        }

    const policy = await configService.getPolicy(user.plan);

    if (!policy) {
        return res.status(500).json({
            error: "Subscription policy not found"
        });
    }

    if (config.capacity > policy.max_capacity) {
        return res.status(400).json({
            error: `Capacity exceeds your plan limit of ${policy.max_capacity}`
        });
    }



     // 5. Enforce maximum requests per second
     const requestsPerSecond = calculateRequestsPerSecond(
        algorithm,
        config
    );

    if (requestsPerSecond > policy.max_requests_per_second) {
        return res.status(400).json({
            error: `Request rate exceeds your plan limit of ${policy.max_requests_per_second} requests per second`,
            requestedRate: requestsPerSecond,
            allowedRate: policy.max_requests_per_second
        });
    }


    const algorithmDefinition = algorithms[algorithm];

    const scriptName = path.basename(algorithmDefinition.file);


    // path.basename -->  Your registry return a full path /.../../src/algoruthms/token-bucket.lua, so it provides only token-bucket.lua to database, exactly what DB requires


    const savedConfig = await applicationRateLimitRepo.createOrUpdate({
        applicationId : id,
        algorithm,
        scriptName,
        config

});

    // Invalidate cached configuration after successful database update
    await configCache.invalidateApplicationConfig(id);

        return res.status(200).json({
            message: "Rate limit configuration saved successfully",
            data: savedConfig
        })

    }

    catch(error){
        console.error(error);
        
        return res.status(500).json({
            error: error.message
        });
    }

})




router.get("/:id/rate-limit-config", authMiddleware, async (req, res) => {
    try {
        const { id } = req.params;

        const application = await applicationRepo.findByIdAndOwner(
            id,
            req.user.id
        );

        if (!application) {
            return res.status(404).json({
                error: "Application not found or access denied"
            });
        }

        const config = await applicationRateLimitRepo.findByApplicationId(id);

        if (!config) {
            return res.status(404).json({
                error: "Rate-limit configuration not found"
            });
        }

        return res.status(200).json({
            data: config
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            error: error.message
        });
    }
});

module.exports = router;