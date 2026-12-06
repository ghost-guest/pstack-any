#!/usr/bin/env node
// X evidence pipeline: pull what real users report, rank the claims, emit a
// citable ledger. Zero dependencies; proxy through curl when configured.
//
//   node scripts/evidence.mjs fetch-user poteto --filter pstack,skill
//   node scripts/evidence.mjs fetch-url https://x.com/poteto/status/123
//   node scripts/evidence.mjs ingest data/inbox.jsonl
//   node scripts/evidence.mjs score --topic pstack
//   node scripts/evidence.mjs report --topic pstack
//   node scripts/evidence.mjs best --topic pstack --n 5

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DATA = join(ROOT, 'data');
const OBS = join(DATA, 'observations.jsonl');
const SOURCES = join(DATA, 'sources.json');
const PROXY = process.env.X_PROXY || process.env.HTTPS_PROXY || process.env.https_proxy || '';
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

// ---------------------------------------------------------------- transport
function httpGet(url) {
  if (!PROXY && typeof fetch === 'function') {
    return fetch(url, { headers: { 'user-agent': UA } }).then((r) => {
      if (r.status === 429) throw new Error('X is rate limiting this IP (429). Wait, or reuse --cached.');
      if (!r.ok) throw new Error(`HTTP ${r.status} for ${url}`);
      return r.text();
    });
  }
  const body = execFileSync('curl', ['-sS', '-m', '30', '--compressed', '-x', PROXY, '-H', `user-agent: ${UA}`, '-w', '\n__CODE:%{http_code}', url], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const m = body.match(/\n__CODE:(\d+)$/);
  const code = m ? Number(m[1]) : 0;
  if (code === 429) throw new Error('X is rate limiting this IP (429). Wait a few minutes, or reuse the cached copy with --cached.');
  if (code >= 400) throw new Error(`HTTP ${code} for ${url}`);
  return m ? body.slice(0, m.index) : body;
}

// ---------------------------------------------------------------- fetch
export function fetchUser(handle, filter = [], opts = {}) {
  const clean = handle.replace(/^@/, '');
  const cachePath = join(DATA, 'raw', `${clean}.json`);
  if (opts.cached) {
    if (!existsSync(cachePath)) throw new Error(`no cached timeline for @${clean}`);
    const cached = JSON.parse(readFileSync(cachePath, 'utf8'));
    const kept = cached.observations.filter((o) => !filter.length || filter.some((k) => o.text.toLowerCase().includes(k.toLowerCase())));
    return { fetched: cached.observations.length, kept: kept.length, observations: kept, fromCache: true };
  }
  const html = httpGet(`https://syndication.twitter.com/srv/timeline-profile/screen-name/${clean}`);
  const m = html.match(/<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/);
  if (!m) throw new Error('timeline payload not found (account protected, empty, or markup changed)');
  const entries = JSON.parse(m[1])?.props?.pageProps?.timeline?.entries ?? [];
  const tweets = entries.map((e) => e?.content?.tweet).filter(Boolean);
  const out = [];
  for (const t of tweets) {
    const rec = normalize(t, clean);
    if (!rec || !rec.text) continue;
    if (filter.length && !filter.some((k) => rec.text.toLowerCase().includes(k.toLowerCase()))) continue;
    out.push(rec);
  }
  mkdirSync(join(DATA, 'raw'), { recursive: true });
  writeFileSync(cachePath, JSON.stringify({ handle: clean, fetchedAt: new Date().toISOString(), observations: out }, null, 2));
  return { fetched: tweets.length, kept: out.length, observations: out };
}

export function fetchTweet(urlOrId) {
  const id = String(urlOrId).match(/status\/(\d+)/)?.[1] ?? String(urlOrId).replace(/\D/g, '');
  if (!id) throw new Error(`cannot read a post id from ${urlOrId}`);
  const j = JSON.parse(httpGet(`https://cdn.syndication.twimg.com/tweet-result?id=${id}&token=a`));
  const rec = normalize(j, j?.user?.screen_name);
  if (!rec) throw new Error('post not found, deleted, or not public');
  rec.url = /^https?:/.test(urlOrId) ? urlOrId : `https://x.com/i/status/${id}`;
  return rec;
}

function normalize(t, fallbackHandle) {
  const id = t.id_str || String(t.id || '');
  const text = (t.full_text || t.text || '').replace(/\s+/g, ' ').trim();
  const handle = t.user?.screen_name || fallbackHandle || 'unknown';
  return {
    id: `x:${id}`,
    source: 'x',
    url: t.permalink ? `https://x.com${t.permalink}` : `https://x.com/${handle}/status/${id}`,
    author: String(handle).toLowerCase(),
    authorName: t.user?.name || handle,
    createdAt: new Date(t.created_at || Date.now()).toISOString(),
    text, likes: t.favorite_count ?? 0, reposts: t.retweet_count ?? 0,
    replies: t.reply_count ?? 0, quotes: t.quote_count ?? 0,
    lang: t.lang || '', fetchedAt: new Date().toISOString(),
  };
}

// ---------------------------------------------------------------- store
function loadObservations() {
  if (!existsSync(OBS)) return [];
  return readFileSync(OBS, 'utf8').split('\n').filter(Boolean)
    .map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
}

function saveObservations(list) {
  mkdirSync(DATA, { recursive: true });
  const seen = new Set();
  const dedup = [];
  for (const o of list) {
    if (!o?.id || seen.has(o.id)) continue;
    seen.add(o.id);
    dedup.push(o);
  }
  writeFileSync(OBS, dedup.map((o) => JSON.stringify(o)).join('\n') + '\n');
  return dedup;
}

function append(list) {
  const byId = new Map(loadObservations().map((o) => [o.id, o]));
  for (const o of list) if (o?.id) byId.set(o.id, { ...byId.get(o.id), ...o });
  return saveObservations([...byId.values()]);
}

// ---------------------------------------------------------------- scoring
const STOP = new Set('a an the and or but if then than that this these those to of in on at for with from by is are was were be been being it its as i we you they he she my our your their not no do does did so just very really can could should would will about into over under more most much many all any there here what when how why'.split(' '));

// Latin words plus CJK bigrams, so Chinese claims can corroborate each other.
function tokens(s) {
  const clean = s.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff\s]/g, ' ');
  const out = new Set();
  for (const w of clean.split(/\s+/)) {
    if (!w) continue;
    if (/^[a-z0-9]+$/.test(w)) {
      if (w.length > 2 && !STOP.has(w)) out.add(w);
    } else if (/[\u4e00-\u9fff]/.test(w)) {
      for (let i = 0; i + 2 <= w.length; i++) out.add(w.slice(i, i + 2));
    }
  }
  return out;
}

