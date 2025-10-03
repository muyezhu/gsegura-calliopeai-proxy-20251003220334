"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const webController_1 = require("../controllers/webController");
const auth_1 = require("../middleware/auth");
const asyncHandler_1 = require("../utils/asyncHandler");
const router = (0, express_1.Router)();
router.post('/web', auth_1.authenticateToken, (0, asyncHandler_1.asyncHandler)(webController_1.searchWeb));
exports.default = router;
