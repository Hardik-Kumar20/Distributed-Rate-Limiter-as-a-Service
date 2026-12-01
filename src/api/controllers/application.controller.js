const applicationRepo = require("../repositories/application.repository"); //to count the user's existing applications.
const userRepo = require("../repositories/user.repository"); // to retrieve the user's plan.
const configService = require("../../config/config.service"); // to retrieve the user's plan limits.

module.exports = {
    async createApplication(applicationData){
        const {name, owner_id} = applicationData;

        const user = await userRepo.findPlanById(owner_id);
        if(!user){
            throw new Error("User not found.");
        }

        const plan = user.plan;

        const policy = await configService.getPolicy(plan);

        if(!policy){
            throw new Error("Policy not found for the given Subscription plan.");
        }

        const currentCount = await applicationRepo.countByOwner(owner_id);

        if (currentCount >= policy.max_applications) {
            const error = new Error(
                `Your ${plan} plan allows a maximum of ${policy.max_applications} applications.`
            );
            error.statusCode = 403;
            throw error;
        }

        return await applicationRepo.create({
            name,
            owner_id,
            plan
        });
          
    },

    async findAll(owner_id){
        const apps = await applicationRepo.findAll(owner_id);
        return apps;
    },

    async findById(id){
        const app = await applicationRepo.findById(id);
        return app;
    },

    async deleteApp(id, owner_id){
        const app = await applicationRepo.deleteApp(id, owner_id);
        return app;
    }
}
