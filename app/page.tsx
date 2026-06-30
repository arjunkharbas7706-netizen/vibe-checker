'use client';

import { useState, useEffect, useRef, FormEvent } from 'react';

type Phase = 'idle' | 'loading' | 'results' | 'error';

interface Competitor {
  name: string;
  desc: string;
  url: string;
}

interface Results {
  score: number;
  label: string;
  competitors: Competitor[];
  differentiation: { text: string }[];
}

const EXAMPLES = [
  { label: 'voice notes → to-do lists',    query: 'an app that turns voice notes into to-do lists' },
  { label: 'AI coach for busy parents',     query: 'AI fitness coach for busy parents' },
  { label: 'vintage furniture marketplace', query: 'a marketplace for vintage furniture' },
];

const COMPETITORS_PREVIEW = 5;

export default function Home() {
  const [phase, setPhase]                       = useState<Phase>('idle');
  const [inputValue, setInputValue]             = useState('');
  const [query, setQuery]                       = useState('');
  const [results, setResults]                   = useState<Results | null>(null);
  const [displayedScore, setDisplayedScore]     = useState(0);
  const [scoreAnimated, setScoreAnimated]       = useState(false);
  const [showAllCompetitors, setShowAllCompetitors] = useState(false);
  const scoreTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  const animateScore = (target: number) => {
    if (scoreTimer.current) clearInterval(scoreTimer.current);
    const steps = 36;
    const interval = Math.round(750 / steps);
    let step = 0;
    scoreTimer.current = setInterval(() => {
      step++;
      const t     = step / steps;
      const eased = 1 - Math.pow(1 - t, 3);
      const done  = step >= steps;
      setDisplayedScore(done ? target : Math.round(eased * target));
      if (done && scoreTimer.current) clearInterval(scoreTimer.current);
    }, interval);
  };

  useEffect(() => {
    if (phase === 'results' && results) {
      requestAnimationFrame(() => requestAnimationFrame(() => setScoreAnimated(true)));
      animateScore(results.score);
    }
  }, [phase, results]);

  useEffect(() => () => { if (scoreTimer.current) clearInterval(scoreTimer.current); }, []);

  const runSearch = async (q: string) => {
    if (scoreTimer.current) clearInterval(scoreTimer.current);
    setPhase('loading');
    setQuery(q);
    setInputValue(q);
    setResults(null);
    setDisplayedScore(0);
    setScoreAnimated(false);
    setShowAllCompetitors(false);

    try {
      const res = await fetch('/api/check-idea', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: Results = await res.json();
      setResults(data);
      setPhase('results');
    } catch (err) {
      console.error(err);
      setPhase('error');
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (phase === 'loading') return;
    const q = inputValue.trim();
    if (q) runSearch(q);
  };

  const resetToIdle = () => {
    if (scoreTimer.current) clearInterval(scoreTimer.current);
    setPhase('idle');
    setInputValue('');
    setQuery('');
    setResults(null);
    setDisplayedScore(0);
    setScoreAnimated(false);
    setShowAllCompetitors(false);
  };

  const showHeader = phase !== 'idle';

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#EDECEA' }}>

      {/* ── HEADER ── */}
      {showHeader && (
        <header style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '20px clamp(20px,4vw,40px)', borderBottom: '1px solid rgba(0,0,0,.07)' }}>
          <form onSubmit={handleSubmit} style={{ flex: 1, maxWidth: 500, margin: '0 auto', display: 'flex', height: 40, alignItems: 'center', background: '#FFFFFF', borderRadius: 9999, overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,.08)' }}>
            <input
              type="text"
              value={inputValue}
              onChange={e => setInputValue(e.target.value)}
              style={{ flex: 1, padding: '0 18px', fontSize: 14, fontFamily: 'inherit', border: 'none', background: 'transparent', color: '#111111', height: '100%' }}
              placeholder="Try a different idea…"
            />
            <button type="submit" style={{ flexShrink: 0, margin: 4, padding: '0 16px', height: 32, background: '#111111', color: '#FFFFFF', border: 'none', borderRadius: 9999, fontSize: 12, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer', letterSpacing: '0.01em' }}>
              Check
            </button>
          </form>
        </header>
      )}

      {/* ── MAIN ── */}
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: phase === 'idle' ? 'center' : 'flex-start', padding: '0 clamp(16px,4vw,24px)' }}>

        {/* IDLE */}
        {phase === 'idle' && (
          <div style={{ width: '100%', maxWidth: 620, textAlign: 'center', padding: 'clamp(72px,14vh,140px) 0 56px' }}>
            <h1 style={{ fontSize: 'clamp(36px,5.5vw,54px)', fontWeight: 700, letterSpacing: '-0.035em', color: '#111111', lineHeight: 1.08, marginBottom: 16 }}>
              Is your idea<br />actually unique?
            </h1>
            <p style={{ fontSize: 'clamp(15px,2.2vw,17px)', color: '#7C7872', marginBottom: 40, lineHeight: 1.55, letterSpacing: '-0.005em' }}>
              Type your startup idea. We&apos;ll find your competitors.
            </p>

            <form onSubmit={handleSubmit} style={{ marginBottom: 22 }}>
              <div style={{ display: 'flex', alignItems: 'center', height: 64, background: '#FFFFFF', borderRadius: 9999, boxShadow: '0 2px 12px rgba(0,0,0,.09), 0 1px 3px rgba(0,0,0,.06)', overflow: 'hidden' }}>
                <input
                  type="text"
                  value={inputValue}
                  onChange={e => setInputValue(e.target.value)}
                  autoFocus
                  style={{ flex: 1, padding: '0 26px', fontSize: 15, fontFamily: 'inherit', border: 'none', background: 'transparent', color: '#111111', height: '100%' }}
                  placeholder="e.g. an app that turns voice notes into to-do lists"
                />
                <button type="submit" style={{ flexShrink: 0, margin: 8, padding: '0 clamp(16px,3vw,26px)', height: 48, background: '#2563EB', color: '#FFFFFF', border: 'none', borderRadius: 9999, fontSize: 14, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer', whiteSpace: 'nowrap', letterSpacing: '-0.01em' }}>
                  Check →
                </button>
              </div>
            </form>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center', alignItems: 'center' }}>
              <span style={{ fontSize: 11, color: '#C4BFB9', letterSpacing: '0.06em', textTransform: 'uppercase', marginRight: 4 }}>Try</span>
              {EXAMPLES.map(ex => (
                <button key={ex.label} onClick={() => runSearch(ex.query)} style={{ padding: '7px 15px', fontSize: 12, fontFamily: 'inherit', color: '#7C7872', background: 'rgba(255,255,255,0.7)', border: '1px solid rgba(0,0,0,.1)', borderRadius: 9999, cursor: 'pointer', whiteSpace: 'nowrap', letterSpacing: '-0.005em' }}>
                  {ex.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* LOADING */}
        {phase === 'loading' && (
          <div style={{ width: '100%', maxWidth: 680, padding: 'clamp(40px,8vh,64px) 0 80px' }}>
            <p style={{ textAlign: 'center', fontSize: 11, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#A8A49F', marginBottom: 32 }}>Scanning the market…</p>
            <div style={{ background: '#FFFFFF', borderRadius: 20, padding: 'clamp(24px,5vw,40px)', boxShadow: '0 2px 16px rgba(0,0,0,.06)' }}>
              <div style={{ display: 'flex', gap: 24, alignItems: 'center', paddingBottom: 28, marginBottom: 28, borderBottom: '1px solid #F3F2F0' }}>
                <div style={{ width: 72, height: 72, borderRadius: 12, background: '#EDECEA', flexShrink: 0, animation: 'skeletonPulse 1.5s ease-in-out infinite' }} />
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ height: 20, width: '48%', borderRadius: 6, background: '#EDECEA', animation: 'skeletonPulse 1.5s ease-in-out infinite' }} />
                  <div style={{ height: 14, width: '34%', borderRadius: 6, background: '#EDECEA', animation: 'skeletonPulse 1.5s ease-in-out 0.2s infinite' }} />
                </div>
              </div>
              {[1, 2, 3, 4, 5].map(i => (
                <div key={i} style={{ display: 'flex', gap: 14, padding: '12px 0', borderBottom: '1px solid #F7F6F4' }}>
                  <div style={{ width: 88, height: 13, borderRadius: 4, background: '#EDECEA', flexShrink: 0, animation: 'skeletonPulse 1.5s ease-in-out infinite' }} />
                  <div style={{ flex: 1, height: 13, borderRadius: 4, background: '#EDECEA', animation: 'skeletonPulse 1.5s ease-in-out 0.15s infinite' }} />
                  <div style={{ width: 14, height: 13, borderRadius: 4, background: '#EDECEA', flexShrink: 0, animation: 'skeletonPulse 1.5s ease-in-out 0.3s infinite' }} />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ERROR */}
        {phase === 'error' && (
          <div style={{ width: '100%', maxWidth: 680, padding: 'clamp(40px,8vh,64px) 0 80px', textAlign: 'center' }}>
            <p style={{ fontSize: 14, color: '#7C7872', marginBottom: 16 }}>Something went wrong. Please try again.</p>
            <button onClick={resetToIdle} style={{ background: 'none', border: 'none', fontFamily: 'inherit', fontSize: 13, color: '#2563EB', cursor: 'pointer' }}>← Start over</button>
          </div>
        )}

        {/* RESULTS */}
        {phase === 'results' && results && (
          <div style={{ width: '100%', maxWidth: 680, padding: 'clamp(32px,6vh,48px) 0 80px', animation: 'fadeUp 0.35s ease-out both' }}>
            <p style={{ textAlign: 'center', fontSize: 12, color: '#A8A49F', marginBottom: 24, letterSpacing: '-0.005em' }}>
              Results for <em style={{ color: '#7C7872' }}>&ldquo;{query}&rdquo;</em>
            </p>

            <div style={{ background: '#FFFFFF', borderRadius: 20, overflow: 'hidden', boxShadow: '0 2px 20px rgba(0,0,0,.07), 0 1px 4px rgba(0,0,0,.04)' }}>

              {/* Score */}
              <div style={{ padding: 'clamp(24px,5vw,40px)', borderBottom: '1px solid #F3F2F0' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'clamp(16px,4vw,32px)', flexWrap: 'wrap' }}>
                  <div style={{ flexShrink: 0, textAlign: 'center', minWidth: 80 }}>
                    <div style={{ fontSize: 'clamp(56px,8vw,82px)', fontWeight: 700, lineHeight: 1, letterSpacing: '-0.06em', color: '#2563EB', fontVariantNumeric: 'tabular-nums' }}>{displayedScore}</div>
                    <div style={{ fontSize: 12, color: '#B0ACA6', marginTop: 4, letterSpacing: '0.02em' }}>/ 100</div>
                  </div>
                  <div style={{ flex: 1, minWidth: 180 }}>
                    <div style={{ fontSize: 'clamp(15px,2.5vw,20px)', fontWeight: 600, color: '#111111', letterSpacing: '-0.025em', marginBottom: 8 }}>{results.label}</div>
                    <div style={{ fontSize: 14, color: '#7C7872', lineHeight: 1.55 }}>
                      We found <span style={{ color: '#111111', fontWeight: 500 }}>{results.competitors.length} similar products</span> already in this space.
                    </div>
                  </div>
                </div>
                <div style={{ marginTop: 24, height: 3, background: '#EDECEA', borderRadius: 9999, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: scoreAnimated ? `${results.score}%` : '0%', background: '#2563EB', borderRadius: 9999, transition: 'width 0.9s cubic-bezier(0.4,0,0.2,1)' }} />
                </div>
              </div>

              {/* Similar products */}
              <div style={{ padding: 'clamp(20px,4vw,32px) clamp(24px,5vw,40px)', borderBottom: '1px solid #F3F2F0' }}>
                <h3 style={{ fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.11em', color: '#B0ACA6', marginBottom: 18 }}>Similar products</h3>
                {(showAllCompetitors ? results.competitors : results.competitors.slice(0, COMPETITORS_PREVIEW)).map((c, i, arr) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'baseline', gap: 12, padding: '11px 0', borderBottom: i < arr.length - 1 ? '1px solid #F7F6F4' : 'none', flexWrap: 'wrap' }}>
                    <div style={{ minWidth: 100, fontSize: 13, fontWeight: 600, color: '#111111', flexShrink: 0, letterSpacing: '-0.01em' }}>{c.name}</div>
                    <div style={{ flex: 1, minWidth: 140, fontSize: 13, color: '#7C7872', lineHeight: 1.45 }}>{c.desc}</div>
                    <a href={c.url} target="_blank" rel="noopener noreferrer" style={{ flexShrink: 0, fontSize: 11, color: '#2563EB', letterSpacing: '0.02em' }}>↗</a>
                  </div>
                ))}
                {results.competitors.length > COMPETITORS_PREVIEW && (
                  <button onClick={() => setShowAllCompetitors(v => !v)} style={{ marginTop: 14, width: '100%', padding: '10px 0', background: '#F7F6F4', border: 'none', borderRadius: 8, fontSize: 12, fontWeight: 500, color: '#7C7872', fontFamily: 'inherit', cursor: 'pointer', letterSpacing: '-0.005em' }}>
                    {showAllCompetitors ? '↑ Show less' : `Show ${results.competitors.length - COMPETITORS_PREVIEW} more competitors ↓`}
                  </button>
                )}
              </div>

              {/* How to stand out */}
              {results.differentiation.length > 0 && (
                <div style={{ padding: 'clamp(20px,4vw,32px) clamp(24px,5vw,40px)' }}>
                  <h3 style={{ fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.11em', color: '#B0ACA6', marginBottom: 18 }}>How to stand out</h3>
                  {results.differentiation.map((tip, i) => (
                    <div key={i} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', marginBottom: i < results.differentiation.length - 1 ? 14 : 0 }}>
                      <div style={{ flexShrink: 0, width: 18, height: 18, borderRadius: '50%', background: '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center', marginTop: 2 }}>
                        <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#2563EB' }} />
                      </div>
                      <p style={{ margin: 0, fontSize: 14, color: '#3D3A36', lineHeight: 1.65, letterSpacing: '-0.005em' }}>{tip.text}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <p style={{ textAlign: 'center', marginTop: 28, fontSize: 12, color: '#A8A49F' }}>
              Not the right fit?{' '}
              <button onClick={resetToIdle} style={{ background: 'none', border: 'none', fontFamily: 'inherit', fontSize: 12, color: '#2563EB', cursor: 'pointer', padding: '0 0 0 4px', letterSpacing: '-0.005em' }}>
                Try a different idea →
              </button>
            </p>
          </div>
        )}
      </main>

      {/* ── FOOTER ── */}
      <footer style={{ padding: '20px clamp(20px,4vw,40px)', display: 'flex', justifyContent: 'center', gap: 24, borderTop: '1px solid rgba(0,0,0,.07)' }}>
        <a href="#" style={{ fontSize: 11, color: '#A8A49F', letterSpacing: '0.02em' }}>About</a>
        <a href="#" style={{ fontSize: 11, color: '#A8A49F', letterSpacing: '0.02em' }}>Privacy</a>
      </footer>
    </div>
  );
}
