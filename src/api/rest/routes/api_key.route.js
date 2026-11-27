const express = require('express');
const apiKeyController = require('../../controllers/apiKey.controller');
const authMiddleware = require('../../../auth/auth.middleware');
const router = express.Router();

router.post(
    "/applications/:applicationId/apikeys",
    authMiddleware,
    apiKeyController.createApiKey
);

router.get(
    "/applications/:applicationId/apikeys",
    authMiddleware,
    apiKeyController.getApiKey
)

router.delete(
    "/apikeys/:keyId",
    authMiddleware,
    apiKeyController.deleteApiKey
);

module.exports = router;