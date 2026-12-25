import { useMemo, useRef, useState } from 'react';
import {
  FileText,
  Flame,
  Lock,
  Music,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Shuffle,
  SlidersHorizontal,
  Unlock,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  formatTime,
  isSupportedAudioFile,
  type UploadedBeatState,
} from '../../audio/uploadedBeat.ts';
import { getFamilyMeta } from '../../domain/hinglish/dictionary.ts';
import { getWordsInFamily, type RhymePromptSlot } from '../../domain/hinglish/engine.ts';
import type {
  FreestyleSettings,
  RhymeWord,
  SchemeMode,
  VowelSound,
  WordSourceMode,
  WordTheme,
} from '../../domain/hinglish/schema.ts';
import { WordListPanel } from './WordListPanel.tsx';

interface FreestyleStageProps {
  compact?: boolean;
  isPlaying: boolean;
  activeBeatInBar: number;
  barStreak: number;
  currentSlot: RhymePromptSlot;
  nextSlot: RhymePromptSlot;
  schemeBlock: RhymePromptSlot[];
  activeBlockIndex: number;
  settings: FreestyleSettings;
  customWords: RhymeWord[];
  friends: string[];
  barsPerTurn: 4 | 8;
  uploadedBeat: UploadedBeatState | null;
  uploadedPlaying: boolean;
  uploadedTime: number;
  uploadedLoop: boolean;
  onUploadBeatFile: (file: File) => void;
  onToggleUploadedPlay: () => void;
  onSeekUploaded: (sec: number) => void;
  onToggleUploadedLoop: () => void;
  onClearUploadedBeat: () => void;
  onUpdateFriends: (friends: string[]) => void;
  onUpdateBarsPerTurn: (bars: 4 | 8) => void;
  onUpdateSettings: (patch: Partial<FreestyleSettings>) => void;
  onReplaceCustomWords: (words: RhymeWord[]) => void;
  onUpdateCustomWord: (id: string, patch: Partial<RhymeWord>) => void;
  onDeleteCustomWord: (id: string) => void;
  onRerollWord: () => void;
  onNewFamily: () => void;
  onPickWord: (word: RhymeWord) => void;
  onJumpToSlot: (idx: number) => void;
  onNotify: (msg: string) => void;
}

const THEMES: Array<{ id: WordTheme | 'all'; label: string }> = [
  { id: 'all', label: 'All Vibes' },
  { id: 'street', label: 'Street' },
  { id: 'night', label: 'Late Night' },
  { id: 'flex', label: 'Flex' },
  { id: 'desi', label: 'Desi' },
  { id: 'romance', label: 'Romance' },
  { id: 'deep', label: 'Deep' },
];

