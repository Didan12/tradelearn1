export type Quiz = { q: string; options: string[]; answer: number; why: string };
export type Lesson = {
  slug: string; title: string; minutes: number; videoId: string; summary: string;
  sections: { heading: string; body: string[] }[];
  visualCaption: string; concepts: { term: string; meaning: string }[]; quiz: Quiz[];
};
export type Stage = { title: string; blurb: string; lessons: string[] };

export const STAGES: Stage[] = [
  { title: "Understand the market", blurb: "What you would be trading, and what each trade costs.", lessons: ["what-is-forex", "currency-pairs", "pips-lots-leverage", "bid-ask-spread"] },
  { title: "Read a chart", blurb: "Describe what price is doing before you form an opinion.", lessons: ["candlestick-basics", "support-resistance", "market-structure", "trends-ranges", "technical-analysis", "fundamental-analysis"] },
  { title: "Protect your account", blurb: "The part that decides whether you are still here next year.", lessons: ["risk-management", "stop-loss-take-profit", "position-sizing", "trading-psychology"] },
  { title: "Build your process", blurb: "Turn what you know into a plan you can test and repeat.", lessons: ["trading-plan", "backtesting", "trading-journal", "building-consistency"] },
];

export const LESSONS: Lesson[] = [
  {
    slug: "what-is-forex", title: "What Is Forex?", minutes: 12, videoId: "mEyuQVy3OHc",
    summary: "Forex is the market where one currency is exchanged for another. Learn who uses it, how a trade works and why most small accounts lose money.",
    sections: [
      { heading: "A market for exchanging money", body: ["If you have ever changed money for a trip, you have made a foreign exchange transaction. Forex, short for foreign exchange, is that same activity on a global scale. Banks, companies, governments, funds and individuals swap trillions of dollars' worth of currency every day.", "Most of them aren't trying to profit from the price. An airline needs dollars to pay for fuel. A central bank manages its reserves. Individual traders are a small group, and they trade against participants with more information, faster systems and more money."] },
      { heading: "There is no single exchange", body: ["Shares usually trade on a central exchange. Spot forex doesn't. It is an over-the-counter market: a network of banks and brokers quoting prices to each other. The price you see comes from your broker, so it can differ slightly from someone else's.", "The market is open 24 hours a day from Monday morning in Asia to Friday evening in New York, because trading passes from one financial centre to the next."] },
      { heading: "How a trade works", body: ["You buy a pair such as EUR/USD if you think the euro will rise against the dollar, and sell it if you think the euro will fall. Your profit or loss is the change in price multiplied by the size of your position.", "Regulators in several countries require brokers to publish how many retail clients lose money on leveraged products. The figure is typically a clear majority. That is why this course spends as much time on risk as on charts, and why a demo account is the right place to start."] },
    ],
    visualCaption: "Buying EUR/USD means buying euros and paying in dollars. The trade gains if one euro later buys more dollars, and loses if it buys fewer.",
    concepts: [{ term: "Foreign exchange", meaning: "Trading one currency for another." }, { term: "Over the counter", meaning: "Traded through a network of dealers, not one central exchange." }, { term: "Going long / short", meaning: "Buying a pair to gain from a rise / selling it to gain from a fall." }],
    quiz: [
      { q: "You buy EUR/USD. What do you want to happen?", options: ["The dollar strengthens against the euro", "The euro strengthens against the dollar", "Both currencies stay the same", "Interest rates fall everywhere"], answer: 1, why: "Buying the pair means buying euros with dollars, so you gain if a euro becomes worth more dollars." },
      { q: "Where does spot forex trade?", options: ["On one exchange in London", "On the New York Stock Exchange", "Across a network of banks and brokers", "Only between governments"], answer: 2, why: "Forex is over the counter. Prices come from many dealers, so quotes can differ slightly between brokers." },
      { q: "What do published broker figures generally show about retail traders?", options: ["Most make steady profits", "About half make money", "A majority lose money", "Nobody measures it"], answer: 2, why: "Regulators in several regions require this disclosure, and the losing share is typically a clear majority." },
      { q: "Where should a beginner place their first trades?", options: ["On a demo account", "With borrowed money", "With their savings", "By copying a stranger"], answer: 0, why: "A demo account lets you learn how orders and price behave without losing real money." },
    ],
  },
  {
    slug: "currency-pairs", title: "Currency Pairs Explained", minutes: 10, videoId: "AZkh0drIMTI",
    summary: "Currencies are always quoted two at a time. Learn to read a quote, tell majors from minors and exotics, and spot hidden exposure.",
    sections: [
      { heading: "Base and quote", body: ["In EUR/USD, the euro is the base currency and the dollar is the quote currency. The price tells you how much of the quote currency one unit of the base costs. At 1.0850, one euro costs 1.0850 US dollars.", "If the number goes up, the base currency is getting stronger against the quote currency. If it goes down, the base is getting weaker. The same rule works for every pair."] },
      { heading: "Majors, minors and exotics", body: ["Majors pair the US dollar with another heavily traded currency: EUR/USD, GBP/USD, USD/JPY, USD/CHF, AUD/USD, USD/CAD and NZD/USD. They usually have the lowest trading costs.", "Minors, also called crosses, leave out the dollar, such as EUR/GBP or GBP/JPY. Exotics pair a major currency with one from a smaller or emerging economy, such as USD/ZAR or USD/TRY. They cost more to trade and can jump sharply."] },
      { heading: "Pairs move together", body: ["If you buy EUR/USD and GBP/USD, you have made two bets against the dollar. A strong US data release can hit both at once, so your real risk is close to double what one trade suggests.", "Start with one or two majors. You will learn how they behave far faster than if you watch twenty."] },
    ],
    visualCaption: "Read every quote the same way: one unit of the base currency costs this much of the quote currency.",
    concepts: [{ term: "Base currency", meaning: "The first currency in the pair, always one unit of it." }, { term: "Quote currency", meaning: "The second currency, which the price is measured in." }, { term: "Correlation", meaning: "How closely two pairs tend to move together." }],
    quiz: [
      { q: "USD/JPY rises from 149.00 to 150.00. What happened?", options: ["The yen strengthened", "The dollar strengthened against the yen", "Both weakened", "The spread widened"], answer: 1, why: "One dollar now buys more yen, so the base currency gained value." },
      { q: "Which of these is a minor (cross) pair?", options: ["EUR/USD", "USD/CAD", "EUR/GBP", "USD/TRY"], answer: 2, why: "Minors combine two major currencies without the US dollar." },
      { q: "Why are long positions in EUR/USD and GBP/USD riskier together than they look?", options: ["They are both exotics", "Both are bets against the dollar, so they often fall together", "Brokers don't allow it", "They always move in opposite directions"], answer: 1, why: "The shared US dollar side means one piece of news can hit both trades." },
      { q: "Compared with majors, exotic pairs usually have…", options: ["Lower costs", "Wider spreads", "No risk", "Fixed prices"], answer: 1, why: "Fewer participants trade them, so spreads are wider and prices can jump." },
    ],
  },
  {
    slug: "pips-lots-leverage", title: "Pips, Lots & Leverage", minutes: 14, videoId: "_fd9gFiubV4",
    summary: "The units of forex: how movement is measured, how size is measured, and how leverage magnifies losses just as readily as gains.",
    sections: [
      { heading: "Pips measure movement", body: ["A pip is the standard small step in a price. For most pairs it is the fourth decimal place, so a move from 1.0850 to 1.0860 is 10 pips. For yen pairs it is the second decimal place, so 149.50 to 149.60 is also 10 pips.", "Many brokers show one extra digit. That is a tenth of a pip, sometimes called a pipette."] },
      { heading: "Lots measure size", body: ["A standard lot is 100,000 units of the base currency, a mini lot is 10,000 and a micro lot is 1,000. For a pair quoted in dollars, one pip is worth about $10 on a standard lot, $1 on a mini lot and $0.10 on a micro lot.", "The same 30-pip loss costs $300 on a standard lot and $3 on a micro lot. Size decides how much a move hurts."] },
      { heading: "Leverage magnifies both ways", body: ["Leverage lets you control a large position with a small deposit, called margin. With 30:1 leverage, about $3,600 of margin controls a $108,000 position.", "The profit or loss is still based on the full position. At 30:1, a move of about 3.3% against you wipes out the whole margin. At 100:1 it takes 1%. If your balance falls too low, the broker can close your trades without asking. In some places you can even owe more than you deposited.", "Treat the maximum leverage on offer as a limit you never go near. You choose your real leverage every time you choose a position size."] },
    ],
    visualCaption: "The pip is the fourth decimal on most pairs, and the second on yen pairs. Use the slider to see how leverage changes what a price move does to your deposit.",
    concepts: [{ term: "Pip", meaning: "0.0001 on most pairs, 0.01 on yen pairs." }, { term: "Lot", meaning: "A standard position size of 100,000 units. Mini is 10,000, micro is 1,000." }, { term: "Margin", meaning: "The deposit your broker holds while a leveraged trade is open." }],
    quiz: [
      { q: "EUR/USD moves from 1.0820 to 1.0845. How many pips is that?", options: ["2.5", "25", "250", "0.25"], answer: 1, why: "The fourth decimal went from 20 to 45, which is 25 pips." },
      { q: "About how much is one pip worth on a mini lot of EUR/USD?", options: ["$0.10", "$1", "$10", "$100"], answer: 1, why: "10,000 units × 0.0001 = $1." },
      { q: "At 50:1 leverage, roughly how large a move against you wipes out the margin on a trade?", options: ["50%", "20%", "2%", "0.05%"], answer: 2, why: "100% ÷ 50 = 2%. Higher leverage leaves less room before the deposit is gone." },
      { q: "Your broker offers 500:1 leverage. What does that mean for you?", options: ["You should use all of it", "Your profits are 500 times safer", "Losses are capped at your margin everywhere", "It is a maximum, and using much less is wise"], answer: 3, why: "Available leverage is only a limit. Your position size sets the leverage you actually use." },
    ],
  },
  {
    slug: "bid-ask-spread", title: "Bid, Ask & Spread", minutes: 9, videoId: "wVwSzHpA9D8",
    summary: "Every pair has two prices, and the gap between them is a cost you pay on every trade.",
    sections: [
      { heading: "Two prices, not one", body: ["The bid is the price at which you can sell. The ask is the price at which you can buy, and it is always slightly higher. If EUR/USD is quoted 1.0850 / 1.0851, you buy at 1.0851 and sell at 1.0850.", "That is why a new trade starts slightly in the red. You bought at the ask, but you could only sell back at the bid."] },
      { heading: "The spread is a cost", body: ["The gap between them is the spread. Here it is 1 pip, or about $1 on a mini lot. That sounds small, but it adds up. Ten trades a day at that cost is $10 a day, or roughly $200 a month, before any trade has earned anything.", "Some accounts show a very small spread and charge a commission instead. Add the two together when you compare. Positions held overnight may also pay or receive a swap, a charge based on the interest rate gap between the two currencies."] },
      { heading: "Spreads change", body: ["Spreads are tightest when the market is busiest, such as when London and New York overlap. They widen around major news, late in the New York day and at the weekly open.", "A wide spread can trigger a stop loss even when the chart suggests price never reached it. Most charts plot the bid, while a short position closes at the ask."] },
    ],
    visualCaption: "You buy at the higher price and sell at the lower one. Price has to move by the size of the spread before you break even.",
    concepts: [{ term: "Bid", meaning: "The price you can sell at." }, { term: "Ask", meaning: "The price you can buy at." }, { term: "Swap", meaning: "The interest adjustment for holding a position overnight." }],
    quiz: [
      { q: "GBP/USD is quoted 1.2710 / 1.2712. At what price can you buy?", options: ["1.2710", "1.2711", "1.2712", "Either one"], answer: 2, why: "You buy at the ask, the higher of the two prices." },
      { q: "Why does a new trade usually show a small loss at once?", options: ["The broker made an error", "You pay the spread on entry", "The market moved against you", "Swap is charged immediately"], answer: 1, why: "You enter at one side of the quote and could only exit at the other." },
      { q: "When are spreads most likely to widen?", options: ["During the London–New York overlap", "Around major news releases", "On demo accounts only", "Never, they are fixed by law"], answer: 1, why: "Dealers protect themselves from sudden moves by quoting wider prices." },
      { q: "What is the fairest way to compare account costs?", options: ["Spread only", "Commission only", "Spread plus commission", "The size of the bonus"], answer: 2, why: "A low spread with a high commission can cost more than a wider spread with none." },
    ],
  },
  {
    slug: "candlestick-basics", title: "Candlestick Basics", minutes: 11, videoId: "Xfder3uJTn4",
    summary: "A candle packs four prices into one shape. Learn to read what happened inside it without overreading what comes next.",
    sections: [
      { heading: "Four prices in one shape", body: ["Each candle covers one period, such as an hour on an H1 chart. The body runs from the open to the close. The thin lines, called wicks, reach to the highest and lowest prices traded in that time.", "On TradeLearn, blue candles closed higher than they opened and coral candles closed lower. Most platforms use green and red. We chose colours that are easier to tell apart if you are colour-blind."] },
      { heading: "What the shape suggests", body: ["A long body means one side was in control for most of the period. A small body means neither side made much progress. A long lower wick means price fell and then recovered before the close. A long upper wick means the opposite.", "Traders name certain shapes: a doji has almost no body, a hammer has a long lower wick, and an engulfing candle's body covers the previous one."] },
      { heading: "Context comes first", body: ["A hammer in the middle of a messy range says very little. The same candle at a level where price has turned several times is more interesting. Even then it is a clue, not a signal that must work.", "Wait for the candle to close. A shape that looks convincing halfway through the hour can look completely different by the end of it."] },
    ],
    visualCaption: "The anatomy of a rising and a falling candle. The body shows open and close, and the wicks show the extremes.",
    concepts: [{ term: "Body", meaning: "The distance between the open and the close." }, { term: "Wick", meaning: "The line showing the highest or lowest price reached." }, { term: "Doji", meaning: "A candle whose open and close are nearly equal." }],
    quiz: [
      { q: "What does the body of a candle show?", options: ["The high and the low", "The open and the close", "The spread", "The volume"], answer: 1, why: "The body runs from the open to the close. The wicks show the high and low." },
      { q: "A candle has a small body and a long lower wick. What happened?", options: ["Price only rose", "Price fell, then recovered before the close", "Nothing traded", "The market closed early"], answer: 1, why: "Sellers pushed price down but could not hold it there." },
      { q: "When is a candle's shape final?", options: ["As soon as it opens", "Halfway through", "Once it closes", "After the next news release"], answer: 2, why: "The close can move until the period ends, so the shape can still change." },
      { q: "A hammer candle appears. What does it tell you for certain?", options: ["Price will rise", "Price will fall", "You should enter now", "Only what happened during that candle"], answer: 3, why: "Candles describe the past. They can support an idea but never guarantee what follows." },
    ],
  },
  {
    slug: "support-resistance", title: "Support & Resistance", minutes: 12, videoId: "fPUwXz5wPKs",
    summary: "Some price areas attract buyers or sellers again and again. Learn to mark them as zones, and what it means when they break.",
    sections: [
      { heading: "Where price has turned before", body: ["Support is an area below the current price where buying has been strong enough to stop a fall. Resistance is an area above it where selling has stopped a rise.", "They exist partly because people remember. Traders who missed a bounce wait for a second chance, those who are stuck in a losing trade look for a way out, and orders gather around obvious highs, lows and round numbers."] },
      { heading: "Draw zones, not lines", body: ["Price rarely turns at the exact same number. Mark a band that covers the cluster of wicks and closes. Start on a higher timeframe such as D1 or H4, where levels reflect more activity, and keep only the few that stand out.", "If your chart has fifteen lines, some level will always be near price, and none of them tells you anything."] },
      { heading: "Levels break", body: ["Every level eventually fails. When support breaks, it often acts as resistance on the way back up. This is known as a role reversal or a flip.", "False breaks are common too: price pushes through, draws traders in and turns back. Waiting for a candle to close beyond the zone helps, but it does not remove the risk."] },
    ],
    visualCaption: "Price turns at the lower zone twice and stalls at the upper zone twice, then breaks through and tests it from the other side.",
    concepts: [{ term: "Support", meaning: "An area where falling price has tended to find buyers." }, { term: "Resistance", meaning: "An area where rising price has tended to meet sellers." }, { term: "Role reversal", meaning: "Broken resistance acting as support, or the other way round." }],
    quiz: [
      { q: "Why is it better to draw support as a zone?", options: ["It looks neater", "Price seldom turns at exactly the same number", "Brokers require it", "Zones never break"], answer: 1, why: "Turning points cluster around an area, not one exact price." },
      { q: "Price breaks above resistance, then falls back to it and bounces. What is this called?", options: ["A doji", "Role reversal", "A margin call", "A swap"], answer: 1, why: "Old resistance is now acting as support." },
      { q: "Which timeframe is usually best for marking key levels first?", options: ["M1", "M5", "A higher one, such as H4 or D1", "It makes no difference"], answer: 2, why: "Higher timeframes reflect more trading activity and filter out noise." },
      { q: "A level has held three times. What about the fourth?", options: ["It must hold", "It must break", "It could do either", "It only holds on Mondays"], answer: 2, why: "Past reactions show interest at a price. They don't guarantee another one." },
    ],
  },
  {
    slug: "market-structure", title: "Market Structure", minutes: 12, videoId: "5p9Dr-Q7KJI",
    summary: "Structure is the pattern of highs and lows. It gives you an objective way to describe a market before you form an opinion.",
    sections: [
      { heading: "Swing highs and swing lows", body: ["A swing high is a peak with lower highs on both sides of it. A swing low is a trough with higher lows on both sides. Mark them and a messy chart becomes a short sequence you can describe in words."] },
      { heading: "Three possible states", body: ["Higher highs and higher lows describe an uptrend. Lower highs and lower lows describe a downtrend. When highs and lows form at similar prices, the market is ranging.", "Say it out loud before you trade: “On H4 this pair is making higher highs and higher lows.” If you can't finish the sentence, the structure is unclear, and unclear is a good reason to wait."] },
      { heading: "When structure breaks", body: ["In an uptrend, the most recent higher low matters most. A close below it means the pattern has stopped. That does not prove a downtrend has begun, because the market may move sideways first.", "Structure depends on the timeframe. H1 can fall while D1 is still rising. Choose one timeframe for direction, use a lower one for detail and don't switch halfway through a trade to justify staying in it."] },
    ],
    visualCaption: "An uptrend as a sequence: each high and each low forms above the last. The pattern ends when price closes below the most recent higher low.",
    concepts: [{ term: "Swing high / low", meaning: "A local peak / trough in price." }, { term: "HH, HL, LH, LL", meaning: "Higher high, higher low, lower high, lower low." }, { term: "Break of structure", meaning: "A close beyond the swing point that kept the pattern intact." }],
    quiz: [
      { q: "Which sequence describes an uptrend?", options: ["Lower highs, lower lows", "Higher highs, higher lows", "Equal highs, equal lows", "Higher highs, lower lows"], answer: 1, why: "Buyers push to new highs, and each dip stops above the last one." },
      { q: "In an uptrend, price closes below the last higher low. What do you know?", options: ["A downtrend is certain", "The uptrend pattern has been interrupted", "Nothing changed", "You must sell"], answer: 1, why: "The sequence is broken, but the market may range or recover instead of reversing." },
      { q: "H1 is falling while D1 is rising. Is that possible?", options: ["No, one chart is wrong", "Yes, it could be a pullback within a larger trend", "Only on exotic pairs", "Only on weekends"], answer: 1, why: "A fall on a low timeframe is often a normal dip on a higher one." },
      { q: "You can't describe the structure clearly. What is a sensible response?", options: ["Trade a smaller timeframe", "Double your size", "Wait or look at another pair", "Follow the last candle"], answer: 2, why: "Not trading is a decision too, and it costs nothing." },
    ],
  },
  {
    slug: "trends-ranges", title: "Trends & Ranges", minutes: 11, videoId: "LxNJi3_3Cc4",
    summary: "Markets either travel or rest. Approaches that suit one often fail in the other, so learn to tell them apart first.",
    sections: [
      { heading: "Two different environments", body: ["In a trend, price makes steady progress in one direction with pullbacks along the way. In a range, it moves back and forth between support and resistance.", "Many losing streaks come from using the wrong approach for the environment: buying breakouts in a range, or repeatedly selling a strong uptrend because it “looks too high.”"] },
      { heading: "Trading with a trend", body: ["Trend followers often wait for a pullback instead of chasing a fast move. A pullback to a previous level gives a logical place for a stop loss, and usually a better price.", "The hard part is that nobody rings a bell when a trend ends. The last pullback you buy will fail, and your risk per trade has to allow for that."] },
      { heading: "Handling a range", body: ["In a range, the edges offer the clearest decisions. In the middle there is roughly equal room in both directions and no obvious place to be wrong.", "Ranges end with a breakout, and false breakouts come first more often than people expect. Plan for both before you trade the edge."] },
    ],
    visualCaption: "The same tools give different information in each environment. Decide which one you are in before anything else.",
    concepts: [{ term: "Pullback", meaning: "A temporary move against the main trend." }, { term: "Range", meaning: "A period when price stays between two levels." }, { term: "Breakout", meaning: "A move beyond the edge of a range or level." }],
    quiz: [
      { q: "What is a pullback?", options: ["A permanent reversal", "A temporary move against the trend", "A broker fee", "A gap at the weekend"], answer: 1, why: "Trends move in waves. Pullbacks are the smaller waves against the direction." },
      { q: "Where in a range is it hardest to make a clear decision?", options: ["At support", "At resistance", "In the middle", "Just after a breakout"], answer: 2, why: "The middle offers no nearby level to define where the idea is wrong." },
      { q: "Selling a strong uptrend only because price “looks high” is…", options: ["Trend following", "A plan with clear invalidation", "Guessing at a top", "Free of risk"], answer: 2, why: "A price can keep rising long after it looks high. Structure should change first." },
      { q: "Price pushes above a range and quickly falls back inside. What is this called?", options: ["A false breakout", "A higher low", "A pip", "A spread"], answer: 0, why: "Breakouts often fail, which is why confirmation and stops matter." },
    ],
  },
  {
    slug: "technical-analysis", title: "Technical Analysis", minutes: 13, videoId: "BONTuuxhujk",
    summary: "Put the chart-reading tools together in a simple order, and use indicators without letting them make decisions for you.",
    sections: [
      { heading: "What it can and can't do", body: ["Technical analysis studies past prices to find areas where a decision makes sense. It can help you organise what you see, define where you are wrong and act the same way each time.", "It can't tell you what will happen. The evidence on whether chart patterns predict prices is mixed. Two capable analysts can read the same chart differently, and both can have good reasons."] },
      { heading: "A top-down routine", body: ["Start with a higher timeframe and describe the structure. Mark the two or three zones that stand out. Drop to your trading timeframe and see where price is in relation to them. Then ask: if I took this trade, exactly where would I be wrong?", "If there is no clear answer to that last question, there is no trade yet."] },
      { heading: "Indicators are summaries", body: ["A moving average is the average price over a number of candles. RSI compares recent gains with recent losses. Both are calculated from the prices already on your chart, so they lag behind them and add no new information.", "Three indicators that agree are often just measuring the same thing three times. One or two that you truly understand are plenty."] },
    ],
    visualCaption: "A moving average smooths price to make direction easier to see. Notice that it turns after price does.",
    concepts: [{ term: "Top-down analysis", meaning: "Working from higher timeframes to lower ones." }, { term: "Moving average", meaning: "The average price over a set number of candles." }, { term: "Lagging", meaning: "Reacting after price has already moved." }],
    quiz: [
      { q: "Why do indicators such as moving averages lag?", options: ["They use slow servers", "They are calculated from past prices", "Brokers delay them", "They only update daily"], answer: 1, why: "They summarise what has already happened, so they turn after price does." },
      { q: "What is a good first step in a top-down routine?", options: ["Find an entry on M1", "Describe structure on a higher timeframe", "Add five indicators", "Check social media"], answer: 1, why: "The bigger picture tells you which environment you are in." },
      { q: "RSI, stochastic and another momentum indicator all agree. How strong is that evidence?", options: ["Three times as strong", "A guarantee", "Weaker than it looks, since they measure similar things", "It means the trend is over"], answer: 2, why: "They all come from the same price data, so agreement is expected." },
      { q: "You like a setup but can't say where it would be proven wrong. What now?", options: ["Enter with a small stop", "Enter without a stop", "There is no trade yet", "Ask someone for a signal"], answer: 2, why: "Without an invalidation point you can't place a sensible stop or choose a size." },
    ],
  },
  {
    slug: "fundamental-analysis", title: "Fundamental Analysis", minutes: 13, videoId: "HBmOBOqVT74",
    summary: "Interest rates, inflation and jobs shape currencies over time. Learn why markets react to surprises instead of the headline itself.",
    sections: [
      { heading: "What drives a currency", body: ["Over months and years, relative interest rates are one of the strongest influences on a currency. When investors expect higher returns in one country, money tends to flow towards it.", "Central banks set those rates mostly in response to inflation and employment. That is why traders watch inflation reports, jobs data, growth figures and central bank speeches so closely."] },
      { heading: "Expectations are already in the price", body: ["Before each release, analysts publish forecasts, and the market trades on them in advance. What moves price is the surprise: the gap between the actual number and the expected one.", "That is why a currency can fall after good news. If a rate rise was fully expected and the central bank then sounds cautious about the next one, traders may sell."] },
      { heading: "Using a calendar", body: ["An economic calendar lists upcoming releases with their time, expected impact, previous figure and forecast. Check it at the start of each session, and convert the times to your own time zone.", "In the seconds around a major release, spreads widen, prices can jump and a stop loss may fill far from where you set it. Many beginners simply stay out until things settle. That is a sound rule, not a missed opportunity."] },
    ],
    visualCaption: "Markets react to the gap between what was expected and what was published. These figures are invented for illustration.",
    concepts: [{ term: "Forecast (consensus)", meaning: "The average of analysts' expectations before a release." }, { term: "Surprise", meaning: "The actual figure minus the forecast." }, { term: "Slippage", meaning: "Being filled at a different price from the one you asked for." }],
    quiz: [
      { q: "Inflation was forecast at 3.0% and comes in at 3.0%. What reaction is most likely?", options: ["A huge rally", "A smaller one, because it was expected", "The market closes", "The currency must fall"], answer: 1, why: "Prices already reflect the forecast. Surprises usually cause the larger moves." },
      { q: "Why can a currency fall after a rate rise?", options: ["It can't", "The rise was expected and the outlook disappointed", "Rates don't affect currencies", "The spread was too low"], answer: 1, why: "Traders look ahead. The message about future rates can matter more than the decision." },
      { q: "What is a sensible beginner rule for major news?", options: ["Trade the first second", "Use maximum leverage", "Stay out until spreads and price settle", "Remove your stop loss"], answer: 2, why: "Execution is at its worst around releases, so waiting avoids an uncontrolled risk." },
      { q: "Slippage means…", options: ["Your order fills at a different price than requested", "Your account is closed", "The trend reversed", "The broker paid you a swap"], answer: 0, why: "In fast markets the next available price can be well away from your order." },
    ],
  },
  {
    slug: "risk-management", title: "Risk Management", minutes: 15, videoId: "fSBQ_1p9NPk",
    summary: "The most important lesson in this course. Decide how much you can lose before you think about how much you could make.",
    sections: [
      { heading: "Losses are harder to undo than they look", body: ["If you lose 10% of your account, you need about 11% to get back to where you started. Lose 50% and you need 100%. Lose 80% and you need 400%. Avoiding deep losses matters more than finding big wins."] },
      { heading: "Risk a small, fixed share", body: ["A common guideline is to risk no more than 1% of your account on a single trade, and many beginners choose less. Ten losses in a row at 1% leaves you with about 90% of your account. Ten at 10% leaves you with about 35%.", "Ten straight losses is not unusual. With a strategy that wins half the time, a losing run of that length becomes likely somewhere in the first couple of thousand trades. Shorter runs of five or six turn up all the time."] },
      { heading: "Set limits for the day and week", body: ["Decide in advance when to stop, for example after losing 2% in a day or 5% in a week. Write the limits down. They exist to protect you from the version of yourself that has just lost three trades and wants the money back.", "Count combined risk too. Three positions that all depend on the dollar are closer to one large trade than three small ones."] },
      { heading: "Only use money you can lose", body: ["Never trade with rent, savings you need, or borrowed money. Apart from the obvious harm, trading with money you can't afford to lose makes it almost impossible to follow a plan calmly.", "If trading stops feeling like a choice, or you find yourself hiding losses, stop and talk to someone you trust or a support service in your country."] },
    ],
    visualCaption: "The deeper the loss, the steeper the climb back. The gain needed grows much faster than the loss itself.",
    concepts: [{ term: "Risk per trade", meaning: "The share of your account you lose if the stop is hit." }, { term: "Drawdown", meaning: "The fall from an account's highest point to a later low." }, { term: "Loss limit", meaning: "A preset point at which you stop trading for the day or week." }],
    quiz: [
      { q: "You lose 50% of your account. What gain do you need to recover?", options: ["50%", "75%", "100%", "150%"], answer: 2, why: "Half of $1,000 is $500, and $500 has to double to become $1,000 again." },
      { q: "You risk 1% per trade and lose ten in a row. About how much is left?", options: ["90%", "50%", "35%", "0%"], answer: 0, why: "0.99 multiplied by itself ten times is about 0.904." },
      { q: "What is the main purpose of a daily loss limit?", options: ["To increase your profit", "To stop emotional decisions after losses", "To reduce the spread", "To please your broker"], answer: 1, why: "It takes the decision away from you at the moment you are least able to make it well." },
      { q: "Which money is suitable for trading?", options: ["Next month's rent", "A personal loan", "An emergency fund", "Money you could lose without it affecting your life"], answer: 3, why: "Losing it has to be survivable, both financially and emotionally." },
    ],
  },
  {
    slug: "stop-loss-take-profit", title: "Stop Loss & Take Profit", minutes: 12, videoId: "gqd8SeS0stU",
    summary: "Plan both exits before you enter. Put the stop where your idea is wrong, not where the loss feels comfortable.",
    sections: [
      { heading: "The stop marks where you're wrong", body: ["A stop loss is an order that closes your trade at a set price to limit the loss. Good placement starts with the chart: if you buy because support is holding, the idea is wrong once price is clearly below support. The stop goes there.", "A common mistake is to choose the amount first (“I'll use 10 pips”) and ignore where that lands. A stop inside normal market noise is likely to be hit even if the idea was right."] },
      { heading: "Reward compared with risk", body: ["If your stop is 20 pips away and your target is 40, you are risking 1 to make 2, written as 1:2 or 2R. Before costs, a 1:2 trade breaks even if it wins one time in three. A 1:1 trade needs to win half the time.", "A bigger ratio is not automatically better. A target ten times further away is reached far less often. The target has to be somewhere price could plausibly go."] },
      { heading: "Leave the stop alone", body: ["Moving a stop further away because price is approaching it turns a small planned loss into a large unplanned one. Moving it closer in the direction of profit is a valid technique, but only if your plan says when.", "A stop loss does not guarantee the exit price. In fast markets or over a weekend, price can jump past it. This is another reason to keep each position small."] },
    ],
    visualCaption: "The stop sits beyond the level that would prove the idea wrong. The target sits before the next obstacle.",
    concepts: [{ term: "Stop loss", meaning: "An order that closes a trade to limit the loss." }, { term: "Take profit", meaning: "An order that closes a trade at a chosen target." }, { term: "R", meaning: "The amount risked on a trade. A gain of 2R is twice the risk." }],
    quiz: [
      { q: "Where should a stop loss go?", options: ["Always 10 pips away", "Where the trade idea is proven wrong", "Wherever the loss feels small", "At the entry price"], answer: 1, why: "The chart decides the stop. Position size then controls how much money that distance costs." },
      { q: "Entry 1.0850, stop 1.0830, target 1.0890. What is the reward-to-risk ratio?", options: ["1:1", "2:1", "4:1", "1:2 against you"], answer: 1, why: "You risk 20 pips to make 40, so the reward is twice the risk." },
      { q: "Price nears your stop, so you move it further away. What have you done?", options: ["Managed risk well", "Increased a loss you had planned to limit", "Locked in profit", "Lowered the spread"], answer: 1, why: "The original stop marked where you were wrong. Moving it only makes being wrong cost more." },
      { q: "Does a stop loss guarantee your exit price?", options: ["Yes, always", "No, price can jump past it", "Only on majors", "Only on Fridays"], answer: 1, why: "A standard stop fills at the next available price, which can be worse in a fast market." },
    ],
  },
  {
    slug: "position-sizing", title: "Position Sizing", minutes: 12, videoId: "F_aQESUIdEc",
    summary: "One short calculation connects your account, your risk limit and your stop. Do it before every single trade.",
    sections: [
      { heading: "The order matters", body: ["Beginners often pick a size first and then see what they might lose. Turn it around: decide what you are willing to lose, find where the stop belongs, and let those two numbers give you the size."] },
      { heading: "The calculation", body: ["Position size = amount at risk ÷ (stop distance in pips × pip value per lot).", "Say you have $2,000, risk 1% and need a 25-pip stop on EUR/USD. The amount at risk is $20. A standard lot is worth $10 per pip, so 25 pips would cost $250. $20 ÷ $250 = 0.08 lots, or 8,000 units.", "If the stop needed 50 pips, the size would halve to 0.04 lots. The risk stays at $20. A wider stop doesn't mean more risk. It means a smaller position."] },
      { heading: "Practical details", body: ["Round down, never up. When the quote currency isn't your account currency, convert the pip value first. The calculator below has a field for it.", "If the smallest size your broker allows still breaks your risk limit, skip the trade. Your account is telling you the setup is too big for it."] },
    ],
    visualCaption: "Change the numbers and watch how the size adjusts while the amount at risk stays under your control.",
    concepts: [{ term: "Position size", meaning: "How many units or lots you trade." }, { term: "Amount at risk", meaning: "Account balance × risk percentage." }, { term: "Pip value", meaning: "What one pip of movement is worth at a given size." }],
    quiz: [
      { q: "Your account is $5,000 and you risk 1%. How much can you lose on the trade?", options: ["$5", "$50", "$500", "$100"], answer: 1, why: "1% of $5,000 is $50." },
      { q: "You risk $50 with a 25-pip stop on EUR/USD ($10 per pip per lot). What size?", options: ["0.02 lots", "0.2 lots", "2 lots", "5 lots"], answer: 1, why: "$50 ÷ (25 × $10) = 0.2 lots." },
      { q: "Your setup needs a stop twice as wide. What should happen to your size?", options: ["Double it", "Leave it", "Halve it", "Remove the stop"], answer: 2, why: "Halving the size keeps the amount at risk the same." },
      { q: "The smallest size available still risks 4% of your account, and your limit is 1%. What do you do?", options: ["Take it anyway", "Tighten the stop until it fits", "Skip the trade", "Add money you need elsewhere"], answer: 2, why: "Squeezing the stop puts it inside normal noise. Skipping keeps your rule intact." },
    ],
  },
  {
    slug: "trading-psychology", title: "Trading Psychology", minutes: 12, videoId: "Sg9xEEN6KHQ",
    summary: "Knowing the rules is easier than following them. Learn the common traps and the routines that make them less likely.",
    sections: [
      { heading: "Four familiar traps", body: ["Fear of missing out: you chase a move that has already happened. Revenge trading: you try to win back a loss straight away, usually with a bigger size. Overconfidence: a few wins persuade you the rules no longer apply. Hope: you hold a loser because closing it would make the loss real.", "Everyone feels these. The aim isn't to feel nothing. It is to arrange things so the feeling doesn't get to place the order."] },
      { heading: "Judge the decision, not the result", body: ["A good trade can lose and a careless one can win. If you judge yourself by the outcome of each trade, a lucky win teaches you a bad habit and an unlucky loss talks you out of a good one.", "Ask instead: did I follow my plan? Over a large number of trades, that is the only part you control."] },
      { heading: "Routines that help", body: ["Use a short checklist before entering. Take a break after any loss. Set your stop and target when you place the trade, then step away from the screen. Trade smaller when you are tired or stressed, or don't trade at all.", "Be careful with social media, where people show wins and leave out losses. Screenshots of profits prove very little and are easy to fake."] },
    ],
    visualCaption: "The revenge-trading loop. A preset break after a loss is the simplest place to interrupt it.",
    concepts: [{ term: "FOMO", meaning: "Fear of missing out, which leads to late, unplanned entries." }, { term: "Revenge trading", meaning: "Trading to win back a loss rather than to follow a plan." }, { term: "Process over outcome", meaning: "Judging a trade by whether you followed your rules." }],
    quiz: [
      { q: "You break your rules and the trade wins. How should you record it?", options: ["As a good trade", "As a mistake that happened to pay", "Don't record it", "As proof the rules are too strict"], answer: 1, why: "Rewarding broken rules makes the next, costlier break more likely." },
      { q: "You've just taken a loss and feel an urge to get it back. What is the best next step?", options: ["Double the next trade", "Take a planned break", "Switch to a faster chart", "Remove your stop loss"], answer: 1, why: "A pause interrupts the loop before the emotional trade happens." },
      { q: "What do profit screenshots online prove?", options: ["Skill", "Consistency", "Very little", "Low risk"], answer: 2, why: "They can be faked or picked from many losing trades you never see." },
      { q: "What is a realistic goal for your emotions?", options: ["Feel nothing", "Trade only when excited", "Notice them, and let the plan decide", "Ignore losses"], answer: 2, why: "Emotions are normal. Rules made in advance keep them from placing the trade." },
    ],
  },
  {
    slug: "trading-plan", title: "Creating a Trading Plan", minutes: 14, videoId: "T3uDSXaeaA0",
    summary: "A plan is a short set of rules you write while calm, so you can follow it when you aren't.",
    sections: [
      { heading: "Why write it down", body: ["Without a written plan, every trade is a new decision made under pressure. With one, most of the decision is already made. A plan also makes your results meaningful: you can only learn whether an approach works if you do the same thing each time."] },
      { heading: "What to include", body: ["Markets and times: which pairs, which session, which timeframes. Setup: the exact conditions that must be present. Entry, stop and target: how you choose each one. Risk: percent per trade, plus daily and weekly limits. Management: when, if ever, you adjust a trade. Review: when you look back at your journal.", "Be specific enough that a friend could follow it. “Buy when it looks strong” isn't a rule. “Buy after an H4 candle closes back above the zone while D1 is making higher lows” is one."] },
      { heading: "Keep it to one page", body: ["If it doesn't fit on a page, you won't use it in the moment. Start simple, follow it for a set number of trades, such as 30, and only then change one thing at a time.", "Include reasons not to trade: news within the hour, a limit already reached, poor sleep. Those lines often save the most money."] },
    ],
    visualCaption: "An example of a one-page plan. The numbers are placeholders for your own decisions, not recommendations.",
    concepts: [{ term: "Setup", meaning: "The specific conditions that must exist before you consider a trade." }, { term: "Entry trigger", meaning: "The event that tells you to act on a setup." }, { term: "Review cycle", meaning: "A fixed time to check results and adjust the plan." }],
    quiz: [
      { q: "Which is a usable rule?", options: ["Buy when it feels right", "Buy strong markets", "Buy after an H4 close back above support while D1 makes higher lows", "Buy after two wins"], answer: 2, why: "Someone else could check whether that condition was met." },
      { q: "When is the best time to write or change your plan?", options: ["During a trade", "Right after a loss", "When the market is closed and you're calm", "When a friend makes money"], answer: 2, why: "Rules made under pressure tend to serve the feeling, not the process." },
      { q: "After five losing trades, what should you change?", options: ["Everything", "Nothing yet, if you followed the plan and are within your limits", "Your risk, by doubling it", "Your broker"], answer: 1, why: "Five trades is too few to judge an approach. Gather a proper sample first." },
      { q: "What do “no-trade” rules do?", options: ["Waste opportunities", "Keep you out of conditions where you make poor decisions", "Increase leverage", "Replace a stop loss"], answer: 1, why: "Avoiding bad conditions is one of the few improvements that costs nothing." },
    ],
  },
  {
    slug: "backtesting", title: "Backtesting", minutes: 13, videoId: "CtZchgFu5Gg",
    summary: "Test your rules on past data before you risk money, and learn the ways a backtest can fool you.",
    sections: [
      { heading: "How to do it by hand", body: ["Pick a pair and a starting date. Hide the future by using your platform's replay feature or scrolling back. Move forward one candle at a time. Each time your rules are met, record the entry, stop, target and result in R. Keep going until you have a decent sample, ideally 100 trades or more.", "Record every valid setup, including the ugly ones. Skipping the ones you “wouldn't have taken” ruins the test."] },
      { heading: "What to measure", body: ["Win rate alone tells you little. Combine it with the average win and loss to get expectancy: (win rate × average win) − (loss rate × average loss). If you win 40% of the time, make 2R when right and lose 1R when wrong, expectancy is 0.4 × 2 − 0.6 × 1 = +0.2R per trade, before costs.", "Also note the longest losing run and the deepest drawdown. Ask honestly whether you would have kept going through them."] },
      { heading: "How tests mislead", body: ["Hindsight: you know roughly what happened next. Overfitting: you adjust the rules until they match the past perfectly, and they stop working on new data. Missing costs: spread, commission and slippage can turn a small edge into a loss.", "Protect yourself by saving a stretch of data you never look at while designing the rules. Test on it once at the end. Then trade on a demo account before using real money. A good backtest is a reason to continue testing, not a promise."] },
    ],
    visualCaption: "Design your rules on one part of the data, then check them once on a part you have never looked at.",
    concepts: [{ term: "Expectancy", meaning: "The average result per trade, usually measured in R." }, { term: "Overfitting", meaning: "Tuning rules so closely to the past that they fail on new data." }, { term: "Out-of-sample data", meaning: "Data kept aside and used only for the final check." }],
    quiz: [
      { q: "You win 50% of trades, making 1.5R on wins and losing 1R on losses. What is the expectancy before costs?", options: ["0R", "+0.25R", "+0.5R", "+1.5R"], answer: 1, why: "0.5 × 1.5 − 0.5 × 1 = 0.25R." },
      { q: "You keep adjusting rules until the past looks perfect. What is the danger?", options: ["Overfitting", "Slippage", "Swap", "A margin call"], answer: 0, why: "Rules shaped to fit old noise rarely work on new data." },
      { q: "Why set aside data you don't look at?", options: ["To save time", "For an honest final check", "To lower the spread", "Brokers ask for it"], answer: 1, why: "Data that shaped the rules can't give them a fair test." },
      { q: "A backtest shows a positive result. What comes next?", options: ["Trade your full savings", "Practise it on a demo account", "Sell it as a signal service", "Stop using a stop loss"], answer: 1, why: "Live conditions add costs, slippage and emotion. Demo trading reveals some of that safely." },
    ],
  },
  {
    slug: "trading-journal", title: "Keeping a Trading Journal", minutes: 10, videoId: "xO_4t_JWCbQ",
    summary: "Your own records are the best teacher you'll have. Learn what to write down and how to review it.",
    sections: [
      { heading: "What to record", body: ["The facts: pair, date, direction, entry, stop, target, risk and result. The thinking: why you took the trade and which setup it was. The feeling: how you felt when you entered. The evidence: a screenshot of the chart.", "Write the reason before you know the result. Memory rewrites itself quickly once a trade has won or lost."] },
      { heading: "How to review", body: ["Once a week, read through your entries. Tag each trade as followed plan or broke plan, then compare the two groups. Many traders find that a large part of their losses comes from trades that were never in the plan.", "Look for patterns with enough trades behind them. Do losses cluster at a certain time of day, on a certain pair, or when you felt impatient? Pick one thing to change for the next week."] },
      { heading: "Use yours here", body: ["TradeLearn includes a private journal that works out your win rate, average risk and results by setup. Nobody else can see it. Demo trades belong in it too: the habit matters more than the money."] },
    ],
    visualCaption: "A useful entry records the thinking and the feeling as well as the numbers. This is an invented example.",
    concepts: [{ term: "Setup tag", meaning: "A short label that lets you compare similar trades." }, { term: "Plan adherence", meaning: "Whether you followed your own rules, regardless of the result." }, { term: "Weekly review", meaning: "A fixed appointment to read your entries and pick one change." }],
    quiz: [
      { q: "When should you write the reason for a trade?", options: ["At the end of the month", "Only if it wins", "Before you know the result", "Never"], answer: 2, why: "Knowing the outcome changes how you remember your thinking." },
      { q: "Why record your emotional state?", options: ["It's required by law", "It can reveal patterns, such as impatience before losses", "It improves the spread", "To share it publicly"], answer: 1, why: "Patterns in behaviour often explain more than patterns on the chart." },
      { q: "How many changes should you make after a weekly review?", options: ["One", "As many as possible", "A whole new strategy", "None, ever"], answer: 0, why: "Changing one thing at a time lets you see what made the difference." },
      { q: "Should demo trades go in your journal?", options: ["No, they don't count", "Yes, it builds the habit and gives you data", "Only the winners", "Only on gold"], answer: 1, why: "The skill of recording and reviewing is the same, and practising it on demo is free." },
    ],
  },
  {
    slug: "building-consistency", title: "Building Consistency", minutes: 11, videoId: "DhUrFI3jOUw",
    summary: "Consistency means doing the same sound things repeatedly. It doesn't mean winning every week.",
    sections: [
      { heading: "Consistent process, uneven results", body: ["Even an approach with a real edge has losing weeks and months. The order of wins and losses is random, so your results will always be bumpy. What you can make consistent is your preparation, your risk and your review.", "Anyone who promises a steady monthly return is describing something markets don't provide."] },
      { heading: "Move up in steps", body: ["Start on a demo account until you have followed your plan for a set number of trades, such as 50. Then, if you decide to use real money, use the smallest size available. The aim at that stage is to see how you behave when it's real.", "Only increase size after a long stretch of following your rules, and increase it slowly. Going back a step after a bad month is normal, and wise."] },
      { heading: "Your next steps", body: ["Write your one-page plan. Backtest one setup. Keep a journal for 30 trades. Review it every week. Post your analysis in the community, including your invalidation level, and ask others to challenge it.", "It is also fine to decide that trading isn't for you. Understanding currencies, risk and your own behaviour around money is useful either way."] },
    ],
    visualCaption: "Two simulated runs of the same rules: 45% win rate, +1.5R wins, −1R losses. Same process, different luck.",
    concepts: [{ term: "Edge", meaning: "A small average advantage that only shows over many trades." }, { term: "Variance", meaning: "The natural unevenness of results from chance." }, { term: "Scaling up", meaning: "Increasing size gradually after proven discipline." }],
    quiz: [
      { q: "What can a trader realistically make consistent?", options: ["Monthly profit", "Their process", "The market", "Every trade's result"], answer: 1, why: "Preparation, risk and review are under your control. Results vary." },
      { q: "Someone promises a steady 10% every month. What should you think?", options: ["It's a good deal", "It's a serious warning sign", "It's normal for forex", "It's only true for gold"], answer: 1, why: "Markets don't produce steady fixed returns. Claims like this are a hallmark of scams." },
      { q: "When should you consider a larger position size?", options: ["After three wins in a row", "After a big loss", "After a long stretch of following your plan", "When a friend does"], answer: 2, why: "Discipline over a large sample is the evidence that matters, not a short streak." },
      { q: "Two traders use identical rules and get different results over 50 trades. Why?", options: ["One must be cheating", "Chance affects the order and mix of wins and losses", "Rules never work", "Different computers"], answer: 1, why: "Small samples vary a lot, even when the underlying approach is the same." },
    ],
  },
];

export const getLesson = (slug: string) => LESSONS.find((l) => l.slug === slug);
export const lessonNumber = (slug: string) => LESSONS.findIndex((l) => l.slug === slug) + 1;
