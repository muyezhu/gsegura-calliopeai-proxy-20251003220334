"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authenticateBearerToken = exports.authenticateToken = void 0;
const authenticateToken = (req, res, next) => {
    const requiredHeaders = ['key', 'timestamp', 'v', 'extensionversion', 'os', 'uniqueid'];
    const missingHeaders = [];
    for (const header of requiredHeaders) {
        if (!req.headers[header]) {
            missingHeaders.push(header);
        }
    }
    if (missingHeaders.length > 0) {
        res.status(401).json({
            error: `Unauthorized: Missing required headers: ${missingHeaders.join(', ')}`
        });
        return;
    }
    // For now, validation is just a presence check.
    // More sophisticated validation can be added later.
    next();
};
exports.authenticateToken = authenticateToken;
const authenticateBearerToken = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
        const token = authHeader.substring(7); // Extract token part
        if (token) {
            // For now, just checking for presence of a token after "Bearer "
            // Actual token validation (e.g., JWT verification, lookup) would go here.
            // req.user = decodedToken; // Example of attaching user info
            next();
        }
        else {
            res.status(401).json({ error: 'Unauthorized: Bearer token is empty.' });
        }
    }
    else {
        res.status(401).json({ error: 'Unauthorized: Missing or invalid Bearer token in Authorization header.' });
    }
};
exports.authenticateBearerToken = authenticateBearerToken;
