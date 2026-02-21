import { useState, useEffect, useRef } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import TypeWriter from './TypeWriter';
import VoiceNarration from './VoiceNarration';

export default function Story() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [chapter, setChapter] = useState(location.state || null);
  const [chapterIndex, setChapterIndex] = useState(location.state?.chapter ?? 0);
  const [textDone, setTextDone] = useState(false);
  const [choiceMade, setChoiceMade] = useState(null);
  const [loading, setLoading] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [history, setHistory] = useState([]);
  const topRef = useRef(null);

  useEffect(() => {
    if (!chapter && id) {
      // Load from API if navigated directly
      fetch(`/api/story/${id}`)
        .then(r => r.json())
        .then(data => {
          const last = data.chapters[data.chapters.length - 1];
          setChapter({ ...last, id: data.id });
          setChapterIndex(last.index);
          setHistory(data.chapters.slice(0, -1));
        });
    }
  }, []);

  async function handleChoice(choice) {
    if (choiceMade || loading) return;
    setChoiceMade(choice);
    setLoading(true);

    try {
      const res = await fetch('/api/continue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, choice, chapterIndex }),
      });
      const data = await res.json();

      if (data.concluded) {
        navigate(`/end/${id}`, { state: { lastChapter: data, choice } });
        return;
      }

      setHistory(prev => [...prev, { ...chapter, choiceMade: choice }]);
      setChapter(data);
      setChapterIndex(data.chapter);
      setTextDone(false);
      setChoiceMade(null);
      setImgLoaded(false);
      topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (err) {
      console.error(err);
      setChoiceMade(null);
    } finally {
      setLoading(false);
    }
  }

  if (!chapter) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-amber-glow animate-pulse font-display text-2xl">
          Opening the tome...
        </div>
      </div>
    );
  }

  const progressSteps = 4; // 0,1,2 + conclusion
  const progressPct = ((chapterIndex) / (progressSteps - 1)) * 100;

  return (
    <div className="min-h-screen px-4 py-10 relative" ref={topRef}>
      {/* Atmospheric background */}
      <div className="fixed inset-0 pointer-events-none"
           style={{ background: 'radial-gradient(ellipse at 50% 0%, #1c1409 0%, #0a0805 60%)' }} />

      <div className="relative z-10 max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8 animate-fade-in">
          <button onClick={() => navigate('/')}
            className="text-parchment/30 hover:text-amber-glow font-mono text-sm tracking-wider transition-colors">
            ← New Story
          </button>
          <div className="chapter-badge">Chapter {chapterIndex + 1}</div>
          <div className="text-parchment/20 font-mono text-xs">{id.slice(0, 8)}</div>
        </div>

        {/* Progress bar */}
        <div className="mb-8">
          <div className="flex justify-between chapter-badge mb-2">
            <span>Progress</span>
            <span>{Math.round(progressPct)}%</span>
          </div>
          <div className="h-0.5 bg-parchment/10 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-amber-deep to-amber-glow rounded-full transition-all duration-1000"
                 style={{ width: `${progressPct}%` }} />
          </div>
        </div>

        {/* Scene Image */}
        <div className="scene-image mb-6 animate-fade-in" style={{ animationDelay: '0.2s' }}>
          <img
            src={chapter.image}
            alt="Scene illustration"
            onLoad={() => setImgLoaded(true)}
            className={`transition-opacity duration-700 ${imgLoaded ? 'opacity-100' : 'opacity-0'}`}
          />
          {!imgLoaded && (
            <div className="absolute inset-0 loading-shimmer flex items-center justify-center">
              <span className="text-amber-glow/40 font-mono text-sm">Rendering scene...</span>
            </div>
          )}
        </div>

        {/* Story Panel */}
        <div className="ink-paper rounded p-8 mb-6 animate-slide-up" style={{ animationDelay: '0.3s' }}>
          <div className="flex items-center justify-between mb-6">
            <div className="ornament flex-1 mr-4">
              <span className="text-amber-glow/40">✦</span>
            </div>
            <VoiceNarration text={chapter.text} />
          </div>

          <TypeWriter
            text={chapter.text}
            speed={20}
            onDone={() => setTextDone(true)}
          />
        </div>

        {/* Choices */}
        {textDone && !loading && (
          <div className="space-y-3 animate-slide-up">
            <div className="chapter-badge mb-4 text-center">— What happens next? —</div>
            {chapter.choices.map((choice, i) => (
              <button
                key={i}
                onClick={() => handleChoice(choice)}
                disabled={!!choiceMade}
                className={`
                  choice-btn w-full
                  ${choiceMade === choice ? 'border-amber-glow bg-amber-glow/10 text-amber-glow' : ''}
                  ${choiceMade && choiceMade !== choice ? 'opacity-30 cursor-not-allowed' : ''}
                `}
              >
                <span className="text-amber-glow/60 mr-3 font-mono text-sm">
                  {String.fromCharCode(65 + i)}.
                </span>
                {choice}
              </button>
            ))}
          </div>
        )}

        {/* Loading state */}
        {loading && (
          <div className="ink-paper rounded p-8 animate-pulse">
            <div className="flex items-center gap-4 text-amber-glow">
              <span className="text-2xl animate-flicker">📜</span>
              <div>
                <div className="font-display font-bold">The story unfolds...</div>
                <div className="text-parchment/50 font-body text-sm">Weaving the next chapter</div>
              </div>
            </div>
            <div className="mt-4 space-y-2">
              {[90, 75, 60, 80].map((w, i) => (
                <div key={i} className="h-3 bg-parchment/5 rounded loading-shimmer" style={{ width: `${w}%` }} />
              ))}
            </div>
          </div>
        )}

        {/* Previous chapter recap */}
        {history.length > 0 && (
          <details className="mt-10 group">
            <summary className="chapter-badge cursor-pointer hover:text-amber-glow transition-colors list-none flex items-center gap-2">
              <span className="group-open:rotate-90 transition-transform inline-block">▶</span>
              Story so far ({history.length} chapter{history.length > 1 ? 's' : ''})
            </summary>
            <div className="mt-4 space-y-4 pl-4 border-l border-parchment/10">
              {history.map((ch, i) => (
                <div key={i} className="text-parchment/50 font-body text-sm">
                  <div className="chapter-badge mb-1">Chapter {i + 1}</div>
                  <p className="line-clamp-3">{ch.text}</p>
                  {ch.choiceMade && (
                    <p className="text-amber-glow/50 mt-1 text-xs font-mono">
                      → Chose: "{ch.choiceMade}"
                    </p>
                  )}
                </div>
              ))}
            </div>
          </details>
        )}
      </div>
    </div>
  );
}
