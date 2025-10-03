"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.OpenAIProvider = void 0;
const openai_1 = __importDefault(require("openai"));
const base_1 = require("./base");
class OpenAIProvider extends base_1.BaseProvider {
    constructor(config) {
        super(config);
        this.client = new openai_1.default({
            apiKey: config.apiKey,
            baseURL: config.apiBase || 'https://api.openai.com/v1',
            organization: config.orgScopeId || undefined,
        });
    }
    async chatCompletions(body) {
        const cleanBody = this.cleanRequestBody(body);
        try {
            // Handle streaming
            if (cleanBody.stream) {
                const stream = await this.client.chat.completions.create({
                    ...cleanBody,
                    stream: true,
                });
                return { stream, isStream: true };
            }
            // Non-streaming response
            const response = await this.client.chat.completions.create(cleanBody);
            return response;
        }
        catch (error) {
            this.handleError(error);
        }
    }
    async completions(body) {
        const cleanBody = this.cleanRequestBody(body);
        try {
            // Handle streaming
            if (cleanBody.stream) {
                const stream = await this.client.completions.create({
                    ...cleanBody,
                    stream: true,
                });
                return { stream, isStream: true };
            }
            // Non-streaming response
            const response = await this.client.completions.create(cleanBody);
            return response;
        }
        catch (error) {
            this.handleError(error);
        }
    }
    async embeddings(body) {
        const cleanBody = this.cleanRequestBody(body);
        try {
            const response = await this.client.embeddings.create(cleanBody);
            return response;
        }
        catch (error) {
            this.handleError(error);
        }
    }
    handleError(error) {
        if (error instanceof openai_1.default.APIError) {
            const errorResponse = {
                error: {
                    message: error.message,
                    type: error.type,
                    code: error.code,
                    param: error.param,
                }
            };
            throw {
                status: error.status || 500,
                response: errorResponse
            };
        }
        throw error;
    }
}
exports.OpenAIProvider = OpenAIProvider;
