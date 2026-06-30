import { NextRequest, NextResponse } from 'next/server';
import Groq from 'groq-sdk';

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY! });

interface AppResult {
  name: string;
  description: string;
  url: string;
}

async function searchAppStore(query: string): Promise<AppResult[]> {
  try {
    const res = await fetch(
      `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&entity=software&limit=8`,
      { cache: 'no-store' }
    );
    if (!res.ok) return [];
    const data = await res.json();
    return (data.results ?? []).map((r: { trackName: string; description?: string; primaryGenreName?: string; trackViewUrl: string }) => ({
      name: r.trackName,
      description: r.description?.substring(0, 120) ?? r.primaryGenreName ?? '',
      url: r.trackViewUrl,
    }));
  } catch {
    return [];
  }
}

async function searchBrave(query: string) {
  const key = process.env.BRAVE_SEARCH_API_KEY;
  if (!key) return [];
  try {
    const res = await fetch(
      `https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(query + ' app startup alternative')}&count=10`,
      {
        headers: {
          Accept: 'application/json',
          'Accept-Encoding': 'gzip',
          'X-Subscription-Token': key,
        },
        cache: 'no-store',
      }
    );
    if (!res.ok) return [];
    const data = await res.json();
    return (data.web?.results ?? []).map((r: { title: string; description: string; url: string }) => ({
      title: r.title,
      description: r.description,
      url: r.url,
    }));
  } catch {
    return [];
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const query: string = (body?.query ?? '').trim();
    if (!query) {
      return NextResponse.json({ error: 'query is required' }, { status: 400 });
    }

    const [appResults, webResults] = await Promise.all([
      searchAppStore(query),
      searchBrave(query),
    ]);

    const appSection = appResults.length
      ? `App Store results:\n${appResults.map(r => `- ${r.name}: ${r.description} (${r.url})`).join('\n')}`
      : 'No App Store results found.';

    const webSection = webResults.length
      ? `Web search results:\n${webResults.slice(0, 8).map((r: { title: string; description: string; url: string }) => `- ${r.title}: ${r.description} (${r.url})`).join('\n')}`
      : '';

    const prompt = `You are a startup analyst. Analyze this idea: "${query}"

${appSection}
${webSection}

First, reason step by step:
1. Count how many direct competitors exist (same problem, same audience)
2. Count indirect competitors (similar problem or audience)
3. How saturated is the market? Are there already dominant players with millions of users?
4. Is there a clear gap or angle that nobody has nailed?

Based on that reasoning, pick a SPECIFIC score — not a round number like 20, 50, or 70.
Use the full range: e.g. 13, 27, 44, 61, 78, 88.

Scoring guide:
- 5–20:  Extremely crowded — 10+ direct competitors, huge incumbents (e.g. Google, Apple in the space)
- 21–35: Crowded space — 5–10 direct competitors, well-funded players exist
- 36–50: Moderate competition — 3–5 solid competitors, no clear dominant winner yet
- 51–65: Good opportunity — 1–3 competitors, clear gaps exist, market is growing
- 66–80: Niche territory — very few competitors, underserved audience
- 81–95: Rare territory — almost no direct competition, genuinely novel angle

Return ONLY a valid JSON object — no markdown fences, no explanation, no reasoning in the output:
{
  "score": <specific integer, avoid round numbers like 20/50/70>,
  "label": <one of: "Extremely crowded" | "Crowded space" | "Moderate competition" | "Good opportunity" | "Niche territory" | "Rare territory">,
  "competitors": [
    { "name": "Company or app name", "desc": "One sentence, max 80 chars", "url": "https://..." }
  ],
  "differentiation": [
    { "text": "Specific actionable tip, 1–2 sentences" }
  ]
}

Include 8–12 real competitors (as many as genuinely exist) and exactly 3 differentiation tips.`;

    const completion = await groq.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 1024,
      temperature: 0.3,
    });

    const text = (completion.choices[0].message.content ?? '')
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();

    return NextResponse.json(JSON.parse(text));
  } catch (err) {
    console.error('[check-idea]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
