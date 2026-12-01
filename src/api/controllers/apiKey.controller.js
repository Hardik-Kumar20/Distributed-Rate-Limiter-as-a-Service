const crypto = require('crypto');
const userRepo = require("../repositories/user.repository.js");
const configService = require("../../config/config.service.js");
const apiKeyRepository = require("../repositories/api_keys.repositories");
const applicationRepository = require("../repositories/application.repository.js");


module.exports = {
   async createApiKey(req, res){
        try{
            const {applicationId}  = req.params;
            const {name} = req.body;
            if(!applicationId || !name){
                return res.status(400).json({
                    error: "applicationId and name are required"
                })
            }
            const application = await applicationRepository.findByIdAndOwner(
                applicationId,
                req.user.id
            );
            if(!application){
                return res.status(404).json({
                    error: "Application not found"
                })
            }

            // Number of Api key subscription validation 
            const user = await userRepo.findPlanById(req.user.id);

            if(!user){
                return res.status(404).json({
                    error: "User not found"
                })
            }

            const policy = await configService.getPolicy(user.plan);

            if(!policy){
                return res.status(404).json({
                    error: "Policy not found for the given Subscription plan."
                })
            }

            const currentCount = await apiKeyRepository.countByApplication(applicationId);

            console.log("Application ID:", applicationId);
            console.log("User ID:", req.user.id);
            console.log("User plan:", user.plan);
            console.log("Policy limit:", policy.max_api_keys_per_application);
            console.log("Current API key count:", currentCount);
            console.log("Count type:", typeof currentCount);

            if(currentCount >= policy.max_api_keys_per_application){
                return res.status(403).json({
                    error: `Your ${user.plan} plan allows a maximum of ${policy.max_api_keys_per_application} API keys per application.`
                })
            }


            const apiKey = "sk_live_" + crypto.randomBytes(32).toString('hex');
            const hash = crypto.createHash('sha256').update(apiKey).digest('hex');

            await apiKeyRepository.create({
                keyHash: hash,
                applicationId,
                name
            });

            res.status(201).json({
                message: "API key created successfully.",
                apiKey,
                applicationId
            });
        }
        catch(err){
            console.error(err);
            res.status(500).json({
                error: err.message
            });
        }
    },

    async getApiKey(req, res){
        try{
            const {applicationId} = req.params;

            const application = await applicationRepository.findByIdAndOwner(
                applicationId,
                req.user.id
            );
            
            if (!application) {
                return res.status(404).json({
                    error: "Application not found"
                });
            }

            const apiKeys = await apiKeyRepository.findByApplication(applicationId);
            if(!apiKeys || apiKeys.length === 0){
                return res.json({
                    message: "No API keys found for this application."
                })
            }
            return res.status(200).json(apiKeys);
        }catch(err){
            console.error(err);
            return res.status(500).json({
                error: err.message
            })
        }
    },

    async deleteApiKey(req, res){
        try{
            const {keyId} = req.params;

            const deletedKey = await apiKeyRepository.deleteByIdAndOwner(
                keyId,
                req.user.id
            );
            if(!deletedKey){
                return res.status(404).json({
                    error: "API key not found"
                });
            }
            return res.status(200).json(deletedKey);
        }catch(err){
            console.error(err);
            return res.status(500).json({
                error: err.message
            })
        }
    }
}
