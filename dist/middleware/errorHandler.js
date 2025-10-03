"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.globalErrorHandler = void 0;
const globalErrorHandler = (err, req, res, next // eslint-disable-line @typescript-eslint/no-unused-vars
) => {
    err.statusCode = err.statusCode || 500;
    err.message = err.message || 'Internal Server Error';
    // Log the error internally
    console.error('ERROR 💥', {
        message: err.message,
        stack: err.stack,
        statusCode: err.statusCode,
        isOperational: err.isOperational,
        path: req.path,
        method: req.method,
    });
    // For operational errors we trust, send details to the client
    if (err.isOperational) {
        res.status(err.statusCode).json({
            status: 'error',
            message: err.message,
        });
    }
    // For programming or other unknown errors, don't leak error details
    else {
        // For non-operational errors in development, send full error
        if (process.env.NODE_ENV === 'development') {
            res.status(err.statusCode).json({
                status: 'error',
                message: err.message,
                stack: err.stack,
                error: err,
            });
            return;
        }
        // In production, send generic message
        res.status(500).json({
            status: 'error',
            message: 'Something went very wrong!',
        });
    }
};
exports.globalErrorHandler = globalErrorHandler;
