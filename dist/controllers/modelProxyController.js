"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.proxyRerank = exports.proxyEmbeddings = exports.proxyCompletions = exports.proxyChatCompletions = void 0;
const proxyUtils_1 = require("../utils/proxyUtils");
const providerFactory_1 = require("../services/providers/providerFactory");
const proxyChatCompletions = async (req, res) => {
    const { model, calliopeProperties } = req.body;
    if (!model) {
        res.status(400).json({ error: 'Missing required parameter: model' });
        return;
    }
    const parsedModel = (0, proxyUtils_1.parseModelString)(model);
    if (!parsedModel.isValid) {
        res.status(400).json({
            error: 'Invalid model string format.',
            details: parsedModel.error,
            receivedModelString: model
        });
        return;
    }
    try {
        // Get the appropriate provider
        const provider = await providerFactory_1.ProviderFactory.getProvider(parsedModel.provider, calliopeProperties);
        // Replace the model in the request with the actual model name
        const modifiedBody = {
            ...req.body,
            model: parsedModel.modelName,
        };
        // Call the provider
        const result = await provider.chatCompletions(modifiedBody);
        // Handle streaming responses
        if (result.isStream) {
            res.setHeader('Content-Type', 'text/event-stream');
            res.setHeader('Cache-Control', 'no-cache');
            res.setHeader('Connection', 'keep-alive');
            for await (const chunk of result.stream) {
                res.write(`data: ${JSON.stringify(chunk)}\n\n`);
            }
            res.write('data: [DONE]\n\n');
            res.end();
            return;
        }
        // Return non-streaming response
        res.json(result);
    }
    catch (error) {
        console.error('Chat completion error:', error);
        if (error.status && error.response) {
            res.status(error.status).json(error.response);
            return;
        }
        res.status(500).json({
            error: {
                message: error.message || 'Internal server error',
                type: 'api_error',
            }
        });
    }
};
exports.proxyChatCompletions = proxyChatCompletions;
const proxyCompletions = async (req, res) => {
    const { model, calliopeProperties } = req.body;
    if (!model) {
        res.status(400).json({ error: 'Missing required parameter: model' });
        return;
    }
    const parsedModel = (0, proxyUtils_1.parseModelString)(model);
    if (!parsedModel.isValid) {
        res.status(400).json({
            error: 'Invalid model string format.',
            details: parsedModel.error,
            receivedModelString: model
        });
        return;
    }
    try {
        // Get the appropriate provider
        const provider = await providerFactory_1.ProviderFactory.getProvider(parsedModel.provider, calliopeProperties);
        // Replace the model in the request with the actual model name
        const modifiedBody = {
            ...req.body,
            model: parsedModel.modelName,
        };
        // Call the provider
        const result = await provider.completions(modifiedBody);
        // Handle streaming responses
        if (result.isStream) {
            res.setHeader('Content-Type', 'text/event-stream');
            res.setHeader('Cache-Control', 'no-cache');
            res.setHeader('Connection', 'keep-alive');
            for await (const chunk of result.stream) {
                res.write(`data: ${JSON.stringify(chunk)}\n\n`);
            }
            res.write('data: [DONE]\n\n');
            res.end();
            return;
        }
        // Return non-streaming response
        res.json(result);
    }
    catch (error) {
        console.error('Completion error:', error);
        if (error.status && error.response) {
            res.status(error.status).json(error.response);
            return;
        }
        res.status(500).json({
            error: {
                message: error.message || 'Internal server error',
                type: 'api_error',
            }
        });
    }
};
exports.proxyCompletions = proxyCompletions;
const proxyEmbeddings = async (req, res) => {
    const { model, calliopeProperties } = req.body;
    if (!model) {
        res.status(400).json({ error: 'Missing required parameter: model' });
        return;
    }
    const parsedModel = (0, proxyUtils_1.parseModelString)(model);
    if (!parsedModel.isValid) {
        res.status(400).json({
            error: 'Invalid model string format.',
            details: parsedModel.error,
            receivedModelString: model
        });
        return;
    }
    try {
        // Get the appropriate provider
        const provider = await providerFactory_1.ProviderFactory.getProvider(parsedModel.provider, calliopeProperties);
        // Replace the model in the request with the actual model name
        const modifiedBody = {
            ...req.body,
            model: parsedModel.modelName,
        };
        // Call the provider
        const result = await provider.embeddings(modifiedBody);
        // Return response
        res.json(result);
    }
    catch (error) {
        console.error('Embeddings error:', error);
        if (error.status && error.response) {
            res.status(error.status).json(error.response);
            return;
        }
        res.status(500).json({
            error: {
                message: error.message || 'Internal server error',
                type: 'api_error',
            }
        });
    }
};
exports.proxyEmbeddings = proxyEmbeddings;
const proxyRerank = async (req, res) => {
    const { model, query, documents, calliopeProperties } = req.body;
    if (!model || !query || !documents) {
        res.status(400).json({
            error: 'Missing required parameters. Required: model, query, documents'
        });
        return;
    }
    const parsedModel = (0, proxyUtils_1.parseModelString)(model);
    if (!parsedModel.isValid) {
        res.status(400).json({
            error: 'Invalid model string format.',
            details: parsedModel.error,
            receivedModelString: model
        });
        return;
    }
    try {
        // Get the appropriate provider
        const provider = await providerFactory_1.ProviderFactory.getProvider(parsedModel.provider, calliopeProperties);
        // Replace the model in the request with the actual model name
        const modifiedBody = {
            ...req.body,
            model: parsedModel.modelName,
        };
        // Call the provider
        const result = await provider.rerank(modifiedBody);
        // Return response
        res.json(result);
    }
    catch (error) {
        console.error('Rerank error:', error);
        // Check if it's a "not supported" error
        if (error.message && error.message.includes('not supported')) {
            res.status(501).json({
                error: {
                    message: `Rerank is not supported by provider: ${parsedModel.provider}`,
                    type: 'not_implemented',
                }
            });
            return;
        }
        if (error.status && error.response) {
            res.status(error.status).json(error.response);
            return;
        }
        res.status(500).json({
            error: {
                message: error.message || 'Internal server error',
                type: 'api_error',
            }
        });
    }
};
exports.proxyRerank = proxyRerank;
