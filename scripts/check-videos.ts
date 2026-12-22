/** Confirms every curated video still exists, allows embedding and is credited to the right channel. */
import { VIDEOS } from "../src/content/videos";
import { LESSONS } from "../src/content/course";

let problems = 0;
const fail = (message: string) => { problems++; console.error(`✗ ${message}`); };

for (const l of LESSONS) if (!VIDEOS.some((v) => v.id === l.videoId)) fail(`${l.slug}: ${l.videoId} is missing from videos.ts`);

await Promise.all(VIDEOS.map(async (v) => {
  const url = `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${v.id}`)}`;
  const res = await fetch(url);
  if (!res.ok) return fail(`${v.id} (${v.title}): ${res.status === 401 || res.status === 403 ? "embedding disabled" : `HTTP ${res.status}`}`);
  const { author_name } = (await res.json()) as { author_name: string };
  if (author_name !== v.channel) fail(`${v.id}: channel is "${author_name}", we show "${v.channel}"`);
}));
console.log(problems ? `${problems} problem(s) found.` : `All ${VIDEOS.length} videos are available and correctly credited.`);
process.exit(problems ? 1 : 0);