function specificity(text) {
  let s = 0;
  if (/\d/.test(text)) s += 0.4;
  if (/(\/|\$|`|--\w|\.(m?js|ts|json|md)\b)/.test(text)) s += 0.3;
  if (/(\d+\s?(ms|s|%|x|k|mb|gb|prs?)\b)/i.test(text)) s += 0.3;
  return Math.min(1, s);
}

function outcomeSignal(text) {
  const hits = text.match(/(works?|worked|failed|broke\w*|ships?|shipped|reduced|cut|saved|caught|prevents?|regression|from \d+ to \d+|实测|有效|失败|提升|降低|踩坑|坑)/gi);
  return Math.min(1, (hits ? hits.length : 0) / 2);
}

const recency = (iso, halfLifeDays = 180) =>
  Math.pow(0.5, Math.max(0, (Date.now() - new Date(iso).getTime()) / 86400000) / halfLifeDays);

const authorWeight = (author, reg) => reg?.authors?.[author]?.weight ?? 0.5;

function scoreAll(observations, reg) {
  const tok = new Map(observations.map((o) => [o.id, tokens(o.text)]));
  return observations.map((o) => {
    const supportAuthors = new Set();
    let bestSim = 0;
    const mine = tok.get(o.id);
    for (const x of observations) {
      if (x.id === o.id) continue;
      const theirs = tok.get(x.id);
      let shared = 0;
      for (const t of mine) if (theirs.has(t)) shared++;
      const sim = shared / (mine.size + theirs.size - shared || 1);
      if (sim > bestSim) bestSim = sim;
      if (sim >= 0.12 || shared >= 4) supportAuthors.add(x.author);
    }
    const corr = Math.min(1, supportAuthors.size / 2);
    const hasReach = o.likes + o.reposts > 0;
    // Missing reach is neutral: an unmeasured post is not an unpopular one.
    const reach = hasReach ? Math.min(1, Math.log10(1 + o.likes + 2 * o.reposts) / 4) : 0.3;
    const raw = 0.30 * corr + 0.22 * specificity(o.text) + 0.18 * authorWeight(o.author, reg)
      + 0.10 * reach + 0.12 * outcomeSignal(o.text) + 0.08 * recency(o.createdAt);
    const score = Math.round(raw * 100);
    const strength = score >= 62 && supportAuthors.size >= 1 ? 'strong' : score >= 38 ? 'moderate' : 'weak';
    return {
      ...o, score, strength,
      corroboration: supportAuthors.size,
      maxSimilarity: Number(bestSim.toFixed(2)),
      labels: { authority: authorWeight(o.author, reg), specificity: Number(specificity(o.text).toFixed(2)), reach: hasReach ? 'measured' : 'missing-neutral' },
      claim: extractClaim(o.text),
    };
  });
}

function extractClaim(text) {
  const sentences = text.split(/(?<=[.!?。！？])\s+/).map((s) => s.trim()).filter(Boolean);
  if (!sentences.length) return text.slice(0, 240);
  const scored = sentences.map((s) => ({
    s,
    v: (/\d/.test(s) ? 2 : 0) + (outcomeSignal(s) > 0 ? 2 : 0)
      + (/(should|must|never|always|instead|better|prefer|别|必须|应该)/i.test(s) ? 1 : 0)
      + Math.min(1, s.length / 160),
  }));
  scored.sort((a, b) => b.v - a.v);
  const best = scored[0].s;
  if (best.length <= 60 && sentences.length > 1) return sentences.slice(0, 2).join(' ').slice(0, 240);
  return best.slice(0, 240);
}

function registry() {
  if (!existsSync(SOURCES)) return { authors: {}, secondary: [] };
  try { return JSON.parse(readFileSync(SOURCES, 'utf8')); } catch { return { authors: {}, secondary: [] }; }
}

// ---------------------------------------------------------------- output
const fmtDate = (iso) => iso.slice(0, 10);

function report(ranked, topic, reg) {
  const strong = ranked.filter((r) => r.strength === 'strong').length;
  const L = [];
  L.push('# X evidence ledger', '');
  L.push(`Generated: ${new Date().toISOString()}  |  topic: \`${topic}\`  |  observations: ${ranked.length}  |  strong: ${strong}`, '');
  L.push('> Read before claiming a workflow is proven. Every row is a real public post.');
  L.push('> A `weak` claim needs a second independent source before it changes a playbook.', '');
  L.push('## Coverage limits', '');
  L.push('- Collection is **account timelines + individual posts**, not full-text X search. X closed anonymous search; an agent finds URLs with its own web search and pipes them through `fetch-url`.');
  L.push('- Deleted, protected, or out-of-window posts are absent. Absence is not evidence of absence.');
  L.push('- Reach is a proxy for exposure, not quality. It is weighted below specificity and corroboration.', '');
  L.push('## Ranked claims', '');
  L.push('| # | score | strength | claim | source | date | reach |');
  L.push('|---|---|---|---|---|---|---|');
  ranked.slice(0, 15).forEach((r, i) => {
    L.push(`| ${i + 1} | ${r.score} | ${r.strength} | ${r.claim.replace(/\|/g, '\\|')} | [@${r.author}](${r.url}) | ${fmtDate(r.createdAt)} | ♥${r.likes} · ⇄${r.reposts} |`);
  });
  L.push('');
  const strongRows = ranked.filter((x) => x.strength === 'strong').slice(0, 5);
  L.push('## What the strongest sources actually do', '');
  if (!strongRows.length) L.push('_No strong rows yet. Fetch more independent accounts that report a first-hand result._', '');
  for (const r of strongRows) {
    L.push(`### ${r.claim.slice(0, 90)}`, '');
    L.push(`- Source: [${r.id}](${r.url}) · @${r.author} · ${fmtDate(r.createdAt)} · score ${r.score} · corroborated by ${r.corroboration}`);
    L.push(`- Verbatim: "${r.text.slice(0, 400)}"`, '');
  }
  const secondary = reg?.secondary ?? [];
  if (secondary.length) {
    L.push('## Cross-source checks (not X)', '');
    L.push('| source | observed | facts |', '|---|---|---|');
    for (const s of secondary) {
      const facts = Object.entries(s.facts || {}).map(([k, v]) => `${k}=${v}`).join(', ').replace(/\|/g, '/');
      L.push(`| [${s.id}](${s.url}) | ${String(s.observedAt || '').slice(0, 10)} | ${facts} |`);
    }
    L.push('');
    for (const s of secondary) if (s.reading) L.push(`- **${s.id}**: ${s.reading}`);
    L.push('');
  }
  L.push('## Scoring', '');
  L.push('`score = 0.30·corroboration + 0.22·specificity + 0.18·authority + 0.10·reach + 0.12·outcome + 0.08·recency`', '');
  L.push('- corroboration: independent authors making the same point (token overlap ≥ 0.12 or ≥4 shared terms)');
  L.push('- specificity: numbers, commands, paths, before/after values');
  L.push('- authority: does the author ship the thing, or is it a reader');
  L.push('- reach: likes and reposts, log-scaled. **Missing counts score neutral (0.3), never zero**');
  L.push('- outcome: does the post report a result rather than an opinion');
  L.push('- recency: 180-day half-life', '');
  L.push('`strong` = score ≥ 62 **and** at least one independent corroborator. Everything else is a lead, not a finding.', '');
  return L.join('\n');
}

// ---------------------------------------------------------------- cli
const argv = process.argv.slice(2);
const cmd = argv[0];
const flag = (name, dflt = null) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : dflt;
};
const topicFilter = (list, topic) =>
  !topic ? list : list.filter((o) => o.text.toLowerCase().includes(topic.toLowerCase()) || (o.topic || '').toLowerCase() === topic.toLowerCase());