export function FreestyleStage({
  compact = false,
  isPlaying,
  activeBeatInBar,
  barStreak,
  currentSlot,
  nextSlot,
  schemeBlock,
  activeBlockIndex,
  settings,
  customWords,
  friends,
  barsPerTurn,
  uploadedBeat,
  uploadedPlaying,
  uploadedTime,
  uploadedLoop,
  onUploadBeatFile,
  onToggleUploadedPlay,
  onSeekUploaded,
  onToggleUploadedLoop,
  onClearUploadedBeat,
  onUpdateFriends,
  onUpdateBarsPerTurn,
  onUpdateSettings,
  onReplaceCustomWords,
  onUpdateCustomWord,
  onDeleteCustomWord,
  onRerollWord,
  onNewFamily,
  onPickWord,
  onJumpToSlot,
  onNotify,
}: FreestyleStageProps) {
  const [showOptions, setShowOptions] = useState(false);
  const [showWordList, setShowWordList] = useState(false);
  const [passMicOn, setPassMicOn] = useState(false);
  const [newFriend, setNewFriend] = useState('');
  const beatInputRef = useRef<HTMLInputElement | null>(null);

  const familyMeta = getFamilyMeta(currentSlot.familyKey);
  const siblingWords = useMemo(
    () =>
      getWordsInFamily(currentSlot.familyKey, settings, customWords)
        .filter((w) => w.id !== currentSlot.word.id)
        .slice(0, compact ? 6 : 16),
    [currentSlot.familyKey, currentSlot.word.id, settings, customWords, compact]
  );

  const anyPlaying = isPlaying || uploadedPlaying;
  const showBeat4Flash = anyPlaying && activeBeatInBar === 3;

  const safeFriends = friends.length > 0 ? friends : ['You'];
  const turnIdx = Math.floor(barStreak / barsPerTurn) % safeFriends.length;
  const barInTurn = (barStreak % barsPerTurn) + 1;
  const activeFriend = safeFriends[turnIdx] ?? 'You';
  const nextFriend = safeFriends[(turnIdx + 1) % safeFriends.length] ?? 'You';
  const passingNow =
    passMicOn &&
    safeFriends.length > 1 &&
    barInTurn === barsPerTurn &&
    activeBeatInBar >= 2;

  const addFriend = () => {
    const clean = newFriend.trim();
    if (!clean || friends.length >= 6) return;
    onUpdateFriends([...friends, clean]);
    setNewFriend('');
  };

  const handleBeatUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!isSupportedAudioFile(file)) {
      onNotify('Please pick an MP3, WAV, OGG, M4A, or FLAC audio file');
      return;
    }
    onUploadBeatFile(file);
    e.target.value = '';
  };

  return (
    <section
      className="deck"
      aria-label="Hinglish Freestyle Lyric Sheet"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: compact ? 14 : 18,
        borderColor: showBeat4Flash
          ? 'rgba(255, 110, 60, 0.7)'
          : passingNow
            ? 'rgba(245, 176, 65, 0.65)'
            : undefined,
        boxShadow: showBeat4Flash
          ? 'inset 0 1px 0 var(--bevel-top), 0 0 34px rgba(255, 110, 60, 0.24), 0 12px 32px rgba(0, 0, 0, 0.45)'
          : undefined,
      }}
    >
      {/* Clean Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: compact ? 15 : 17 }}>
            Freestyle
          </span>
          <span
            style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--accent-orange)', fontWeight: 600 }}
            title={familyMeta ? `${familyMeta.ipaHint} ${familyMeta.endingHint}` : ''}
          >
            · -{currentSlot.familyKey.toLowerCase()}
          </span>
          {barStreak > 0 && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 11, color: 'var(--accent-amber)', fontFamily: 'var(--font-mono)' }}>
              <Flame size={11} />
              {barStreak}
            </span>
          )}
        </div>

        <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`hw-btn hw-btn-sm tactile-btn ${settings.showDevanagari ? 'is-amber' : ''}`}
            style={{ minWidth: 32, padding: '0 8px' }}
            onClick={() => onUpdateSettings({ showDevanagari: !settings.showDevanagari })}
            title="Toggle Devanagari script"
            aria-label="Toggle Devanagari script"
          >
            अ
          </button>
          <button
            type="button"
            className={`hw-btn hw-btn-sm tactile-btn ${settings.showMeaning ? 'is-mint' : ''}`}
            style={{ minWidth: 30, padding: '0 8px' }}
            onClick={() => onUpdateSettings({ showMeaning: !settings.showMeaning })}
            title="Show English meaning"
            aria-label="Toggle English meaning"
          >
            ?
          </button>
          <button
            type="button"
            className={`hw-btn hw-btn-sm tactile-btn ${passMicOn ? 'is-amber' : ''}`}
            onClick={() => setPassMicOn((v) => !v)}
            title="Pass the mic between friends"
          >
            <Users size={12} />
            {!compact && <span>{passMicOn ? 'Friends On' : 'Pass the Mic'}</span>}
          </button>
        </div>
      </div>

      {/* Upload Beat & .txt Word List Quick Strip (Full Freestyle view) */}
      {!compact && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <input
            ref={beatInputRef}
            type="file"
            accept="audio/*,.mp3,.wav,.ogg,.m4a,.flac"
            style={{ display: 'none' }}
            onChange={handleBeatUpload}
          />
          <button
            type="button"
            className={`hw-btn hw-btn-sm tactile-btn ${uploadedBeat ? 'is-mint' : ''}`}
            onClick={() => beatInputRef.current?.click()}
          >
            <Upload size={12} />
            <span>{uploadedBeat ? 'Change Beat' : 'Upload Beat'}</span>
          </button>

          <button
            type="button"
            className={`hw-btn hw-btn-sm tactile-btn ${showWordList || settings.wordSource !== 'dictionary' ? 'is-cobalt' : ''}`}
            onClick={() => setShowWordList((v) => !v)}
          >
            <FileText size={12} />
            <span>
              {settings.wordSource === 'uploaded'
                ? `My .txt (${customWords.length})`
                : 'Upload .txt Words'}
            </span>
          </button>

          <button
            type="button"
            className={`hw-btn hw-btn-sm tactile-btn ${settings.includeHalfRhymes ? 'is-amber' : ''}`}
            onClick={() =>
              onUpdateSettings({ includeHalfRhymes: !settings.includeHalfRhymes })
            }
            title="When off, only strict phonetic exact & slang rhymes appear"
          >
            <span>{settings.includeHalfRhymes ? 'Exact + Half Rhymes' : 'Exact Rhymes Only'}</span>
          </button>
        </div>
      )}

      {/* Uploaded Beat Player Card */}
      {uploadedBeat && (
        <div
          className="well"
          style={{
            padding: '10px 14px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 10,
            borderColor: 'rgba(46, 211, 183, 0.45)',
          }}
        >
          <button
            type="button"
            className="hw-btn hw-btn-sm hw-btn-primary tactile-btn"
            style={{ minWidth: 36, padding: '0 10px' }}
            onClick={onToggleUploadedPlay}
            aria-label={uploadedPlaying ? 'Pause uploaded beat' : 'Play uploaded beat'}
          >
            {uploadedPlaying ? <Pause size={13} fill="currentColor" /> : <Play size={13} fill="currentColor" />}
          </button>
          <div style={{ flex: 1, minWidth: 160, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 12, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                <Music size={12} color="var(--accent-mint)" />
                {uploadedBeat.name}
              </span>
              <span className="hw-num" style={{ fontSize: 10.5, color: 'var(--ink-muted)', flexShrink: 0 }}>
                {formatTime(uploadedTime)} / {formatTime(uploadedBeat.duration)}
              </span>
            </div>
            <input
              type="range"
              className="hw-slider"
              min={0}
              max={Math.max(1, uploadedBeat.duration)}
              step={0.1}
              value={Math.min(uploadedTime, uploadedBeat.duration || 1)}
              aria-label="Seek uploaded beat"
              onChange={(e) => onSeekUploaded(Number(e.target.value))}
            />
          </div>
          <button
            type="button"
            className={`hw-btn hw-btn-sm tactile-btn ${uploadedLoop ? 'is-mint' : ''}`}
            onClick={onToggleUploadedLoop}
          >
            Loop
          </button>
          <button
            type="button"
            className="hw-btn hw-btn-sm tactile-btn"
            onClick={onClearUploadedBeat}
            aria-label="Remove uploaded beat"
          >
            <X size={13} />
          </button>
        </div>
      )}

      {/* Custom .txt Word List Panel */}
      {!compact && showWordList && (
        <WordListPanel
          words={customWords}
          wordSource={settings.wordSource}
          vowelFilter={settings.vowelFilter}
          onChangeWordSource={(mode: WordSourceMode) => onUpdateSettings({ wordSource: mode })}
          onChangeVowelFilter={(v: VowelSound | 'all') => onUpdateSettings({ vowelFilter: v })}
          onReplaceWords={onReplaceCustomWords}
          onUpdateWord={onUpdateCustomWord}
          onDeleteWord={onDeleteCustomWord}
          onClose={() => setShowWordList(false)}
          onNotify={onNotify}
        />
      )}

      {/* Pass-the-Mic Banner */}
      {passMicOn && (
        <div
          className="well"
          style={{
            padding: '10px 14px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            borderColor: passingNow ? 'rgba(245, 176, 65, 0.7)' : 'var(--border-subtle)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 15, color: passingNow ? 'var(--accent-amber)' : 'var(--ink-primary)' }}>
              {passingNow
                ? `Pass to → ${nextFriend}`
                : activeFriend === 'You'
                  ? 'Your turn'
                  : `${activeFriend}'s turn`}
            </span>
            <span className="hw-label">Bar {barInTurn} / {barsPerTurn}</span>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            {([4, 8] as const).map((n) => (
              <button
                key={n}
                type="button"
                className={`hw-btn hw-btn-sm tactile-btn ${barsPerTurn === n ? 'is-amber' : ''}`}
                style={{ minHeight: 28, padding: '0 8px' }}
                onClick={() => onUpdateBarsPerTurn(n)}
              >
                {n} bars
              </button>
            ))}
          </div>
          <div style={{ width: '100%', display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', marginTop: 2 }}>
            {friends.map((name, idx) => (
              <button
                key={`${name}-${idx}`}
                type="button"
                className={`badge-chip ${idx === turnIdx ? 'is-amber' : ''}`}
                style={{ cursor: 'pointer' }}
                onClick={() => {
                  if (friends.length > 1) onUpdateFriends(friends.filter((_, i) => i !== idx));
                }}
              >
                {name} {friends.length > 1 && <X size={10} />}
              </button>
            ))}
            {friends.length < 6 && (
              <div style={{ display: 'inline-flex', gap: 4 }}>
                <input
                  type="text"
                  className="hw-input"
                  style={{ height: 28, minHeight: 28, width: 102, fontSize: 11, padding: '0 8px' }}
                  placeholder="Add friend..."
                  value={newFriend}
                  onChange={(e) => setNewFriend(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') addFriend();
                  }}
                />
                <button
                  type="button"
                  className="hw-btn hw-btn-sm tactile-btn"
                  style={{ minHeight: 28, padding: '0 8px' }}
                  onClick={addFriend}
                  aria-label="Add friend"
                >
                  <Plus size={12} />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Calm Hero Lyric Card */}
      <div
        className="well"
        style={{
          padding: compact ? '26px 16px' : '42px 24px',
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 10,
          background:
            'radial-gradient(ellipse 80% 70% at 50% 35%, rgba(255, 130, 62, 0.08), rgba(14, 11, 9, 0.96) 72%)',
        }}
      >
        <div
          key={currentSlot.word.id}
          className={`rhyme-hero-word word-enter ${compact ? 'is-compact' : ''}`}
          style={{ color: showBeat4Flash ? '#ff966e' : 'var(--ink-primary)' }}
        >
          {currentSlot.word.word}
        </div>

        {settings.showDevanagari && currentSlot.word.devanagari && (
          <div className="deva-text" style={{ fontSize: compact ? 20 : 28, fontWeight: 700 }}>
            {currentSlot.word.devanagari}
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
          {currentSlot.word.rhymeTier === 'half' && (
            <span className="badge-chip is-amber">HALF</span>
          )}
          {currentSlot.word.rhymeTier === 'slang' && (
            <span className="badge-chip is-orange">SLANG</span>
          )}
          {settings.showSyllables && (
            <>
              <span className="hw-num" style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                {currentSlot.word.syllables} syl
                {currentSlot.word.vowelSound ? ` · ${currentSlot.word.vowelSound}` : ''}
              </span>
              <div style={{ display: 'flex', gap: 4 }}>
                {Array.from({ length: currentSlot.word.syllables }).map((_, i) => (
                  <span
                    key={i}
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: '50%',
                      background:
                        i === currentSlot.word.syllables - 1
                          ? 'var(--accent-orange)'
                          : 'var(--ink-muted)',
                    }}
                  />
                ))}
              </div>
            </>
          )}
        </div>

        {settings.showMeaning && currentSlot.word.meaning && (
          <div style={{ fontSize: 13, color: 'var(--ink-secondary)', fontStyle: 'italic' }}>
            {currentSlot.word.meaning}
          </div>
        )}

        {familyMeta && (
          <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
            {familyMeta.ipaHint} · {familyMeta.endingHint}
          </div>
        )}

        <div style={{ marginTop: 8, fontSize: 12, color: 'var(--ink-muted)' }}>
          Next:{' '}
          <span style={{ color: 'var(--ink-secondary)', fontFamily: 'var(--font-display)', fontWeight: 600 }}>
            {nextSlot.word.word}
          </span>
        </div>
      </div>

      {/* 4-Beat Timing Rail */}
      <div className="beat-rail" role="status" aria-label="4-beat timing rail" style={{ height: 42 }}>
        {[0, 1, 2, 3].map((b) => (
          <div
            key={b}
            className={`beat-zone ${b === 3 ? 'is-beat4' : ''} ${anyPlaying && activeBeatInBar === b ? 'is-hit' : ''}`}
          >
            {b === 3 ? '4' : b + 1}
          </div>
        ))}
        {anyPlaying && (
          <div
            className="beat-cursor"
            style={{
              left: 'calc(var(--bar-progress, 0) * 100%)',
              width: 3,
              transform: 'translateX(-50%)',
            }}
          />
        )}
      </div>

      {/* Controls */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: 6 }}>
          <button type="button" className="hw-btn hw-btn-sm tactile-btn" onClick={onRerollWord}>
            <RefreshCw size={12} />
            <span>New Word</span>
          </button>
          <button type="button" className="hw-btn hw-btn-sm tactile-btn" onClick={onNewFamily}>
            <Shuffle size={12} />
            <span>New Rhyme</span>
          </button>
          <button
            type="button"
            className={`hw-btn hw-btn-sm tactile-btn ${settings.lockFamily ? 'is-amber' : ''}`}
            style={{ minWidth: 34, padding: '0 8px' }}
            onClick={() => onUpdateSettings({ lockFamily: !settings.lockFamily })}
            aria-label={settings.lockFamily ? 'Unlock rhyme family' : 'Lock rhyme family'}
          >
            {settings.lockFamily ? <Lock size={12} /> : <Unlock size={12} />}
          </button>
        </div>

        {!compact && (
          <button
            type="button"
            className={`hw-btn hw-btn-sm tactile-btn ${showOptions ? 'is-cobalt' : ''}`}
            onClick={() => setShowOptions((v) => !v)}
          >
            <SlidersHorizontal size={12} />
            <span>{showOptions ? 'Done' : 'Filters'}</span>
          </button>
        )}
      </div>

      {/* 4-Bar Scheme Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 6 }}>
        {schemeBlock.map((slot, i) => (
          <button
            key={`${slot.word.id}-${i}`}
            type="button"
            className={`hw-btn hw-btn-sm tactile-btn ${i === activeBlockIndex ? 'is-active' : ''}`}
            style={{
              minHeight: compact ? 38 : 44,
              padding: '4px 6px',
              fontSize: compact ? 11 : 12.5,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
            onClick={() => onJumpToSlot(i)}
          >
            {slot.word.word}
          </button>
        ))}
      </div>

      {/* Clickable Sibling Rhymes */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
        {siblingWords.map((w) => (
          <button
            key={w.id}
            type="button"
            className={`whisper-chip tactile-btn ${w.lang === 'en' ? 'is-en' : ''}`}
            onClick={() => onPickWord(w)}
            title={w.meaning ?? 'Tap to use'}
          >
            {w.word}
            {w.rhymeTier === 'half' ? ' ~' : ''}
            {settings.showDevanagari && w.devanagari ? ` · ${w.devanagari}` : ''}
          </button>
        ))}
      </div>

      {/* Calm Filter Drawer */}
      {!compact && showOptions && (
        <div className="well" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
            <span className="hw-label">Pattern</span>
            {(['AAAA', 'AABB', 'ABAB', 'FREESTYLE'] as SchemeMode[]).map((sc) => (
              <button
                key={sc}
                type="button"
                className={`hw-btn hw-btn-sm tactile-btn ${settings.scheme === sc ? 'is-amber' : ''}`}
                onClick={() => onUpdateSettings({ scheme: sc })}
              >
                {sc === 'FREESTYLE' ? 'Random' : sc}
              </button>
            ))}
            <button
              type="button"
              className={`hw-btn hw-btn-sm tactile-btn ${settings.includeSlang ? 'is-active' : ''}`}
              onClick={() => onUpdateSettings({ includeSlang: !settings.includeSlang })}
            >
              Slang
            </button>
            <button
              type="button"
              className={`hw-btn hw-btn-sm tactile-btn ${settings.showSyllables ? 'is-cobalt' : ''}`}
              onClick={() => onUpdateSettings({ showSyllables: !settings.showSyllables })}
            >
              Syllables
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span className="hw-label">Hinglish Mix</span>
                <span className="hw-num" style={{ fontSize: 11, color: 'var(--accent-mint)' }}>
                  {settings.mixRatio <= 25 ? 'Hindi / Urdu' : settings.mixRatio >= 75 ? 'English' : '50 / 50'}
                </span>
              </div>
              <input
                type="range"
                className="hw-slider"
                min={0}
                max={100}
                value={settings.mixRatio}
                onChange={(e) => onUpdateSettings({ mixRatio: Number(e.target.value) })}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span className="hw-label">Theme</span>
              <select
                className="hw-select"
                value={settings.theme}
                onChange={(e) => onUpdateSettings({ theme: e.target.value as WordTheme | 'all' })}
              >
                {THEMES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
