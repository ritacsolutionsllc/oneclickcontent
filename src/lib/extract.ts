async function fetchWithTimeout(url: string, ms = 15000): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; OneClickContent/1.0; +https://oneclick.content)",
      },
      redirect: "follow",
    });
  } finally {
    clearTimeout(id);
  }
}

function decodeEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(Number(d)));
}

function htmlToText(html: string): string {
  return decodeEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<nav[\s\S]*?<\/nav>/gi, " ")
      .replace(/<footer[\s\S]*?<\/footer>/gi, " ")
      .replace(/<header[\s\S]*?<\/header>/gi, " ")
      .replace(/<\/(p|div|h[1-6]|li|tr|br)>/gi, "\n")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<[^>]+>/g, " ")
  )
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function extractArticle(url: string): Promise<string> {
  const res = await fetchWithTimeout(url);
  if (!res.ok) throw new Error(`Could not fetch URL (HTTP ${res.status})`);
  const html = await res.text();

  // Try JSON-LD articleBody first (most blogs expose it)
  const ldMatches = [...html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)];
  for (const m of ldMatches) {
    try {
      const data = JSON.parse(m[1]);
      const candidates = Array.isArray(data) ? data : [data, ...(data["@graph"] ?? [])];
      for (const item of candidates) {
        if (item && typeof item.articleBody === "string" && item.articleBody.length > 200) {
          return decodeEntities(item.articleBody);
        }
      }
    } catch {}
  }

  // Fall back to <article> or <main>, then whole body
  const articleMatch = html.match(/<article[\s\S]*?<\/article>/i) ?? html.match(/<main[\s\S]*?<\/main>/i);
  const scope = articleMatch ? articleMatch[0] : html;
  const text = htmlToText(scope);
  if (text.length < 100) throw new Error("Could not extract meaningful article text from this URL");
  return text;
}

export function youtubeId(url: string): string | null {
  const m = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/
  );
  return m ? m[1] : null;
}

interface TranscriptSegment {
  snippet?: { text?: string };
  transcriptSegment?: { snippet?: { text?: string } };
}

export async function fetchYoutubeTranscript(url: string): Promise<string> {
  const videoId = youtubeId(url);
  if (!videoId) throw new Error("Invalid YouTube URL");

  const res = await fetchWithTimeout(
    `https://www.youtube.com/watch?v=${videoId}&hl=en`
  );
  if (!res.ok) throw new Error(`Could not load YouTube page (HTTP ${res.status})`);
  const html = await res.text();

  // Prefer the newer captionTracks API shape
  const captionTrackMatch = html.match(/"captionTracks":\s*(\[[\s\S]*?\])/);
  if (captionTrackMatch) {
    try {
      const tracks = JSON.parse(captionTrackMatch[1].replace(/\\u0026/g, "&"));
      const track = tracks.find((t: { languageCode?: string }) => t.languageCode === "en") ?? tracks[0];
      if (track?.baseUrl) {
        const tRes = await fetchWithTimeout(track.baseUrl.replace(/\\u0026/g, "&"));
        if (tRes.ok) {
          const xml = await tRes.text();
          const lines = [...xml.matchAll(/<text[^>]*>([\s\S]*?)<\/text>/g)]
            .map((m) => decodeEntities(m[1].replace(/\n/g, " ")).trim())
            .filter(Boolean);
          if (lines.length) return lines.join(" ");
        }
      }
    } catch {}
  }

  // Fallback: timedtext segments embedded in the player response
  const segments: TranscriptSegment[] = [];
  const segMatches = [...html.matchAll(/"(?:transcriptSegment|segment)":\s*({[\s\S]*?})\s*}/g)];
  for (const m of segMatches) {
    try {
      segments.push(JSON.parse(m[1] + "}"));
    } catch {}
  }
  const texts = segments
    .map(
      (s) =>
        s.snippet?.text ??
        s.transcriptSegment?.snippet?.text ??
        ""
    )
    .map((t) => decodeEntities(t.replace(/\\n/g, " ")).trim())
    .filter(Boolean);
  if (texts.length) return texts.join(" ");

  // Last resort: use title + description so the model still has something
  const titleMatch = html.match(/<title>([\s\S]*?)<\/title>/i);
  const descMatch = html.match(/"shortDescription":"([\s\S]*?)","isCrawlable"/);
  const title = titleMatch ? decodeEntities(titleMatch[1].replace(/ - YouTube$/, "")) : "YouTube video";
  const description = descMatch ? decodeEntities(descMatch[1].replace(/\\n/g, " ").replace(/\\"/g, '"')) : "";
  if (description.length > 100) {
    return `Video title: ${title}\n\nVideo description:\n${description}`;
  }
  throw new Error(
    "Could not fetch the transcript for this video (it may have captions disabled). Paste the text instead."
  );
}
