import axios from "axios";

// Map of friendly names to Yahoo Tickers
const TICKERS = {
  nasdaq: "^NDX", // NASDAQ 100
  sp500: "^GSPC", // S&P 500
  gold: "GC=F", // Gold Futures
  bitcoin: "BTC-USD", // Bitcoin
};

// Cache structure
let cachedData: Record<string, any> = {};
let lastFetchTime = 0;
const CACHE_DURATION = 1000 * 60 * 10; // 10 minutes

// Helper to fetch one ticker
const fetchTickerData = async (symbol: string) => {
  // Check cache first
  const now = Date.now();
  if (cachedData[symbol] && now - lastFetchTime < CACHE_DURATION) {
    return cachedData[symbol];
  }

  // Fetch from API
  console.log(`Fetching ${symbol}...`);
  const response = await axios.get(
    `https://query1.finance.yahoo.com/v8/finance/chart/${symbol}?range=2y&interval=1d`
  );
  const result = response.data.chart.result[0];

  // Save to cache
  cachedData[symbol] = result;
  lastFetchTime = now;
  return result;
};
export const calculateAllGrowth = async (
  amountSpent: number,
  isRecurring: boolean = false
) => {
  try {
    // If recurring, we calculate based on ONE YEAR of payments
    // e.g., $15/mo -> $180/year invested
    const actualBase = isRecurring ? amountSpent * 12 : amountSpent;

    const promises = Object.values(TICKERS).map((symbol) =>
      fetchTickerData(symbol)
    );
    const results = await Promise.all(promises);

    const calculations: Record<string, number> = {};

    Object.keys(TICKERS).forEach((key, index) => {
      const data = results[index];
      const timestamps = data.timestamp;
      const prices = data.indicators.quote[0].close;

      const currentPrice = prices[prices.length - 1];

      const oneYearAgo = Date.now() / 1000 - 365 * 24 * 60 * 60;
      let closestIndex = 0;
      let minDiff = Infinity;

      for (let i = 0; i < timestamps.length; i++) {
        const diff = Math.abs(timestamps[i] - oneYearAgo);
        if (diff < minDiff) {
          minDiff = diff;
          closestIndex = i;
        }
      }

      const oldPrice = prices[closestIndex] || currentPrice;
      const growthFactor = currentPrice / oldPrice;

      // Apply growth to the annual base
      calculations[key] = parseFloat((actualBase * growthFactor).toFixed(2));
    });

    return {
      success: true,
      data: calculations,
    };
  } catch (error) {
    console.error("Market Service Error:", error);
    return { success: false, error };
  }
};
