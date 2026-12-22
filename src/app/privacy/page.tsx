import type { Metadata } from "next";
import { Document } from "@/components/document";
export const metadata: Metadata = { title: "Privacy" };
export default function Privacy() {
  return <Document title="Privacy" lead="A plain description of what this site stores and who can see it." sections={[
    { heading: "What we store", body: ["Your email, username, country and experience level. A scrambled (hashed) version of your password, which we can't read. Your lesson progress, saved items, follows, posts, comments and journal."] },
    { heading: "What others can see", body: ["Your username and photo appear next to anything you post. If you publish a trader profile, its details are public too, including your country. Your watchlist is public only if you choose to show it.", "Your email, journal, journal screenshots, saved items and lesson progress are private. Whoever runs the site's database has technical access to it, as with any website."] },
    { heading: "Cookies and other services", body: ["We use one cookie, to keep you logged in. There is no advertising or analytics tracking. Video thumbnails are loaded from YouTube, so YouTube can see that request. Its player loads only when you press play."] },
    { heading: "Your data", body: ["You can download your journal and delete your account in Settings. Deleting your account removes your posts, comments, journal and images from the live database."] },
  ]} />;
}
