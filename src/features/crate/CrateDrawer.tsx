import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Download,
  Plus,
  Save,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import { exportPatternToWav } from '../../audio/exportWav.ts';
import type { PatternState } from '../../domain/beat.ts';
import { RHYME_FAMILIES } from '../../domain/hinglish/dictionary.ts';
import type { RhymeWord, WordLang, WordTheme } from '../../domain/hinglish/schema.ts';
import { encodePatternToHash } from '../../domain/shareCodec.ts';
import type { SavedBeat } from '../../services/crateStorage.ts';

interface CrateDrawerProps {
  open: boolean;
  pattern: PatternState;
  savedBeats: SavedBeat[];
  customWords: RhymeWord[];
  onClose: () => void;
  onSaveBeat: (name: string) => void;
  onLoadBeat: (beat: SavedBeat) => void;
  onDeleteBeat: (id: string) => void;
  onAddCustomWord: (word: Omit<RhymeWord, 'id' | 'isCustom'>) => void;
  onRemoveCustomWord: (id: string) => void;
}

export function CrateDrawer({
  open,
  pattern,
  savedBeats,
  customWords,
  onClose,
  onSaveBeat,
  onLoadBeat,
  onDeleteBeat,
  onAddCustomWord,
  onRemoveCustomWord,
}: CrateDrawerProps) {
  const [beatName, setBeatName] = useState(pattern.name);
  const [shareCopied, setShareCopied] = useState(false);

  const nameInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setBeatName(pattern.name);
  }, [pattern.name, open]);

  // Escape-to-close, body scroll-lock, and clean focus when Crate opens
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    const focusTimer = window.setTimeout(() => nameInputRef.current?.focus(), 20);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      window.clearTimeout(focusTimer);
    };
  }, [open, onClose]);
  const [exporting, setExporting] = useState(false);
  const [exportLoops, setExportLoops] = useState(2);

  // Custom Hinglish word form
  const [newWord, setNewWord] = useState('');
  const [newMeaning, setNewMeaning] = useState('');
  const [newDeva, setNewDeva] = useState('');
  const [newFamily, setNewFamily] = useState('AAR');
  const [newLang, setNewLang] = useState<WordLang>('slang');
  const [newSyllables, setNewSyllables] = useState(2);

  if (!open) return null;

  const handleShare = async () => {
    const hash = encodePatternToHash(pattern);
    const url = `${window.location.origin}${window.location.pathname}#${hash}`;
    window.history.replaceState(null, '', `#${hash}`);
    try {
      await navigator.clipboard.writeText(url);
      setShareCopied(true);
      window.setTimeout(() => setShareCopied(false), 2200);
    } catch {
      // Clipboard fallback
      window.prompt('Copy your beat link:', url);
    }
  };

  const handleExportWav = async () => {
    setExporting(true);
    try {
      const blob = await exportPatternToWav(pattern, exportLoops);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const slug = pattern.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'musings-beat';
      a.download = `${slug}-${pattern.bpm}bpm.wav`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    } finally {
      setExporting(false);
    }
  };

  const submitWord = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newWord.trim();
    if (!cleaned) return;
    onAddCustomWord({
      word: cleaned,
      devanagari: newDeva.trim() || undefined,
      meaning: newMeaning.trim() || undefined,
      syllables: newSyllables,
      stress: cleaned.toUpperCase(),
      lang: newLang,
      rhymeKey: newFamily,
      rhymeTier: newLang === 'slang' ? 'slang' : 'exact',
      themes: ['street', 'desi'] as WordTheme[],
      clean: true,
    });
    setNewWord('');
    setNewMeaning('');
    setNewDeva('');
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 60,
        background: 'rgba(10, 9, 8, 0.78)',
        display: 'flex',
        justifyContent: 'flex-end',
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Beat Crate, Share, Export and Custom Dictionary"
      onClick={onClose}
    >
      <div
        className="deck"
        style={{
          width: 'min(480px, 100vw)',
          height: '100dvh',
          borderRadius: 0,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 700 }}>
              Beat Crate &amp; Export
            </div>
            <div className="hw-label">All saved locally · Zero account required</div>
          </div>
          <button
            type="button"
            className="hw-btn hw-btn-sm tactile-btn"
            onClick={onClose}
            aria-label="Close drawer"
          >
            <X size={15} />
          </button>
        </div>

        {/* Save Current Beat */}
        <div className="well" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <span className="hw-label">Save Current Sketch</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              ref={nameInputRef}
              type="text"
              className="hw-input"
              style={{ flex: 1 }}
              value={beatName}
              placeholder="e.g. Late Night Dilli Loop"
              onChange={(e) => setBeatName(e.target.value)}
            />
            <button
              type="button"
              className="hw-btn hw-btn-primary tactile-btn"
              onClick={() => onSaveBeat(beatName)}
            >
              <Save size={14} />
              <span>Save</span>
            </button>
          </div>
        </div>

        {/* Share URL & WAV Render */}
        <div className="well" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <span className="hw-label">Share &amp; Render Studio Audio</span>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`hw-btn tactile-btn ${shareCopied ? 'is-mint' : ''}`}
              onClick={handleShare}
            >
              {shareCopied ? <Check size={14} /> : <Share2 size={14} />}
              <span>{shareCopied ? 'Link Copied!' : 'Copy Share Link'}</span>
            </button>

            <select
              className="hw-select"
              value={exportLoops}
              aria-label="Export loop count"
              onChange={(e) => setExportLoops(Number(e.target.value))}
            >
              <option value={1}>{pattern.bars} bars</option>
              <option value={2}>{pattern.bars * 2} bars</option>
              <option value={4}>{pattern.bars * 4} bars</option>
            </select>

            <button
              type="button"
              className="hw-btn hw-btn-primary tactile-btn"
              onClick={handleExportWav}
              disabled={exporting}
            >
              <Download size={14} />
              <span>{exporting ? 'Rendering...' : 'Export WAV'}</span>
            </button>
          </div>
          <p style={{ margin: 0, fontSize: 11, color: 'var(--ink-muted)' }}>
            Renders a crisp 16-bit 44.1 kHz stereo WAV including swing, saturation, compression, reverb, and your piano loop.
          </p>
        </div>

        {/* Saved Crate List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <span className="hw-label">Saved Beats ({savedBeats.length})</span>
          {savedBeats.length === 0 ? (
            <div className="well" style={{ padding: 14, fontSize: 12, color: 'var(--ink-muted)' }}>
              Your crate is empty. Save your first beat sketch above!
            </div>
          ) : (
            savedBeats.map((beat) => (
              <div
                key={beat.id}
                className="well"
                style={{
                  padding: '10px 12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {beat.name}
                  </div>
                  <div className="hw-label">
                    {beat.pattern.bpm} BPM · {beat.pattern.bars} bars · {beat.pattern.pianoEvents.length} notes
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="hw-btn hw-btn-sm tactile-btn"
                    onClick={() => {
                      onLoadBeat(beat);
                      onClose();
                    }}
                  >
                    Load
                  </button>
                  <button
                    type="button"
                    className="hw-btn hw-btn-sm tactile-btn"
                    onClick={() => onDeleteBeat(beat.id)}
                    aria-label={`Delete ${beat.name}`}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Custom Hinglish Word Notebook */}
        <div className="well" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <span className="hw-label">Add Your Own Hinglish Word</span>
          <form onSubmit={submitWord} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                type="text"
                className="hw-input"
                style={{ flex: 1 }}
                placeholder="Word (e.g. bhasad)"
                value={newWord}
                onChange={(e) => setNewWord(e.target.value)}
              />
              <select
                className="hw-select"
                value={newFamily}
                aria-label="Rhyme family"
                onChange={(e) => setNewFamily(e.target.value)}
              >
                {RHYME_FAMILIES.map((f) => (
                  <option key={f.key} value={f.key}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                type="text"
                className="hw-input"
                style={{ flex: 1 }}
                placeholder="Meaning (optional)"
                value={newMeaning}
                onChange={(e) => setNewMeaning(e.target.value)}
              />
              <input
                type="text"
                className="hw-input"
                style={{ width: 96 }}
                placeholder="देवनागरी"
                value={newDeva}
                onChange={(e) => setNewDeva(e.target.value)}
              />
            </div>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <select
                className="hw-select"
                value={newLang}
                aria-label="Language tag"
                onChange={(e) => setNewLang(e.target.value as WordLang)}
              >
                <option value="slang">Slang</option>
                <option value="hi">Hindi</option>
                <option value="urdu">Urdu</option>
                <option value="en">English</option>
              </select>
              <select
                className="hw-select"
                value={newSyllables}
                aria-label="Syllable count"
                onChange={(e) => setNewSyllables(Number(e.target.value))}
              >
                {[1, 2, 3, 4].map((n) => (
                  <option key={n} value={n}>
                    {n} syl
                  </option>
                ))}
              </select>
              <button type="submit" className="hw-btn hw-btn-sm is-mint tactile-btn" style={{ marginLeft: 'auto' }}>
                <Plus size={13} />
                <span>Add Word</span>
              </button>
            </div>
          </form>

          {customWords.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
              {customWords.map((cw) => (
                <button
                  key={cw.id}
                  type="button"
                  className="badge-chip is-mint"
                  style={{ cursor: 'pointer' }}
                  title="Click to remove"
                  onClick={() => onRemoveCustomWord(cw.id)}
                >
                  {cw.word} (-{cw.rhymeKey}) ×
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
