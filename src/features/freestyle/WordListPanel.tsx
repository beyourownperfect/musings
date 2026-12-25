import { useRef } from 'react';
import { Download, Trash2, Upload, X } from 'lucide-react';
import {
  exportWordListToTxt,
  parseWordListText,
} from '../../domain/hinglish/wordListParser.ts';
import type {
  RhymeWord,
  VowelSound,
  WordSourceMode,
} from '../../domain/hinglish/schema.ts';

const VOWELS: Array<{ id: VowelSound; label: string }> = [
  { id: 'aa', label: 'aa (baat)' },
  { id: 'a', label: 'a (kal)' },
  { id: 'ee', label: 'ee (beat)' },
  { id: 'i', label: 'i (dil)' },
  { id: 'oo', label: 'oo (moon)' },
  { id: 'u', label: 'u (push)' },
  { id: 'e', label: 'e (way)' },
  { id: 'ai', label: 'ai (bhai)' },
  { id: 'o', label: 'o (flow)' },
  { id: 'ae', label: 'ae (cash)' },
  { id: 'au', label: 'au (all)' },
];

interface WordListPanelProps {
  words: RhymeWord[];
  wordSource: WordSourceMode;
  vowelFilter: VowelSound | 'all';
  onChangeWordSource: (mode: WordSourceMode) => void;
  onChangeVowelFilter: (v: VowelSound | 'all') => void;
  onReplaceWords: (words: RhymeWord[]) => void;
  onUpdateWord: (id: string, patch: Partial<RhymeWord>) => void;
  onDeleteWord: (id: string) => void;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export function WordListPanel({
  words,
  wordSource,
  vowelFilter,
  onChangeWordSource,
  onChangeVowelFilter,
  onReplaceWords,
  onUpdateWord,
  onDeleteWord,
  onClose,
  onNotify,
}: WordListPanelProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseWordListText(text);
      if (parsed.length === 0) {
        onNotify('No words found in that .txt file');
        return;
      }
      onReplaceWords(parsed);
      onChangeWordSource('uploaded');
      onNotify(`Loaded ${parsed.length} words from ${file.name}`);
    } catch {
      onNotify('Could not read .txt file');
    } finally {
      e.target.value = '';
    }
  };

  const handleExportTxt = () => {
    const content = exportWordListToTxt(words);
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'musings-word-list.txt';
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  return (
    <div
      className="well"
      style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}
      aria-label="Custom .txt Word List Manager"
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
        <div>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 13.5 }}>
            Your .txt Word List ({words.length})
          </div>
          <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
            One word per line, or <code>word | syllables | vowel</code> (e.g. <code>raftaar | 2 | aa</code>)
          </div>
        </div>
        <button
          type="button"
          className="hw-btn hw-btn-sm tactile-btn"
          onClick={onClose}
          aria-label="Close word list manager"
        >
          <X size={13} />
        </button>
      </div>

      {/* Upload + Source Switch */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
        <input
          ref={fileRef}
          type="file"
          accept=".txt,text/plain"
          style={{ display: 'none' }}
          onChange={(e) => void handleFile(e)}
        />
        <button
          type="button"
          className="hw-btn hw-btn-sm hw-btn-primary tactile-btn"
          onClick={() => fileRef.current?.click()}
        >
          <Upload size={12} />
          <span>Upload .txt</span>
        </button>

        {words.length > 0 && (
          <button
            type="button"
            className="hw-btn hw-btn-sm tactile-btn"
            onClick={handleExportTxt}
            title="Download your tagged list as .txt"
          >
            <Download size={12} />
            <span>Export .txt</span>
          </button>
        )}

        <div style={{ display: 'flex', gap: 4, marginLeft: 'auto', flexWrap: 'wrap' }}>
          {(
            [
              { id: 'dictionary', label: 'Hinglish' },
              { id: 'uploaded', label: 'My List' },
              { id: 'mixed', label: 'Mixed' },
            ] as Array<{ id: WordSourceMode; label: string }>
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              className={`hw-btn hw-btn-sm tactile-btn ${wordSource === m.id ? 'is-mint' : ''}`}
              style={{ minHeight: 30, padding: '0 8px' }}
              onClick={() => onChangeWordSource(m.id)}
              disabled={m.id === 'uploaded' && words.length === 0}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Vowel Filter */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <span className="hw-label">Filter Vowel</span>
        <select
          className="hw-select"
          style={{ height: 32, minHeight: 32, lineHeight: '30px' }}
          value={vowelFilter}
          aria-label="Filter words by vowel sound"
          onChange={(e) => onChangeVowelFilter(e.target.value as VowelSound | 'all')}
        >
          <option value="all">All vowels</option>
          {VOWELS.map((v) => (
            <option key={v.id} value={v.id}>
              {v.label}
            </option>
          ))}
        </select>
      </div>

      {/* Editable Word Rows */}
      {words.length > 0 && (
        <div
          style={{
            maxHeight: 210,
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
            paddingRight: 4,
          }}
        >
          {words.slice(0, 60).map((w) => (
            <div
              key={w.id}
              style={{
                display: 'grid',
                gridTemplateColumns: 'minmax(0, 1fr) 68px 104px 30px',
                gap: 6,
                alignItems: 'center',
                padding: '4px 6px',
                borderRadius: 6,
                background: 'rgba(255, 248, 232, 0.03)',
              }}
            >
              <span style={{ fontSize: 12.5, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {w.word}
              </span>
              <select
                className="hw-select"
                style={{ height: 28, minHeight: 28, lineHeight: '26px', padding: '0 22px 0 6px', fontSize: 11 }}
                value={w.syllables}
                aria-label={`Syllables for ${w.word}`}
                onChange={(e) => onUpdateWord(w.id, { syllables: Number(e.target.value) })}
              >
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>
                    {n} syl
                  </option>
                ))}
              </select>
              <select
                className="hw-select"
                style={{ height: 28, minHeight: 28, lineHeight: '26px', padding: '0 22px 0 6px', fontSize: 11 }}
                value={w.vowelSound ?? 'a'}
                aria-label={`Vowel sound for ${w.word}`}
                onChange={(e) => {
                  const v = e.target.value as VowelSound;
                  onUpdateWord(w.id, { vowelSound: v, rhymeKey: v.toUpperCase() });
                }}
              >
                {VOWELS.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.id}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="hw-btn hw-btn-sm tactile-btn"
                style={{ minHeight: 28, height: 28, width: 28, padding: 0 }}
                onClick={() => onDeleteWord(w.id)}
                aria-label={`Delete ${w.word}`}
              >
                <Trash2 size={11} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
