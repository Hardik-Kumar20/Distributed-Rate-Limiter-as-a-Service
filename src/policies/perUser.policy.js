module.exports = {
    free: {
        resources:{
            maxApplications: 3,
            maxApiKeysPerApplication: 5,
            maxCapacity: 100,
            maxRequestsPerSecond: 100,
            analyticsRetentionDays: 7
        }
    },

    premium: {
        resources:{
            maxApplications: 50,
            maxApiKeysPerApplication: 100,
            maxCapacity: 10000,
            maxRequestsPerSecond: 1000,
            analyticsRetentionDays: 90
        }
    }
}