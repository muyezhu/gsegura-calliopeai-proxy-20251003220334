"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BaseProvider = void 0;
class BaseProvider {
    constructor(config) {
        this.config = config;
    }
    // Optional method for providers that support reranking
    async rerank(body) {
        throw new Error('Rerank not supported by this provider');
    }
    // Helper method to remove calliopeProperties from request body
    cleanRequestBody(body) {
        const { calliopeProperties, ...cleanBody } = body;
        return cleanBody;
    }
    // Helper method to handle streaming responses
    async handleStreamingResponse(stream, res) {
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');
        try {
            for await (const chunk of stream) {
                const line = `data: ${JSON.stringify(chunk)}\n\n`;
                res.write(line);
            }
            res.write('data: [DONE]\n\n');
            res.end();
        }
        catch (error) {
            console.error('Streaming error:', error);
            res.end();
        }
    }
}
exports.BaseProvider = BaseProvider;
