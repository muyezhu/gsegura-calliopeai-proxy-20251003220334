"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.crawlWebsite = void 0;
const crawlee_1 = require("crawlee");
// Suppress non-error logs for cleaner output during normal operation
crawlee_1.log.setLevel(crawlee_1.log.LEVELS.ERROR);
const crawlWebsite = async (req, res) => {
    const { startUrl, maxDepth, limit } = req.body;
    if (!startUrl) {
        res.status(400).json({ error: 'Missing required parameter: startUrl' });
        return;
    }
    const maxRequestsToCrawl = limit ? parseInt(limit, 10) : 50; // Default limit
    const maximumCrawlDepth = maxDepth ? parseInt(maxDepth, 10) : 2; // Default depth
    console.log(`Received crawl request for startUrl: "${startUrl}", maxDepth: ${maximumCrawlDepth}, limit: ${maxRequestsToCrawl}`);
    const collectedData = [];
    const dataset = await crawlee_1.Dataset.open(`crawl-${Date.now()}`); // Store data in a dataset
    try {
        const crawler = new crawlee_1.CheerioCrawler({
            maxRequestsPerCrawl: maxRequestsToCrawl,
            minConcurrency: 1,
            maxConcurrency: 5,
            maxRequestRetries: 1,
            requestHandlerTimeoutSecs: 60, // Increased timeout for potentially slow pages
            navigationTimeoutSecs: 60, // Increased timeout for navigation
            requestHandler: async ({ request, $, body }) => {
                const currentDepth = request.userData.depth || 0;
                if (currentDepth > maximumCrawlDepth) {
                    crawlee_1.log.info(`Skipping ${request.url} due to depth: ${currentDepth} > ${maximumCrawlDepth}`);
                    return;
                }
                crawlee_1.log.info(`Processing ${request.url} at depth ${currentDepth}...`);
                const title = $('title').text();
                const url = request.loadedUrl || request.url; // Use loadedUrl if available (after redirects)
                const path = new URL(url).pathname;
                // Simple body text snippet
                const bodySnippet = $('body').text().substring(0, 1000).replace(/\s\s+/g, ' ').trim();
                const pageData = { url, path, title, bodySnippet };
                await dataset.pushData(pageData); // Push to dataset
                collectedData.push(pageData); // Also keep in memory for current response
                // Enqueue links for next depth
                if (currentDepth < maximumCrawlDepth) {
                    // Selectors for links to enqueue - can be made more specific
                    const links = $('a[href]')
                        .map((_i, el) => $(el).attr('href'))
                        .get()
                        .filter(href => href && (href.startsWith('http') || href.startsWith('/')));
                    for (const link of links) {
                        try {
                            const absoluteUrl = new URL(link, request.loadedUrl || request.url).toString();
                            // Simple check based on collected data length
                            if (collectedData.length < maxRequestsToCrawl) {
                                if (request.userData.depth !== undefined) { // Ensure depth is defined
                                    await crawler.addRequests([{
                                            url: absoluteUrl,
                                            userData: { depth: currentDepth + 1 }
                                        }]);
                                }
                            }
                            else {
                                crawlee_1.log.info('Request limit reached, not enqueuing further links.');
                                break;
                            }
                        }
                        catch (e) {
                            crawlee_1.log.debug(`Invalid URL found: ${link} on page ${request.url}`);
                        }
                    }
                }
            },
            failedRequestHandler: async ({ request, error }) => {
                const errorMessage = error instanceof Error ? error.message : String(error);
                crawlee_1.log.error(`Failed to crawl ${request.url}: ${errorMessage}`);
                const errorData = {
                    url: request.url,
                    path: new URL(request.url).pathname,
                    error: `Failed to crawl: ${errorMessage}`,
                };
                await dataset.pushData(errorData);
                collectedData.push(errorData);
            },
        });
        await crawler.addRequests([{ url: startUrl, userData: { depth: 0 } }]);
        await crawler.run();
        console.log(`Crawling finished for ${startUrl}. Collected ${collectedData.length} pages.`);
        res.status(200).json({
            message: 'Crawling completed.',
            startUrl,
            maxDepth: maximumCrawlDepth,
            limit: maxRequestsToCrawl,
            resultsCount: collectedData.length,
            data: collectedData, // Send data collected in memory
            // dataFromDataset: await dataset.getData(), // Optionally send data from dataset
        });
    }
    catch (error) {
        console.error(`Error during crawling process for ${startUrl}: ${error.message}`, error);
        res.status(500).json({
            error: 'Crawling failed.',
            message: error.message,
            startUrl,
        });
    }
    finally {
        await dataset.drop(); // Clean up dataset after use for this request
    }
};
exports.crawlWebsite = crawlWebsite;
