"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.VertexAIProvider = void 0;
const vertexai_1 = require("@google-cloud/vertexai");
const base_1 = require("./base");
class VertexAIProvider extends base_1.BaseProvider {
    constructor(config) {
        super(config);
        // Extract project ID and location from config
        this.projectId = config.env?.projectId || process.env.GOOGLE_CLOUD_PROJECT || '';
        this.location = config.env?.location || 'us-central1';
        if (!this.projectId) {
            throw new Error('Google Cloud project ID is required');
        }
        this.vertexAI = new vertexai_1.VertexAI({
            project: this.projectId,
            location: this.location,
            googleAuthOptions: {
                keyFilename: config.env?.keyFilePath,
                credentials: config.env?.credentials ? JSON.parse(config.env.credentials) : undefined,
            }
        });
    }
    async chatCompletions(body) {
        const cleanBody = this.cleanRequestBody(body);
        try {
            const modelName = this.extractModelName(cleanBody.model);
            const generativeModel = this.vertexAI.getGenerativeModel({
                model: modelName,
                generationConfig: {
                    temperature: cleanBody.temperature,
                    topP: cleanBody.top_p,
                    maxOutputTokens: cleanBody.max_tokens,
                    stopSequences: Array.isArray(cleanBody.stop) ? cleanBody.stop : cleanBody.stop ? [cleanBody.stop] : undefined,
                },
                safetySettings: [
                    {
                        category: vertexai_1.HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
                        threshold: vertexai_1.HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
                    },
                ],
            });
            // Transform OpenAI messages to Vertex AI format
            const vertexMessages = this.transformToVertexFormat(cleanBody.messages);
            if (cleanBody.stream) {
                const result = await generativeModel.generateContentStream(vertexMessages);
                const transformedStream = this.transformVertexStream(result.stream, cleanBody.model);
                return { stream: transformedStream, isStream: true };
            }
            const result = await generativeModel.generateContent(vertexMessages);
            const response = result.response;
            return this.transformVertexResponse(response, cleanBody.model);
        }
        catch (error) {
            this.handleError(error);
        }
    }
    async completions(body) {
        // Vertex AI doesn't have a direct completions API, convert to chat
        const cleanBody = this.cleanRequestBody(body);
        try {
            const chatBody = {
                ...cleanBody,
                messages: [{ role: 'user', content: cleanBody.prompt }],
            };
            const response = await this.chatCompletions({ ...chatBody, calliopeProperties: body.calliopeProperties });
            // Transform chat response to completions format
            if (response.isStream) {
                return response;
            }
            return {
                id: response.id,
                object: 'text_completion',
                created: response.created,
                model: response.model,
                choices: response.choices.map((choice) => ({
                    text: choice.message.content,
                    index: choice.index,
                    logprobs: null,
                    finish_reason: choice.finish_reason,
                })),
                usage: response.usage,
            };
        }
        catch (error) {
            this.handleError(error);
        }
    }
    async embeddings(body) {
        // Vertex AI doesn't have a direct embeddings API in the same way
        // For now, we'll throw a not supported error
        throw new Error('Embeddings are not currently supported for Vertex AI through this proxy. Please use the Vertex AI Embeddings API directly.');
    }
    transformToVertexFormat(messages) {
        const parts = [];
        let currentRole = '';
        for (const message of messages) {
            if (message.role === 'system') {
                parts.push({ text: `System: ${message.content}\n\n` });
            }
            else if (message.role === 'user') {
                if (currentRole === 'assistant')
                    parts.push({ text: '\n\n' });
                parts.push({ text: `User: ${message.content}` });
                currentRole = 'user';
            }
            else if (message.role === 'assistant') {
                if (currentRole === 'user')
                    parts.push({ text: '\n\n' });
                parts.push({ text: `Assistant: ${message.content}` });
                currentRole = 'assistant';
            }
        }
        return { parts };
    }
    transformVertexResponse(response, modelName) {
        const content = response.candidates?.[0]?.content?.parts?.[0]?.text || '';
        return {
            id: 'chatcmpl-' + Date.now(),
            object: 'chat.completion',
            created: Math.floor(Date.now() / 1000),
            model: modelName,
            choices: [{
                    index: 0,
                    message: {
                        role: 'assistant',
                        content: content,
                    },
                    finish_reason: this.mapFinishReason(response.candidates?.[0]?.finishReason),
                }],
            usage: {
                prompt_tokens: response.usageMetadata?.promptTokenCount || 0,
                completion_tokens: response.usageMetadata?.candidatesTokenCount || 0,
                total_tokens: response.usageMetadata?.totalTokenCount || 0,
            }
        };
    }
    async *transformVertexStream(stream, modelName) {
        for await (const chunk of stream) {
            const content = chunk.candidates?.[0]?.content?.parts?.[0]?.text || '';
            if (content) {
                yield {
                    id: 'chatcmpl-' + Date.now(),
                    object: 'chat.completion.chunk',
                    created: Math.floor(Date.now() / 1000),
                    model: modelName,
                    choices: [{
                            index: 0,
                            delta: {
                                content: content,
                            },
                            finish_reason: null,
                        }]
                };
            }
        }
        // Send final chunk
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
    extractModelName(fullModel) {
        // Extract the actual model name from the full model string
        // E.g., "gemini-pro" from "owner/package/vertex/gemini-pro"
        const parts = fullModel.split('/');
        return parts[parts.length - 1];
    }
    mapFinishReason(vertexReason) {
        const reasonMap = {
            'STOP': 'stop',
            'MAX_TOKENS': 'length',
            'SAFETY': 'content_filter',
            'RECITATION': 'content_filter',
            'OTHER': 'stop',
        };
        return reasonMap[vertexReason] || 'stop';
    }
    handleError(error) {
        const errorResponse = {
            error: {
                message: error.message || 'Vertex AI API error',
                type: 'api_error',
                code: error.code || 'vertex_error',
            }
        };
        throw {
            status: error.status || 500,
            response: errorResponse
        };
    }
}
exports.VertexAIProvider = VertexAIProvider;
