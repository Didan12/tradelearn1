import type { Metadata } from "next";
import Link from "next/link";
import { Document } from "@/components/document";
export const metadata: Metadata = { title: "About" };
export default function About() {
  return <Document title="Education before execution." lead="TradeLearn helps people understand forex before they risk money on it, and helps those who already trade do it with more discipline." sections={[
    { heading: "Why we built it", body: ["Search for forex online and you'll mostly find people selling something: signals, bots, or a lifestyle. Much less is written about position size, losing streaks or the fact that most retail accounts lose money.", "We think beginners deserve to hear that first. So the course covers risk before strategy, and every analysis has to say what would prove it wrong."] },
    { heading: "What we do", body: [<>We offer a <Link key="l" href="/learn" className="link">free course</Link>, <Link key="m" href="/markets" className="link">market guides</Link>, a selection of videos and books, a private journal and a community where people explain their reasoning.</>] },
    { heading: "What we don't do", body: ["We don't give financial advice, sell signals, manage money, or rank anyone by claimed profit. We don't show simulated or delayed prices as if they were live."] },
    { heading: "Learn, practise, then decide", body: ["We'd like you to learn the basics, practise on a demo account, keep a journal and write your own plan. Copying someone else's trades skips all of that. And if you decide trading isn't for you, that's a good outcome too."] },
  ]} />;
}
