"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.OllamaProvider = void 0;
const axios_1 = __importDefault(require("axios"));
const base_1 = require("./base");
class OllamaProvider extends base_1.BaseProvider {
    constructor(config) {
        super(config);
        this.baseURL = config.apiBase || 'http://localhost:11434/api';
        this.client = axios_1.default.create({
            baseURL: this.baseURL,
            headers: {
                'Content-Type': 'application/json',
            },
        });
    }
    async chatCompletions(body) {
        const cleanBody = this.cleanRequestBody(body);
        try {
            const ollamaRequest = this.transformToOllamaFormat(cleanBody);
            if (cleanBody.stream) {
                const response = await this.client.post('/chat', {
                    ...ollamaRequest,
                    stream: true,
                }, {
                    responseType: 'stream',
                });
                const transformedStream = this.transformOllamaStream(response.data, cleanBody.model);
                return { stream: transformedStream, isStream: true };
            }
            const response = await this.client.post('/chat', {
                ...ollamaRequest,
                stream: false,
            });
            return this.transformOllamaResponse(response.data, cleanBody.model);
        }
        catch (error) {
            this.handleError(error);
        }
    }
    async completions(body) {
        const cleanBody = this.cleanRequestBody(body);
        try {
            const ollamaRequest = {
                model: this.extractModelName(cleanBody.model),
                prompt: cleanBody.prompt,
                suffix: cleanBody.suffix,
                options: {
                    temperature: cleanBody.temperature,
                    num_predict: cleanBody.max_tokens,
                    stop: Array.isArray(cleanBody.stop) ? cleanBody.stop : cleanBody.stop ? [cleanBody.stop] : undefined,
                },
                stream: cleanBody.stream || false,
            };
            if (cleanBody.stream) {
                const response = await this.client.post('/generate', ollamaRequest, {
                    responseType: 'stream',
                });
                const transformedStream = this.transformOllamaCompletionStream(response.data, cleanBody.model);
                return { stream: transformedStream, isStream: true };
            }
            const response = await this.client.post('/generate', ollamaRequest);
            return {
                id: 'cmpl-' + Date.now(),
                object: 'text_completion',
                created: Math.floor(Date.now() / 1000),
                model: cleanBody.model,
                choices: [{
                        text: response.data.response,
                        index: 0,
                        logprobs: null,
                        finish_reason: response.data.done ? 'stop' : 'length',
                    }],
                usage: {
                    prompt_tokens: response.data.prompt_eval_count || 0,
                    completion_tokens: response.data.eval_count || 0,
                    total_tokens: (response.data.prompt_eval_count || 0) + (response.data.eval_count || 0),
                }
            };
        }
        catch (error) {
            this.handleError(error);
        }
    }
    async embeddings(body) {
        const cleanBody = this.cleanRequestBody(body);
        try {
            const inputs = Array.isArray(cleanBody.input) ? cleanBody.input : [cleanBody.input];
            const embeddings = [];
            for (let i = 0; i < inputs.length; i++) {
                const response = await this.client.post('/embeddings', {
                    model: this.extractModelName(cleanBody.model),
                    prompt: inputs[i],
                });
                embeddings.push({
                    object: 'embedding',
                    embedding: response.data.embedding,
                    index: i,
                });
            }
            return {
                object: 'list',
                data: embeddings,
                model: cleanBody.model,
                usage: {
                    prompt_tokens: inputs.join('').length / 4, // Rough estimate
                    total_tokens: inputs.join('').length / 4,
                }
            };
        }
        catch (error) {
            this.handleError(error);
        }
    }
    transformToOllamaFormat(openAIBody) {
        const { messages, max_tokens, temperature, top_p, stop, ...rest } = openAIBody;
        return {
            model: this.extractModelName(openAIBody.model),
            messages: messages.map((msg) => ({
                role: msg.role,
                content: msg.content,
            })),
            options: {
                temperature: temperature,
                top_p: top_p,
                num_predict: max_tokens,
                stop: Array.isArray(stop) ? stop : stop ? [stop] : undefined,
            },
            ...rest
        };
    }
    transformOllamaResponse(response, modelName) {
        return {
            id: 'chatcmpl-' + Date.now(),
            object: 'chat.completion',
            created: Math.floor(Date.now() / 1000),
            model: modelName,
            choices: [{
                    index: 0,
                    message: {
                        role: 'assistant',
                        content: response.message.content,
                    },
                    finish_reason: response.done ? 'stop' : 'length',
                }],
            usage: {
                prompt_tokens: response.prompt_eval_count || 0,
                completion_tokens: response.eval_count || 0,
                total_tokens: (response.prompt_eval_count || 0) + (response.eval_count || 0),
            }
        };
    }
    async *transformOllamaStream(stream, modelName) {
        const decoder = new TextDecoder();
        let buffer = '';
        for await (const chunk of stream) {
            buffer += decoder.decode(chunk, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';
            for (const line of lines) {
                if (line.trim()) {
                    try {
                        const data = JSON.parse(line);
                        if (data.message?.content) {
                            yield {
                                id: 'chatcmpl-' + Date.now(),
                                object: 'chat.completion.chunk',
                                created: Math.floor(Date.now() / 1000),
                                model: modelName,
                                choices: [{
                                        index: 0,
                                        delta: {
                                            content: data.message.content,
                                        },
                                        finish_reason: null,
                                    }]
                            };
                        }
                        if (data.done) {
                            yield {
                                id: 'chatcmpl-' + Date.now(),
                                object: 'chat.completion.chunk',
                                created: Math.floor(Date.now() / 1000),
                                model: modelName,
                                choices: [{
                                        index: 0,
                                        delta: {},
                                        finish_reason: 'stop',
                                    }]
                            };
                        }
                    }
                    catch (e) {
                        console.error('Failed to parse Ollama stream chunk:', e);
                    }
                }
            }
        }
    }
    async *transformOllamaCompletionStream(stream, modelName) {
        const decoder = new TextDecoder();
        let buffer = '';
        for await (const chunk of stream) {
            buffer += decoder.decode(chunk, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';
            for (const line of lines) {
                if (line.trim()) {
                    try {
                        const data = JSON.parse(line);
                        if (data.response) {
                            yield {
                                id: 'cmpl-' + Date.now(),
                                object: 'text_completion',
                                created: Math.floor(Date.now() / 1000),
                                model: modelName,
                                choices: [{
                                        text: data.response,
                                        index: 0,
                                        logprobs: null,
                                        finish_reason: data.done ? 'stop' : null,
                                    }]
                            };
                        }
                    }
                    catch (e) {
                        console.error('Failed to parse Ollama stream chunk:', e);
                    }
                }
            }
        }
    }
    extractModelName(fullModel) {
        // Extract the actual model name from the full model string
        const parts = fullModel.split('/');
        return parts[parts.length - 1];
    }
    handleError(error) {
        if (axios_1.default.isAxiosError(error)) {
            const errorResponse = {
                error: {
                    message: error.response?.data?.error || error.message || 'Ollama API error',
                    type: 'api_error',
                    code: error.code || 'ollama_error',
                }
            };
            throw {
                status: error.response?.status || 500,
                response: errorResponse
            };
        }
        throw error;
    }
}
exports.OllamaProvider = OllamaProvider;
