export interface CalliopeProperties {
	apiKeyLocation?: string;
	apiKey?: string;
	apiBase?: string;
	orgScopeId?: string;
	env?: Record<string, unknown> & {
		headers?: Record<string, string>;
	};
}

export interface CompletionsProxyRequest {
	model: string;
	prompt: string;
	suffix?: string;
	max_tokens?: number;
	temperature?: number;
	calliopeProperties?: CalliopeProperties;
}

export interface ChatCompletionsProxyRequest {
	model: string;
	messages: Array<{
		role: "system" | "user" | "assistant";
		content: string | Array<{
			type: "text" | "image_url";
			text?: string;
			image_url?: {
				url: string;
			}
		}>
	}>;
	max_tokens?: number;
	temperature?: number;
	top_p?: number;
	frequency_penalty?: number;
	presence_penalty?: number;
	stream?: boolean;
	stop?: string | string[];
	calliopeProperties?: CalliopeProperties;
}

export interface EmbeddingsProxyRequest {
	model: string;
	input: string | string[];
	calliopeProperties?: CalliopeProperties;
}

export interface RerankProxyRequest {
	model: string;
	query: string;
	documents: string[];
	calliopeProperties?: CalliopeProperties;
}

interface CompletionsProxyResponseMap {
	200: {
		id: string;
		object: string;
		created: number;
		model: string;
		choices: Array<{
			text: string;
			index: number;
			logprobs?: object;
			finish_reason: string;
		}>;
		usage: {
			promp_tokens: number;
			completion_tokens: number;
			total_tokens: number;
		};
	};
	401: {
		error: string
	};
	500: {
		error: string
	};
}
export type CompletionsProxyResponse = 
	  { status: 200} & CompletionsProxyResponseMap[200]
	| { status: 401} & CompletionsProxyResponseMap[401]
	| { status: 500} & CompletionsProxyResponseMap[500]

interface ChatCompletionsProxyResponseMap {
	200: {
		id: string;
		object: string;
		created: number;
		model: string;
		choices: Array<{
			message: {
				role: string;
				content: string;
			};
			finish_reason: string;
			index: number;
		}>;
		usage: {
			promp_tokens: number;
			completion_tokens: number;
			total_tokens: number;
		};
	};
	401: {
		error: string
	};
	500: {
		error: string
	};
}
export type ChatCompletionsProxyResponse = 
	  { status: 200} & ChatCompletionsProxyResponseMap[200]
	| { status: 401} & ChatCompletionsProxyResponseMap[401]
	| { status: 500} & ChatCompletionsProxyResponseMap[500]

interface EmbeddingsProxyResponseMap {
	200: {
		object: string;
		data: Array<{
			object: string;
			embedding: number[];
			index: number;
		}>;
		model: string;
		usage: {
			promp_tokens: number;
			total_tokens: number;
		};
	};
	401: {
		error: string
	};
	500: {
		error: string
	};
}
export type EmbeddingsProxyResponse = 
	  { status: 200} & EmbeddingsProxyResponseMap[200]
	| { status: 401} & EmbeddingsProxyResponseMap[401]
	| { status: 500} & EmbeddingsProxyResponseMap[500]

interface RerankProxyResponseMap {
	200: {
		data: Array<{
			index: number;
			relevance_score: number;
		}>;
	};
	401: {
		error: string
	};
	500: {
		error: string
	};
}
export type RerankProxyResponse = 
	  { status: 200} & RerankProxyResponseMap[200]
	| { status: 401} & RerankProxyResponseMap[401]
	| { status: 500} & RerankProxyResponseMap[500]

export type ProxyRequest = 
	  CompletionsProxyRequest
	| ChatCompletionsProxyRequest
	| EmbeddingsProxyRequest
	| RerankProxyRequest

export type ProxyResponse = 
	  CompletionsProxyResponse
	| ChatCompletionsProxyResponse
	| EmbeddingsProxyResponse
	| RerankProxyResponse

type Endpoints = "/chat/completions" | "/completions" | "/embeddings" | "/rerank"
type EndpointsMap = Partial<{
	[endpoint in Endpoints]: string;
}>
const LLMProviders = {
	OpenAI: "OpenAI",
	Ollama: "Ollama",
	Google: "Google",
	Azure: "Azure",
	Anthropic: "Anthropic",
} as const;
type LLMProviders = typeof LLMProviders[keyof typeof LLMProviders];
type tProvidersEndpointsMap = {
	[Provider in LLMProviders]: EndpointsMap;
}
const providersEndpointsMap = {
	[LLMProviders.OpenAI]: {
		"/chat/completions": "/chat/completions",
		"/completions": "/completions",
		"/embeddings": "/embeddings",
	},
	[LLMProviders.Ollama]: {
		"/chat/completions": "/api/chat",
		"/completions": "/api/generate",
		"/embeddings": "/api/embeddings",
	},
	[LLMProviders.Google]: {
		"/chat/completions": "", // modified in post function
	},
	[LLMProviders.Azure]: {
		"/chat/completions": "/chat/completions",
		"/completions": "/completions",
		"/embeddings": "/embeddings",
	},
	[LLMProviders.Anthropic]: {
		"/chat/completions": "/messages",
	},
} as const satisfies tProvidersEndpointsMap;

type ProvidersEndpointsMap = typeof providersEndpointsMap;
export type OpenAIEndpointsMap = ProvidersEndpointsMap[typeof LLMProviders.OpenAI];
export type OllamaEndpointsMap = ProvidersEndpointsMap[typeof LLMProviders.Ollama];
export type GoogleEndpointsMap = ProvidersEndpointsMap[typeof LLMProviders.Google];
export type AzureEndpointsMap = ProvidersEndpointsMap[typeof LLMProviders.Azure];
export type AnthropicEndpointsMap = ProvidersEndpointsMap[typeof LLMProviders.Anthropic];

