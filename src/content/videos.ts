/**
 * Public YouTube videos. Titles and channel names were taken from YouTube's oEmbed endpoint;
 * run `npm run videos:check` to re-verify them. `broker: true` marks channels run by a brokerage,
 * which have a commercial interest in people trading. The UI says so.
 */
export const VIDEO_CATEGORIES = [
  "Forex Basics", "Technical Analysis", "Price Action", "Market Structure", "Trading Psychology",
  "Risk Management", "Trading Strategies", "Live Market Analysis", "Economic News",
] as const;
export type VideoCategory = (typeof VIDEO_CATEGORIES)[number];
export type Video = { id: string; title: string; channel: string; category: VideoCategory; broker?: true; dated?: string };

export const VIDEOS: Video[] = [
  { id: "mEyuQVy3OHc", title: "The Ultimate Forex Trading Course (For Beginners)", channel: "Rayner Teo", category: "Forex Basics" },
  { id: "AZkh0drIMTI", title: "Currency Pairs: Exploring Majors, Minors, and Exotics - Part 1", channel: "TopFX Global Ltd", category: "Forex Basics", broker: true },
  { id: "_fd9gFiubV4", title: "Forex Position Size and Leverage Explained (lot sizes and pips)", channel: "Trading for Beginners (by The Duomo Initiative)", category: "Forex Basics" },
  { id: "D1YjpXDAG-c", title: "Pips and Lots Explained In 2 Minutes", channel: "Blueberry.", category: "Forex Basics", broker: true },
  { id: "wVwSzHpA9D8", title: "Dealing with Bid/Ask Spreads in Forex Trading by Adam Khoo", channel: "Adam Khoo", category: "Forex Basics" },
  { id: "hR5kwN6OI-M", title: "Bid-Ask Spreads in FX Explained | CFA Level 2 Economics", channel: "Martin Stoynov, CFA", category: "Forex Basics" },
  { id: "_TYTdf-mmhY", title: "Understanding Margin and Leverage", channel: "InformedTrades", category: "Forex Basics" },
  { id: "BONTuuxhujk", title: "How To Draw Trendlines Like A Pro (My Secret Technique)", channel: "Rayner Teo", category: "Technical Analysis" },
  { id: "fPUwXz5wPKs", title: "How to Identify Support Resistance in the Markets", channel: "Rayner Teo", category: "Technical Analysis" },
  { id: "FKEbrQzDxcw", title: "Support and Resistance Explained", channel: "Trading 212", category: "Technical Analysis", broker: true },
  { id: "qunnM_aQWQk", title: "Candlestick Patterns Explained: Top 5 Patterns For Beginners", channel: "Capital.com", category: "Technical Analysis", broker: true },
  { id: "Xfder3uJTn4", title: "Candlestick Patterns For Beginners Explained Simply", channel: "Karen Foo (Britney)", category: "Price Action" },
  { id: "LxNJi3_3Cc4", title: "How To Read Price Action TRENDS (Part 1)", channel: "HANNAH FOREX", category: "Price Action" },
  { id: "5p9Dr-Q7KJI", title: "How to Find Structure and Swing Highs Lows | Price Action Master Class", channel: "Trader Riaz", category: "Market Structure" },
  { id: "ahVmhTkx2og", title: "Market Flow + Structure: Complete Trading Guide", channel: "Smart Risk", category: "Market Structure" },
  { id: "pn-j-oZvwS8", title: "The psychology of trading: Breaking down emotions and personalities | Hedge Fund Huddle", channel: "LSEG", category: "Trading Psychology" },
  { id: "Sg9xEEN6KHQ", title: "Trading with Discipline and Better Emotional Control; Part 1", channel: "UKspreadbetting", category: "Trading Psychology" },
  { id: "DhUrFI3jOUw", title: "Becoming a Brilliant Trader With James Kostulias | Inside the Mind of a Trader", channel: "Charles Schwab", category: "Trading Psychology", broker: true },
  { id: "fSBQ_1p9NPk", title: "The Ultimate Forex Risk Management Trading Course", channel: "Karen Foo (Britney)", category: "Risk Management" },
  { id: "gqd8SeS0stU", title: "Stop Loss Explained: Where to Place It and Why It Matters", channel: "ZERO Markets", category: "Risk Management", broker: true },
  { id: "F_aQESUIdEc", title: "Optimizing Position Sizing Strategies and Trading Risk Management", channel: "Darwinex", category: "Risk Management", broker: true },
  { id: "T3uDSXaeaA0", title: "One-Page Trading Plan Tutorial (free template!) | Forex Trading", channel: "Etienne Crete - Desire To TRADE", category: "Trading Strategies" },
  { id: "HBog_L_pkhM", title: "5 Elements of an Effective Forex Trading Plan", channel: "Karen Foo (Britney)", category: "Trading Strategies" },
  { id: "CtZchgFu5Gg", title: "How to Backtest a Trading Strategy to Find Out What Really Works", channel: "Trading Heroes", category: "Trading Strategies" },
  { id: "nXKzcP1t8gU", title: "How to backtest your trading strategy even if you don't know coding", channel: "Rayner Teo", category: "Trading Strategies" },
  { id: "xO_4t_JWCbQ", title: "What Should You Record In Your Trade Journal To Improve?", channel: "Disciplined Trader", category: "Trading Strategies" },
  { id: "_JeabeChRPM", title: "Forex Weekly Forecast - EURUSD, GBPUSD, Gold & Bitcoin Analysis", channel: "VladimirRibakov", category: "Live Market Analysis", dated: "June 2026" },
  { id: "Ft-YRVVXqvU", title: "Forex Weekly Forecast: EURUSD, GBPUSD, GBPJPY & Gold Analysis", channel: "VladimirRibakov", category: "Live Market Analysis", dated: "August 2026" },
  { id: "WXp81wSaQxI", title: "Technical Outlook on EURUSD, GBPUSD, Gold", channel: "XM", category: "Live Market Analysis", broker: true, dated: "Past recording" },
  { id: "HBmOBOqVT74", title: "How Central Banks Influence Forex Prices", channel: "Trading 212", category: "Economic News", broker: true },
  { id: "VbXlyLW8LAI", title: "The Impact of Interest Rates on Currencies | Analyze This!", channel: "IMF", category: "Economic News" },
  { id: "xE9XywmwbgQ", title: "Inflation, interest rates and FX", channel: "Understand Finance with Dr. Dicle", category: "Economic News" },
  { id: "5tMdlLMvVsM", title: "What Is Nonfarm Payrolls (NFP) and Why It Moves Forex Markets", channel: "BlackBull Markets", category: "Economic News", broker: true },
];

export const getVideo = (id: string) => VIDEOS.find((v) => v.id === id);
