const express = require('express');
const router = express.Router();
const path = require("path");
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

router.post("/", authMiddleware, async (req, res) => {
    try{
        const {name, plan} = req.body;
        const owner_id = req.user.id;
        const result = await applicationController.createApplication({name, owner_id, plan});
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

    const policy = await configService.getPolicy(application.plan);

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


    const algorithmDefinition = algorithms[algorithm];

    const scriptName = path.basename(algorithmDefinition.file);


    // path.basename -->  Your registry return a full path /.../../src/algoruthms/token-bucket.lua, so it provides only token-bucket.lua to database, exactly what DB requires


    const savedConfig = await applicationRateLimitRepo.createOrUpdate({
        applicationId : id,
        algorithm,
        scriptName,
        config

});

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

module.exports = router;