try {
  if (cmd === 'fetch-user' || cmd === 'user') {
    const handle = argv[1] || flag('handle');
    if (!handle) throw new Error('usage: fetch-user <handle> [--filter a,b] [--cached]');
    const filter = (flag('filter', '') || '').split(',').filter(Boolean);
    const res = fetchUser(handle, filter, { cached: argv.includes('--cached') });
    const all = append(res.observations);
    console.log(JSON.stringify({ handle, ...res, observations: undefined, stored: all.length }, null, 2));
  } else if (cmd === 'fetch-url' || cmd === 'url') {
    const url = argv[1] || flag('url');
    if (!url) throw new Error('usage: fetch-url <x-url|id>');
    const rec = fetchTweet(url);
    const all = append([rec]);
    console.log(JSON.stringify({ stored: all.length, id: rec.id, author: rec.author, likes: rec.likes }, null, 2));
  } else if (cmd === 'ingest') {
    const file = argv[1];
    if (!file || !existsSync(file)) throw new Error('usage: ingest <file.jsonl|file.json>');
    const raw = readFileSync(file, 'utf8').trim();
    const items = raw.startsWith('[') ? JSON.parse(raw) : raw.split('\n').filter(Boolean).map((l) => JSON.parse(l));
    const all = append(items);
    console.log(JSON.stringify({ ingested: items.length, stored: all.length }, null, 2));
  } else if (cmd === 'score') {
    const topic = flag('topic', '');
    const reg = registry();
    const ranked = scoreAll(topicFilter(loadObservations(), topic), reg).sort((a, b) => b.score - a.score);
    mkdirSync(DATA, { recursive: true });
    writeFileSync(join(DATA, 'ranked.json'), JSON.stringify({ topic, generatedAt: new Date().toISOString(), ranked }, null, 2));
    console.log(JSON.stringify({ topic, n: ranked.length, strong: ranked.filter((r) => r.strength === 'strong').length, top: ranked.slice(0, 5).map((r) => ({ score: r.score, author: r.author, claim: r.claim })) }, null, 2));
  } else if (cmd === 'report') {
    // Default to the full ledger: topic filtering silently hides rows, and a
    // ledger that hides rows reads as "nothing else was said".
    const topic = flag('topic', '');
    const reg = registry();
    const ranked = scoreAll(topicFilter(loadObservations(), topic), reg).sort((a, b) => b.score - a.score);
    if (!ranked.length) throw new Error(`no observations for topic "${topic}". Run fetch-user/fetch-url/ingest first.`);
    mkdirSync(join(ROOT, 'references', 'evidence'), { recursive: true });
    const out = join(ROOT, 'references', 'evidence', 'x-' + (topic ? topic.replace(/[^a-z0-9-]/gi, '-').toLowerCase() : 'all') + '.md');
    writeFileSync(out, report(ranked, topic, reg));
    console.log(JSON.stringify({ wrote: out, rows: ranked.length, strong: ranked.filter((r) => r.strength === 'strong').length }, null, 2));
  } else if (cmd === 'best') {
    const topic = flag('topic', 'pstack');
    const n = Number(flag('n', 5));
    const ranked = scoreAll(topicFilter(loadObservations(), topic), registry()).sort((a, b) => b.score - a.score);
    if (!ranked.length) throw new Error(`no observations for topic "${topic}"`);
    for (const r of ranked.slice(0, n)) console.log(`[${r.score} ${r.strength}] @${r.author} ${fmtDate(r.createdAt)} — ${r.claim}\n    ${r.url}`);
  } else if (cmd === 'stats') {
    const all = loadObservations();
    const byAuthor = {};
    for (const o of all) byAuthor[o.author] = (byAuthor[o.author] || 0) + 1;
    console.log(JSON.stringify({ total: all.length, authors: byAuthor }, null, 2));
  } else {
    console.log(`X evidence pipeline

  fetch-user <handle> [--filter a,b] [--cached]  pull a public account timeline
  fetch-url <x-url|id>                          pull one public post
  ingest <file.jsonl>                           import posts collected elsewhere
  score [--topic t]                             rank stored observations
  report [--topic t]                            write references/evidence/x-<topic>.md
  best [--topic t] [--n 5]                      print the top claims
  stats                                         stored counts by author

Env: X_PROXY=http://127.0.0.1:7897 to route through a proxy.
Data: data/observations.jsonl (deduped by post id)`);
  }
} catch (e) {
  console.error(`error: ${e.message}`);
  process.exit(1);
}
