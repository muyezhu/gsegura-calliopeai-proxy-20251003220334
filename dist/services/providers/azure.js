"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AzureOpenAIProvider = void 0;
const openai_1 = __importDefault(require("openai"));
const base_1 = require("./base");
class AzureOpenAIProvider extends base_1.BaseProvider {
    constructor(config) {
        super(config);
        const endpoint = config.apiBase || config.env?.endpoint;
        if (!endpoint) {
            throw new Error('Azure OpenAI endpoint is required');
        }
        this.deploymentName = config.env?.deploymentName || '';
        if (!this.deploymentName) {
            throw new Error('Azure OpenAI deployment name is required');
        }
        // Use OpenAI client with Azure configuration
        this.client = new openai_1.default({
            apiKey: config.apiKey,
            baseURL: `${endpoint}/openai/deployments/${this.deploymentName}`,
            defaultQuery: { 'api-version': config.env?.apiVersion || '2024-02-01' },
            defaultHeaders: {
                'api-key': config.apiKey,
            },
        });
    }
    async chatCompletions(body) {
        const cleanBody = this.cleanRequestBody(body);
        try {
            // Azure uses deployment name, but we keep the model in response
            const originalModel = cleanBody.model;
            if (cleanBody.stream) {
                const stream = await this.client.chat.completions.create({
                    ...cleanBody,
                    model: this.deploymentName, // Use deployment name for Azure
                    stream: true,
                });
                return { stream, isStream: true };
            }
            const response = await this.client.chat.completions.create({
                ...cleanBody,
                model: this.deploymentName, // Use deployment name for Azure
            });
            // Replace deployment name with original model in response
            return {
                ...response,
                model: originalModel,
            };
        }
        catch (error) {
            this.handleError(error);
        }
    }
    async completions(body) {
        const cleanBody = this.cleanRequestBody(body);
        try {
            const originalModel = cleanBody.model;
            if (cleanBody.stream) {
                const stream = await this.client.completions.create({
                    ...cleanBody,
                    model: this.deploymentName, // Use deployment name for Azure
                    stream: true,
                });
                return { stream, isStream: true };
            }
            const response = await this.client.completions.create({
                ...cleanBody,
                model: this.deploymentName, // Use deployment name for Azure
            });
            // Replace deployment name with original model in response
            return {
                ...response,
                model: originalModel,
            };
        }
        catch (error) {
            this.handleError(error);
        }
    }
    async embeddings(body) {
        const cleanBody = this.cleanRequestBody(body);
        try {
            const originalModel = cleanBody.model;
            const response = await this.client.embeddings.create({
                ...cleanBody,
                model: this.deploymentName, // Use deployment name for Azure
            });
            // Replace deployment name with original model in response
            return {
                ...response,
                model: originalModel,
            };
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
                    type: error.type || 'api_error',
                    code: error.code,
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
exports.AzureOpenAIProvider = AzureOpenAIProvider;
