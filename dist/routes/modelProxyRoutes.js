"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const modelProxyController_1 = require("../controllers/modelProxyController");
const auth_1 = require("../middleware/auth");
const asyncHandler_1 = require("../utils/asyncHandler");
const router = (0, express_1.Router)();
// All routes under /model-proxy/v1 will use Bearer token authentication
router.use(auth_1.authenticateBearerToken);
router.post('/chat/completions', (0, asyncHandler_1.asyncHandler)(modelProxyController_1.proxyChatCompletions));
router.post('/completions', (0, asyncHandler_1.asyncHandler)(modelProxyController_1.proxyCompletions));
router.post('/embeddings', (0, asyncHandler_1.asyncHandler)(modelProxyController_1.proxyEmbeddings));
router.post('/rerank', (0, asyncHandler_1.asyncHandler)(modelProxyController_1.proxyRerank));
exports.default = router;
