
const policyRepository = require("../src/api/repositories/policy.repository");

const policies = [
    {
        plan: "free",
        algorithm: "token-bucket",
        capacity: 20,
        refill_rate: 1,
        window_size: null,
        request_limit: null,
        leak_rate: null,
        max_applications: 3,
        max_api_keys_per_application: 5,
        max_capacity: 100,
        max_requests_per_second: 100,
        analytics_retention_days: 7
    },
    {
        plan: "premium",
        algorithm: "fixed-window",
        capacity: null,
        refill_rate: null,
        window_size: 60000,
        request_limit: 100,
        leak_rate: null,
        max_applications: 20,
        max_api_keys_per_application: 20,
        max_capacity: 1000,
        max_requests_per_second: 1000,
        analytics_retention_days: 30
    },
    {
        plan: "enterprise",
        algorithm: "leaky-bucket",
        capacity: 1000,
        refill_rate: null,
        window_size: null,
        request_limit: null,
        leak_rate: 10,
        max_applications: 100,
        max_api_keys_per_application: 100,
        max_capacity: 10000,
        max_requests_per_second: 10000,
        analytics_retention_days: 90
    },
    {
        plan: "enterprise-plus",
        algorithm: "sliding-window",
        capacity: null,
        refill_rate: null,
        window_size: 60000,
        request_limit: 50,
        leak_rate: null,
        max_applications: 500,
        max_api_keys_per_application: 500,
        max_capacity: 50000,
        max_requests_per_second: 50000,
        analytics_retention_days: 365
    }
];

async function seed() {
    try {
        for (const policy of policies) {
            const existingPolicy = await policyRepository.findByPlan(policy.plan);

            if (existingPolicy) {
                console.log(`Policy already exists: ${policy.plan}`);
                continue;
            }

            await policyRepository.create(policy);
            console.log(`Created policy: ${policy.plan}`);
        }

        console.log("Policy seeding completed successfully.");
        process.exit(0);

    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

seed();
