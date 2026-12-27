import { useRef } from 'react';
import type { RhymeWord, WordTheme } from '../domain/hinglish/schema.ts';
import { exportWordListToTxt, parseWordListText } from '../domain/hinglish/wordListParser.ts';
import { IS_CLAUDE_PREVIEW, PREVIEW_NOTE, saveFile } from '../state/files.ts';
import type { FreestylePrefs } from '../state/storage.ts';
import { Button, Pills } from '../ui/controls.tsx';

const LANGUAGES = [
  { value: 15, label: 'Mostly Hindi' },
  { value: 50, label: 'Hinglish mix' },
  { value: 85, label: 'Mostly English' },
];
const THEMES: Array<{ value: WordTheme | 'all'; label: string }> = [
  { value: 'all', label: 'Everything' },
  { value: 'street', label: 'Street' },
  { value: 'night', label: 'Late night' },
  { value: 'flex', label: 'Flex' },
  { value: 'desi', label: 'Desi' },
  { value: 'romance', label: 'Romance' },
  { value: 'deep', label: 'Deep' },
];

interface WordSettingsProps {
  prefs: FreestylePrefs;
  words: RhymeWord[];
  onUpdate: (patch: Partial<FreestylePrefs>) => void;
  onWords: (words: RhymeWord[]) => void;
  onToast: (message: string) => void;
}

export function WordSettings({ prefs, words, onUpdate, onWords, onToast }: WordSettingsProps) {
  const input = useRef<HTMLInputElement>(null);

  const upload = async (file: File | undefined): Promise<void> => {
    if (!file) return;
    const parsed = parseWordListText(await file.text());
    if (parsed.length === 0) {
      onToast('No words were found in that file. Put one word on each line.');
      return;
    }
    onWords(parsed);
    onUpdate({ wordSource: 'mixed' });
    onToast(`Added ${parsed.length} words. They now mix with the built-in ones.`);
  };

  const download = (): void => {
    if (IS_CLAUDE_PREVIEW) return onToast(PREVIEW_NOTE);
    saveFile('my-rhyme-words.txt', new Blob([exportWordListToTxt(words)], { type: 'text/plain;charset=utf-8' }));
  };

  return (
    <>
      <div className="labelled">
        <span>Language. Every round has both Hindi and English words.</span>
        <Pills label="Language" options={LANGUAGES} isOn={(v) => v === prefs.mixRatio} onPick={(mixRatio) => onUpdate({ mixRatio })} />
      </div>
      <div className="labelled">
        <span>Theme</span>
        <Pills label="Theme" options={THEMES} isOn={(v) => v === prefs.theme} onPick={(theme) => onUpdate({ theme })} />
      </div>
      <div className="labelled">
        <span>Your own words: {words.length === 0 ? 'a .txt file with one word on each line' : `${words.length} added`}</span>
        <div className="row">
          <input
            ref={input}
            type="file"
            accept=".txt,text/plain"
            hidden
            onChange={(e) => {
              void upload(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <Button size="small" onClick={() => input.current?.click()}>
            {words.length === 0 ? 'Upload words' : 'Upload a new list'}
          </Button>
          {words.length > 0 && (
            <>
              <Pills
                label="Which words to use"
                options={[
                  { value: 'dictionary' as const, label: 'Built-in' },
                  { value: 'uploaded' as const, label: 'Mine' },
                  { value: 'mixed' as const, label: 'Both' },
                ]}
                isOn={(v) => v === prefs.wordSource}
                onPick={(wordSource) => onUpdate({ wordSource })}
              />
              <Button size="small" onClick={download}>
                Download my list
              </Button>
              <Button
                size="small"
                onClick={() => {
                  onWords([]);
                  onUpdate({ wordSource: 'dictionary' });
                }}
              >
                Remove my words
              </Button>
            </>
          )}
        </div>
      </div>
      <Button size="small" aria-pressed={prefs.cleanOnly} onClick={() => onUpdate({ cleanOnly: !prefs.cleanOnly })}>
        Clean words only: {prefs.cleanOnly ? 'on' : 'off'}
      </Button>
    </>
  );
}
