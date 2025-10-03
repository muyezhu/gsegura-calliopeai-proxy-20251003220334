# Calliope Proxy Service

## Description

This service acts as a proxy layer for various external APIs, including web search, website crawling, and Large Language Model (LLM) providers. It standardizes access to these services, manages authentication, and provides a unified interface for the Calliope project.

## Prerequisites

To run this project, you will need:
- [Node.js](https://nodejs.org/) (v18.x or later recommended)
- [npm](https://www.npmjs.com/) (comes with Node.js)

## Installation

1.  Clone the repository:
    ```bash
    git clone <repository-url>
    cd <repository-name>
    ```
2.  Install dependencies:
    ```bash
    npm install
    ```

## Environment Variables

Configuration for the application is managed through environment variables.

1.  Create a `.env` file in the root of the project by copying the example file:
    ```bash
    cp .env.example .env
    ```
2.  Edit the `.env` file and provide values for the required variables.

### Required Variables:

*   `SEARCHAPI_API_KEY`: API key for SearchAPI.io, used by the `/api/web` endpoint for web searches.

### Optional Variables:

*   `PORT`: The port on which the server will listen. Defaults to `3000`.

### LLM Provider Configuration:

The service supports multiple LLM providers through the `/model-proxy/v1` endpoints. Configure the API keys for the providers you want to use:

- **OpenAI**: Set `OPENAI_API_KEY` for GPT models
- **Anthropic**: Set `ANTHROPIC_API_KEY` for Claude models  
- **Google Vertex AI**: Set `GOOGLE_CLOUD_PROJECT` and `GOOGLE_APPLICATION_CREDENTIALS`
- **Azure OpenAI**: Set `AZURE_OPENAI_API_KEY`, `AZURE_OPENAI_ENDPOINT`, and `AZURE_OPENAI_DEPLOYMENT_NAME`
- **Ollama**: Local LLM support, typically no API key needed

The model string format is: `{ownerSlug}/{packageSlug}/{provider}/{model}`
Example: `myorg/mypackage/openai/gpt-4`

## Running the Application

### Development Mode

To run the application in development mode with live reloading (using `ts-node`):
```bash
npm run dev
```
The server will typically be available at `http://localhost:PORT`.

### Production Mode

1.  **Build the TypeScript code:**
    ```bash
    npm run build
    ```
    This command compiles the TypeScript files from `src` into JavaScript files in the `dist` directory.

2.  **Start the server:**
    ```bash
    npm start
    ```
    This command runs the compiled application from the `dist` directory using Node.js.

## API Endpoints

This service provides the following main sets of endpoints. For detailed API specifications, please refer to the `calliope_proxy_oas.yaml` OpenAPI specification file.

*   **`/api/web` (POST)**
    *   Purpose: Proxies requests to a web search provider (currently SearchAPI.io via Langchain).
    *   Authentication: Requires Calliope-specific headers (`key`, `timestamp`, `v`, `extensionversion`, `os`, `uniqueid`).
*   **`/api/crawl` (POST)**
    *   Purpose: Crawls a website based on a starting URL, depth, and limit. Uses `crawlee`.
    *   Authentication: Requires Calliope-specific headers (same as `/api/web`).
*   **`/model-proxy/v1/...`**
    *   This path hosts various endpoints for proxying requests to different LLM providers.
    *   Endpoints include:
        *   `/chat/completions` (POST) - Chat-based completions (GPT-4, Claude, etc.)
        *   `/completions` (POST) - Text completions
        *   `/embeddings` (POST) - Generate text embeddings
        *   `/rerank` (POST) - Rerank documents by relevance
    *   Authentication: Requires a Bearer token in the `Authorization` header.
    *   Supports streaming responses for chat and text completions.
*   **`/` (GET)**
    *   Purpose: A simple health check endpoint.
    *   Authentication: None.

## LLM Proxy Features

The model proxy endpoints provide:

1. **Unified Interface**: Use the same API format (OpenAI-compatible) for all providers
2. **Streaming Support**: Real-time streaming responses for chat and completion endpoints
3. **Error Handling**: Standardized error responses across all providers
4. **Secret Management**: Secure handling of API keys through environment variables or external vaults
5. **Provider Support**:
   - OpenAI (GPT-3.5, GPT-4, embeddings)
   - Anthropic (Claude models)
   - Google Vertex AI (Gemini models)
   - Azure OpenAI (deployed models)
   - Ollama (local models)
6. **Format Translation**: Automatic conversion between different provider formats

## Project Structure

A brief overview of the main directories in the project:

*   **`src/`**: Contains all the TypeScript source code.
    *   **`controllers/`**: Handles the business logic for incoming requests.
    *   **`middleware/`**: Contains Express middleware functions (e.g., authentication, error handling).
    *   **`routes/`**: Defines the API routes and maps them to controller functions.
    *   **`services/`**: Contains service classes for LLM providers and utility services.
        *   **`providers/`**: Individual provider implementations (OpenAI, Anthropic, etc.).
        *   **`secretManager.ts`**: Handles secure retrieval of API keys and secrets.
    *   **`utils/`**: Utility functions used across the application.
    *   **`index.ts`**: The main entry point for the application, sets up the Express server.
*   **`dist/`**: Contains the compiled JavaScript code (generated by `npm run build`).
*   **`.env.example`**: Example file for environment variables.
*   **`README.md`**: This file.
*   **`package.json`**: Lists project dependencies and npm scripts.
*   **`tsconfig.json`**: Configuration for the TypeScript compiler.

---

This README provides a basic guide to getting the Calliope Proxy Service up and running. Refer to the source code and OpenAPI specification for more detailed information.
