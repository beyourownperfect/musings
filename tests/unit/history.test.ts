import { describe, expect, it } from 'vitest';
import {
  createHistoryStack,
  MAX_HISTORY,
  popRedo,
  popUndo,
  pushHistory,
  toggleStepVelocity,
} from '../../src/domain/beat.ts';
import {
  SessionDraftSchema,
  UiPrefsSchema,
} from '../../src/services/crateStorage.ts';
import { clonePresetPattern } from '../../src/domain/presets.ts';

describe('step toggle & undo/redo history', () => {
  it('toggles drum steps cleanly ON <-> OFF without 4-click trap', () => {
    expect(toggleStepVelocity(0)).toBe(2);
    expect(toggleStepVelocity(2)).toBe(0);
    expect(toggleStepVelocity(3)).toBe(0);
    expect(toggleStepVelocity(1)).toBe(0);
  });

  it('caps history stack cleanly and supports undo + redo round-trip', () => {
    let stack = createHistoryStack<number>();
    for (let i = 1; i <= MAX_HISTORY + 5; i++) {
      stack = pushHistory(stack, i);
    }
    expect(stack.past.length).toBe(MAX_HISTORY);
    expect(stack.past[0]).toBe(6);

    const undone = popUndo(stack, 99);
    expect(undone.next).toBe(MAX_HISTORY + 5);
    expect(undone.stack.future).toEqual([99]);

    const redone = popRedo(undone.stack, undone.next!);
    expect(redone.next).toBe(99);
    expect(redone.stack.future).toEqual([]);
  });

  it('returns null safely when undoing an empty stack', () => {
    const empty = createHistoryStack<string>();
    expect(popUndo(empty, 'current').next).toBeNull();
    expect(popRedo(empty, 'current').next).toBeNull();
  });

  it('validates persisted session drafts & UI preferences with Zod defaults', () => {
    const prefs = UiPrefsSchema.parse({});
    expect(prefs.uiMode).toBe('simple');
    expect(prefs.friends).toEqual(['You', 'Kabir', 'Priya']);
    expect(prefs.barsPerTurn).toBe(4);

    const draft = SessionDraftSchema.safeParse({
      presetId: 'boom-bap',
      savedAt: Date.now(),
      pattern: clonePresetPattern('boom-bap'),
    });
    expect(draft.success).toBe(true);
    expect(SessionDraftSchema.safeParse({ bad: true }).success).toBe(false);
  });
});
