import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const GENRES = [
  { id: 'fantasy', label: 'Fantasy', icon: '🏰', desc: 'Magic & mythical realms' },
  { id: 'scifi', label: 'Sci-Fi', icon: '🚀', desc: 'Stars & technology' },
  { id: 'mystery', label: 'Mystery', icon: '🔍', desc: 'Secrets & intrigue' },
  { id: 'horror', label: 'Horror', icon: '🕯️', desc: 'Dread & darkness' },
  { id: 'romance', label: 'Romance', icon: '🌹', desc: 'Love & longing' },
  { id: 'adventure', label: 'Adventure', icon: '🗺️', desc: 'Danger & discovery' },
];

export default function Home() {
  const navigate = useNavigate();
  const [genre, setGenre] = useState('');
  const [characters, setCharacters] = useState('');
  const [setting, setSetting] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleStart(e) {
    e.preventDefault();
    if (!genre) { setError('Please choose a genre to begin your tale.'); return; }
    if (!characters.trim()) { setError('Who will brave this story? Add at least one character.'); return; }
    if (!setting.trim()) { setError('Every tale needs a world. Describe your setting.'); return; }

    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ genre, characters, setting }),
      });
      if (!res.ok) throw new Error('Failed to begin story');
      const data = await res.json();
      navigate(`/story/${data.id}`, { state: data });
    } catch (err) {
      setError('The quill has run dry. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-16 relative overflow-hidden">
      {/* Atmospheric background */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute inset-0 bg-gradient-radial from-[#1c1409] via-[#0a0805] to-[#050302]" 
             style={{ background: 'radial-gradient(ellipse at 50% 30%, #1c1409 0%, #0a0805 50%, #050302 100%)' }} />
        {/* Floating particles */}
        {[...Array(12)].map((_, i) => (
          <div key={i} className="absolute rounded-full animate-pulse"
            style={{
              width: `${Math.random() * 3 + 1}px`,
              height: `${Math.random() * 3 + 1}px`,
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              background: 'rgba(245,158,11,0.4)',
              animationDelay: `${Math.random() * 3}s`,
              animationDuration: `${2 + Math.random() * 3}s`,
            }}
          />
        ))}
      </div>

      <div className="relative z-10 w-full max-w-2xl animate-fade-in">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="text-amber-glow text-5xl mb-4 animate-flicker">📖</div>
          <h1 className="font-display text-5xl md:text-6xl font-black text-parchment leading-tight mb-3"
              style={{ textShadow: '0 0 40px rgba(245,158,11,0.3)' }}>
            The Story<br />
            <span className="italic text-amber-glow">Weaver</span>
          </h1>
          <div className="ornament my-4">
            <span>✦</span>
          </div>
          <p className="font-body text-parchment-dark text-lg opacity-80 max-w-md mx-auto">
            Craft a tale unlike any other. Your choices shape the fate of worlds.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleStart} className="ink-paper rounded p-8 space-y-8 relative z-10">
          {/* Genre Grid */}
          <div>
            <label className="chapter-badge block mb-4">— Choose Your Genre —</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {GENRES.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGenre(g.id)}
                  className={`
                    relative p-4 rounded text-left transition-all duration-300 border
                    ${genre === g.id
                      ? 'border-amber-glow bg-amber-glow/10 shadow-[0_0_20px_rgba(245,158,11,0.2)]'
                      : 'border-parchment/10 hover:border-amber-glow/40 hover:bg-parchment/5'
                    }
                  `}
                >
                  <div className="text-2xl mb-1">{g.icon}</div>
                  <div className="font-display font-bold text-parchment text-sm">{g.label}</div>
                  <div className="text-parchment-dark/60 text-xs font-body">{g.desc}</div>
                  {genre === g.id && (
                    <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-amber-glow animate-pulse" />
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Characters */}
          <div>
            <label className="chapter-badge block mb-3">— Characters —</label>
            <input
              type="text"
              value={characters}
              onChange={(e) => setCharacters(e.target.value)}
              placeholder="e.g. a weary knight, a cunning sorceress, and their loyal wolf..."
              className="w-full bg-transparent border border-parchment/15 rounded px-4 py-3
                         font-body text-parchment placeholder-parchment/30 
                         focus:outline-none focus:border-amber-glow/60 focus:shadow-[0_0_12px_rgba(245,158,11,0.15)]
                         transition-all duration-300"
            />
          </div>

          {/* Setting */}
          <div>
            <label className="chapter-badge block mb-3">— Setting —</label>
            <input
              type="text"
              value={setting}
              onChange={(e) => setSetting(e.target.value)}
              placeholder="e.g. the crumbling towers of a fog-shrouded city at the edge of time..."
              className="w-full bg-transparent border border-parchment/15 rounded px-4 py-3
                         font-body text-parchment placeholder-parchment/30 
                         focus:outline-none focus:border-amber-glow/60 focus:shadow-[0_0_12px_rgba(245,158,11,0.15)]
                         transition-all duration-300"
            />
          </div>

          {/* Error */}
          {error && (
            <div className="border border-red-800/50 bg-red-950/30 rounded px-4 py-3 text-red-300 font-body text-sm">
              {error}
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className={`
              w-full py-4 rounded font-display font-bold text-lg tracking-wide
              transition-all duration-300 relative overflow-hidden
              ${loading
                ? 'bg-amber-deep/30 text-parchment/50 cursor-not-allowed'
                : 'bg-gradient-to-r from-amber-deep to-amber-warm text-ink-950 hover:from-amber-warm hover:to-amber-glow hover:shadow-[0_0_30px_rgba(245,158,11,0.4)] active:scale-[0.99]'
              }
            `}
          >
            {loading ? (
              <span className="flex items-center justify-center gap-3">
                <span className="inline-block w-5 h-5 border-2 border-parchment/30 border-t-parchment rounded-full animate-spin" />
                Summoning your tale...
              </span>
            ) : (
              'Begin the Story ✦'
            )}
          </button>
        </form>

        <p className="text-center text-parchment/30 font-body text-sm mt-8">
          Each story is uniquely generated · Powered by AI narration
        </p>
      </div>
    </div>
  );
}
