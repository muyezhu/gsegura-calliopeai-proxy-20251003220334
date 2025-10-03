import { Request, Response } from 'express';
import { SearchApi } from '@langchain/community/tools/searchapi';

export const searchWeb = async (req: Request, res: Response): Promise<void> => {
  const { query, n } = req.body; // n is for the number of results

  if (!query) {
    res.status(400).json({ error: 'Missing required parameter: query' });
    return;
  }

  if (!process.env.SEARCHAPI_API_KEY) {
    console.error('SEARCHAPI_API_KEY is not set in environment variables.');
    res.status(500).json({ error: 'Server configuration error: Search API key is missing.' });
    return;
  }

  console.log(`Received web search request for query: "${query}"${n ? ` with n: ${n}` : ''}`);

  try {
    const searchApi = new SearchApi(process.env.SEARCHAPI_API_KEY, {});

    if (n) {
      console.log(
        `Parameter 'n' (value: ${n}) was provided, but the SearchApi Langchain tool may not directly use it in the 'call' method. The number of results depends on the SearchApi API's default or plan limits.`
      );
    }

    const results = await searchApi.call(String(query));

    res.status(200).json({
      message: 'Web search completed.',
      query,
      results,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error(`Error during web search for query "${query}": ${message}`, error);
    if (message.includes('401')) {
      res.status(401).json({ error: 'Search API authentication failed. Check API key.' });
      return;
    }
    if (message.includes('400')) {
      res.status(400).json({ error: `Search API bad request: ${message}` });
      return;
    }
    res.status(500).json({
      error: 'Web search failed.',
      message,
      query,
    });
  }
};
