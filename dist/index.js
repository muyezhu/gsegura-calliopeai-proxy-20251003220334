"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const body_parser_1 = __importDefault(require("body-parser"));
const dotenv_1 = __importDefault(require("dotenv"));
// Initialize dotenv to load .env file (if it exists)
dotenv_1.default.config();
const webRoutes_1 = __importDefault(require("./routes/webRoutes"));
const crawlRoutes_1 = __importDefault(require("./routes/crawlRoutes"));
const modelProxyRoutes_1 = __importDefault(require("./routes/modelProxyRoutes"));
const errorHandler_1 = require("./middleware/errorHandler");
const app = (0, express_1.default)();
const PORT = process.env.PORT || 3000;
// Middleware
app.use((0, cors_1.default)()); // Enable CORS for all routes
app.use(body_parser_1.default.json()); // Parse JSON bodies
app.use(body_parser_1.default.urlencoded({ extended: true })); // Parse URL-encoded bodies
// Basic request logging middleware (optional)
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    // Log headers for debugging auth (remove in production if too verbose)
    // console.log('Headers:', JSON.stringify(req.headers, null, 2));
    // Log body for debugging (remove or make conditional in production)
    // if (req.body && Object.keys(req.body).length > 0) {
    //   console.log('Body:', JSON.stringify(req.body, null, 2));
    // }
    next();
});
// Mount Routers
app.use('/api/web', webRoutes_1.default); // Assuming /api prefix for web/crawl for clarity
app.use('/api/crawl', crawlRoutes_1.default);
app.use('/model-proxy/v1', modelProxyRoutes_1.default);
// Simple health check endpoint
app.get('/', (req, res) => {
    res.status(200).json({ message: 'Server is running and healthy!' });
});
// Global Error Handler - should be the last piece of middleware
app.use(errorHandler_1.globalErrorHandler);
// Start the server
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
    console.log(`Access health check at http://localhost:${PORT}/`);
    console.log('Mounted routes:');
    console.log(`  /api/web (POST)`);
    console.log(`  /api/crawl (POST)`);
    console.log(`  /model-proxy/v1/chat/completions (POST)`);
    console.log(`  /model-proxy/v1/completions (POST)`);
    console.log(`  /model-proxy/v1/embeddings (POST)`);
    console.log(`  /model-proxy/v1/rerank (POST)`);
});
// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
    console.error('UNHANDLED REJECTION! 💥 Shutting down...');
    console.error('Reason:', reason.name, reason.message);
    console.error('Stack:', reason.stack);
    // Optionally, close server gracefully then exit
    // server.close(() => {
    //   process.exit(1);
    // });
    process.exit(1); // Exit immediately (can be improved with graceful shutdown)
});
// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
    console.error('UNCAUGHT EXCEPTION! 💥 Shutting down...');
    console.error('Error:', err.name, err.message);
    console.error('Stack:', err.stack);
    // Optionally, close server gracefully then exit
    process.exit(1); // Exit immediately
});
