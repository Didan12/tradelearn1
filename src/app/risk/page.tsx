import type { Metadata } from "next";
import { Document } from "@/components/document";
import { DISCLAIMER } from "@/lib/options";
export const metadata: Metadata = { title: "Risk disclosure" };
export default function Risk() {
  return <Document title="Risk disclosure" lead={DISCLAIMER} sections={[
    { heading: "You can lose money, quickly", body: ["Leverage means a small price move can cause a large loss compared with your deposit. You may lose everything you deposited. Depending on your broker and country, you may lose more than that.", "Regulators in several regions require brokers to publish the share of retail clients who lose money on leveraged products. It is typically a clear majority."] },
    { heading: "What our content is", body: ["Lessons, guides, videos, books, calculators and community posts are for education. They don't take your finances, goals or circumstances into account, and they aren't a recommendation to buy or sell anything.", "Community analysis is the opinion of the person who wrote it. TradeLearn doesn't check it for accuracy, and a verified badge doesn't change that."] },
    { heading: "Market data", body: ["Prices on TradeLearn are simulated samples unless they are clearly labelled as live or delayed. Don't use them to make trading decisions."] },
    { heading: "Before you trade", body: ["Never trade with money you can't afford to lose. Consider speaking to a licensed financial adviser. Check that any broker is authorised by the regulator where you live.", "If trading is affecting your wellbeing or your finances, stop, and talk to someone you trust or a support service in your country."] },
  ]} />;
}
