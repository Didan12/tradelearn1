import type { ReportReason } from "@/db/schema";

/** Shared vocabularies. Forms, filters, validation and seeds all read from here. */
export const PAIRS = [
  "EUR/USD", "GBP/USD", "USD/JPY", "USD/CHF", "AUD/USD", "USD/CAD", "NZD/USD",
  "EUR/GBP", "EUR/JPY", "GBP/JPY", "AUD/JPY", "EUR/CHF", "EUR/AUD", "GBP/CAD",
  "USD/ZAR", "USD/TRY", "USD/MXN", "USD/SGD", "XAU/USD", "XAG/USD",
] as const;

export const TIMEFRAMES = ["M5", "M15", "M30", "H1", "H4", "D1", "W1"] as const;
export const MARKETS = ["Major pairs", "Minor pairs", "Exotic pairs", "Gold & metals", "Indices"] as const;
export const STYLES = ["Scalping", "Day trading", "Swing trading", "Position trading"] as const;
export const EMOTIONS = ["Calm", "Focused", "Uncertain", "Anxious", "Impatient", "Overconfident", "Frustrated", "Tired"] as const;

export const EXPERIENCE = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
] as const;

export const BIAS_LABEL = { bullish: "Bullish Bias", bearish: "Bearish Bias", neutral: "Neutral" } as const;

export const REPORT_REASONS: { value: ReportReason; label: string }[] = [
  { value: "scam", label: "Scam content" },
  { value: "guaranteed_profit", label: "Guaranteed-profit claim" },
  { value: "fake_performance", label: "Fake performance claim" },
  { value: "spam", label: "Spam" },
  { value: "harassment", label: "Harassment" },
  { value: "manipulative_promotion", label: "Manipulative financial promotion" },
];

const COUNTRY_CODES =
  "AF AL DZ AD AO AG AR AM AU AT AZ BS BH BD BB BY BE BZ BJ BT BO BA BW BR BN BG BF BI CV KH CM CA CF TD CL CN CO KM CG CD CR CI HR CU CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FJ FI FR GA GM GE DE GH GR GD GT GN GW GY HT HN HK HU IS IN ID IR IQ IE IL IT JM JP JO KZ KE KI KP KR KW KG LA LV LB LS LR LY LI LT LU MO MG MW MY MV ML MT MH MR MU MX FM MD MC MN ME MA MZ MM NA NR NP NL NZ NI NE NG MK NO OM PK PW PS PA PG PY PE PH PL PT PR QA RO RU RW KN LC VC WS SM ST SA SN RS SC SL SG SK SI SB SO ZA SS ES LK SD SR SE CH SY TW TJ TZ TH TL TG TO TT TN TR TM TV UG UA AE GB US UY UZ VU VA VE VN YE ZM ZW".split(" ");

const regionNames = new Intl.DisplayNames(["en"], { type: "region" });
export const countryName = (code: string) => regionNames.of(code) ?? code;
export const COUNTRIES = COUNTRY_CODES.map((code) => ({ code, name: countryName(code) })).sort((a, b) =>
  a.name.localeCompare(b.name, "en"),
);
export const isCountry = (code: string) => COUNTRY_CODES.includes(code);

export const DISCLAIMER =
  "Educational purposes only. Nothing on TradeLearn constitutes financial advice or a recommendation to buy or sell any financial instrument. Forex trading involves substantial risk and you can lose money.";
