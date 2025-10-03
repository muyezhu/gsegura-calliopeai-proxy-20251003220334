// Example usage of the Calliope Proxy LLM endpoints
const axios = require('axios');

const PROXY_URL = 'http://localhost:3000';
const BEARER_TOKEN = 'your-bearer-token-here'; // Replace with your actual token

// Example 1: Chat Completion (OpenAI)
async function testChatCompletion() {
  try {
    const response = await axios.post(
      `${PROXY_URL}/model-proxy/v1/chat/completions`,
      {
        model: 'myorg/mypackage/openai/gpt-3.5-turbo',
        messages: [
          { role: 'system', content: 'You are a helpful assistant.' },
          { role: 'user', content: 'Hello! What is the capital of France?' }
        ],
        max_tokens: 100,
        temperature: 0.7,
        calliopeProperties: {
          apiKeyLocation: 'env:OPENAI_API_KEY',
          apiBase: 'https://api.openai.com/v1'
        }
      },
      {
        headers: {
          'Authorization': `Bearer ${BEARER_TOKEN}`,
          'Content-Type': 'application/json'
        }
      }
    );

    console.log('Chat Completion Response:');
    console.log(JSON.stringify(response.data, null, 2));
  } catch (error) {
    console.error('Chat Completion Error:', error.response?.data || error.message);
  }
}

// Example 2: Embeddings
async function testEmbeddings() {
  try {
    const response = await axios.post(
      `${PROXY_URL}/model-proxy/v1/embeddings`,
      {
        model: 'myorg/mypackage/openai/text-embedding-ada-002',
        input: 'The quick brown fox jumps over the lazy dog',
        calliopeProperties: {
          apiKeyLocation: 'env:OPENAI_API_KEY',
          apiBase: 'https://api.openai.com/v1'
        }
      },
      {
        headers: {
          'Authorization': `Bearer ${BEARER_TOKEN}`,
          'Content-Type': 'application/json'
        }
      }
    );

    console.log('\nEmbeddings Response:');
    console.log({
      object: response.data.object,
      model: response.data.model,
      usage: response.data.usage,
      embeddingLength: response.data.data[0].embedding.length
    });
  } catch (error) {
    console.error('Embeddings Error:', error.response?.data || error.message);
  }
}

// Example 3: Streaming Chat Completion
async function testStreamingChat() {
  try {
    const response = await axios.post(
      `${PROXY_URL}/model-proxy/v1/chat/completions`,
      {
        model: 'myorg/mypackage/openai/gpt-3.5-turbo',
        messages: [
          { role: 'user', content: 'Write a haiku about programming' }
        ],
        max_tokens: 100,
        stream: true,
        calliopeProperties: {
          apiKeyLocation: 'env:OPENAI_API_KEY'
        }
      },
      {
        headers: {
          'Authorization': `Bearer ${BEARER_TOKEN}`,
          'Content-Type': 'application/json'
        },
        responseType: 'stream'
      }
    );

    console.log('\nStreaming Response:');
    
    response.data.on('data', (chunk) => {
      const lines = chunk.toString().split('\n').filter(line => line.trim() !== '');
      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = line.slice(6);
          if (data !== '[DONE]') {
            try {
              const parsed = JSON.parse(data);
              if (parsed.choices[0].delta.content) {
                process.stdout.write(parsed.choices[0].delta.content);
              }
            } catch (e) {
              // Ignore parse errors
            }
          }
        }
      }
    });

    response.data.on('end', () => {
      console.log('\n\nStream completed.');
    });
  } catch (error) {
    console.error('Streaming Error:', error.response?.data || error.message);
  }
}

// Run tests
async function runTests() {
  console.log('Testing Calliope Proxy LLM Endpoints\n');
  console.log('Make sure you have set up the following environment variables:');
  console.log('- OPENAI_API_KEY (for OpenAI provider)');
  console.log('- Bearer token in the script\n');

  await testChatCompletion();
  await testEmbeddings();
  await testStreamingChat();
}

// Uncomment to run tests
// runTests();

console.log('Example script created. Uncomment runTests() to execute.');