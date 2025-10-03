// Example usage of different LLM providers through Calliope Proxy
const axios = require('axios');

const PROXY_URL = 'http://localhost:3000';
const BEARER_TOKEN = 'your-bearer-token-here';

// Test Anthropic Provider
async function testAnthropic() {
  console.log('\n=== Testing Anthropic Provider ===');
  try {
    const response = await axios.post(
      `${PROXY_URL}/model-proxy/v1/chat/completions`,
      {
        model: 'myorg/mypackage/anthropic/claude-3-sonnet-20240229',
        messages: [
          { role: 'system', content: 'You are Claude, a helpful AI assistant.' },
          { role: 'user', content: 'What makes you different from other AI assistants?' }
        ],
        max_tokens: 150,
        temperature: 0.7,
        calliopeProperties: {
          apiKeyLocation: 'env:ANTHROPIC_API_KEY'
        }
      },
      {
        headers: {
          'Authorization': `Bearer ${BEARER_TOKEN}`,
          'Content-Type': 'application/json'
        }
      }
    );

    console.log('Response:', response.data.choices[0].message.content);
  } catch (error) {
    console.error('Error:', error.response?.data || error.message);
  }
}

// Test Ollama Provider (Local)
async function testOllama() {
  console.log('\n=== Testing Ollama Provider ===');
  try {
    const response = await axios.post(
      `${PROXY_URL}/model-proxy/v1/chat/completions`,
      {
        model: 'myorg/mypackage/ollama/llama2',
        messages: [
          { role: 'user', content: 'Explain quantum computing in simple terms.' }
        ],
        max_tokens: 200,
        temperature: 0.8,
        calliopeProperties: {
          apiBase: 'http://localhost:11434/api'
        }
      },
      {
        headers: {
          'Authorization': `Bearer ${BEARER_TOKEN}`,
          'Content-Type': 'application/json'
        }
      }
    );

    console.log('Response:', response.data.choices[0].message.content);
  } catch (error) {
    console.error('Error:', error.response?.data || error.message);
  }
}

// Test Azure OpenAI Provider
async function testAzureOpenAI() {
  console.log('\n=== Testing Azure OpenAI Provider ===');
  try {
    const response = await axios.post(
      `${PROXY_URL}/model-proxy/v1/chat/completions`,
      {
        model: 'myorg/mypackage/azure/gpt-35-turbo',
        messages: [
          { role: 'user', content: 'What are the benefits of using Azure for AI workloads?' }
        ],
        max_tokens: 150,
        temperature: 0.7,
        calliopeProperties: {
          apiKeyLocation: 'env:AZURE_OPENAI_API_KEY',
          env: {
            endpoint: 'https://your-resource.openai.azure.com',
            deploymentName: 'your-deployment-name',
            apiVersion: '2024-02-01'
          }
        }
      },
      {
        headers: {
          'Authorization': `Bearer ${BEARER_TOKEN}`,
          'Content-Type': 'application/json'
        }
      }
    );

    console.log('Response:', response.data.choices[0].message.content);
  } catch (error) {
    console.error('Error:', error.response?.data || error.message);
  }
}

// Test Google Vertex AI Provider
async function testVertexAI() {
  console.log('\n=== Testing Google Vertex AI Provider ===');
  try {
    const response = await axios.post(
      `${PROXY_URL}/model-proxy/v1/chat/completions`,
      {
        model: 'myorg/mypackage/vertex/gemini-pro',
        messages: [
          { role: 'user', content: 'What are the key features of Google Cloud Platform?' }
        ],
        max_tokens: 150,
        temperature: 0.7,
        calliopeProperties: {
          env: {
            projectId: 'your-gcp-project',
            location: 'us-central1',
            keyFilePath: '/path/to/service-account-key.json'
          }
        }
      },
      {
        headers: {
          'Authorization': `Bearer ${BEARER_TOKEN}`,
          'Content-Type': 'application/json'
        }
      }
    );

    console.log('Response:', response.data.choices[0].message.content);
  } catch (error) {
    console.error('Error:', error.response?.data || error.message);
  }
}

// Test completions endpoint
async function testCompletions() {
  console.log('\n=== Testing Completions Endpoint ===');
  try {
    const response = await axios.post(
      `${PROXY_URL}/model-proxy/v1/completions`,
      {
        model: 'myorg/mypackage/openai/gpt-3.5-turbo-instruct',
        prompt: 'The meaning of life is',
        max_tokens: 50,
        temperature: 0.9,
        calliopeProperties: {
          apiKeyLocation: 'env:OPENAI_API_KEY'
        }
      },
      {
        headers: {
          'Authorization': `Bearer ${BEARER_TOKEN}`,
          'Content-Type': 'application/json'
        }
      }
    );

    console.log('Response:', response.data.choices[0].text);
  } catch (error) {
    console.error('Error:', error.response?.data || error.message);
  }
}

// Main function to run tests
async function runProviderTests() {
  console.log('Testing Different LLM Providers through Calliope Proxy');
  console.log('======================================================');
  
  console.log('\nNote: Make sure you have configured the following:');
  console.log('1. Environment variables for each provider');
  console.log('2. Valid bearer token');
  console.log('3. Correct endpoints and credentials\n');

  // Uncomment the providers you want to test
  // await testAnthropic();
  // await testOllama();
  // await testAzureOpenAI();
  // await testVertexAI();
  // await testCompletions();
}

// Export functions for use in other scripts
module.exports = {
  testAnthropic,
  testOllama,
  testAzureOpenAI,
  testVertexAI,
  testCompletions
};

console.log('Provider test examples created. Uncomment the tests you want to run.');