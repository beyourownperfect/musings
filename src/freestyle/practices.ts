import type { Practice } from '../state/storage.ts';

export const PRACTICE_INFO: Record<Practice, { name: string; how: string; tip: string }> = {
  setup: {
    name: 'Setup and punchline',
    how: 'You see the last word first. End line 1 on any rhyme suggestion, or your own, then land the big word at the end of line 2.',
    tip: 'Think backwards. Pick your rhyme first, then line 1 only has to get you there. Slant rhymes give you more places to go.',
  },
  move: {
    name: 'Move the rhyme',
    how: 'The orange box moves after every 4 bars. Put your rhyme wherever it goes.',
    tip: 'Same word, new spot in the bar. That is how one rhyme turns into many flows.',
  },
  words: {
    name: 'Three words',
    how: 'Friends give you three words. Fit each one into your turn.',
    tip: 'Say what the word makes you picture. The rhyme can come after.',
  },
  hype: {
    name: 'Hype a friend',
    how: 'No insults. Rap something good about the person on your left.',
    tip: 'Look at them, not the screen. What you notice is your next line.',
  },
};

export const HYPE_IDEAS = ['the way they laugh', 'a time they helped you', 'their best shoes', 'what they are great at'];
export const STUCK_IDEAS = [
  'Something you can see right now',
  'What your friend is wearing',
  'The last thing you ate',
  'A sound in this room',
];
