export interface EngineerTip {
  id: string;
  tag: 'POCKET' | 'DRUMS' | '808 & KEYS' | 'MIX' | 'FLOW';
  title: string;
  body: string;
  actionHint: string;
}

export const BEAT_COACH_TIPS: EngineerTip[] = [
  {
    id: 'backbeat-law',
    tag: 'POCKET',
    title: 'Snare Lives on 5 & 13',
    body: 'In 4/4 hip-hop (90 BPM), beats 2 and 4 fall on steps 5 and 13. Your Hinglish rhyme word almost always lands directly on step 13 (beat 4).',
    actionHint: 'Try muting everything except Kick + Snare — if your head still nods, the beat works.',
  },
  {
    id: 'ghost-notes',
    tag: 'DRUMS',
    title: 'Ghost Snares Create Bounce',
    body: 'Real drummers tap tiny 30% velocity notes between loud hits. Cycle a step through soft/dim LED to add human pocket instantly.',
    actionHint: 'Click step 8 or 10 on SNR three times for a quiet ghost hit.',
  },
  {
    id: 'swing-secret',
    tag: 'POCKET',
    title: 'The J Dilla Swing Zone',
    body: 'Straight 50% feels robotic for Boom Bap & Lo-Fi. Push Swing to 58–62% to nudge every even 16th note slightly late.',
    actionHint: 'Keep Swing at 50–52% for Drill & Trap so rolls stay razor-sharp.',
  },
  {
    id: 'sidechain-space',
    tag: '808 & KEYS',
    title: 'Duck the 808 Under the Kick',
    body: 'Kick and 808 share the same sub frequencies. Turning up Sidechain Duck briefly dips the bass whenever the Kick hits so low-end stays tight and loud.',
    actionHint: 'Raise Duck to 55–70% in Trap or Drill.',
  },
  {
    id: 'silence-punch',
    tag: 'FLOW',
    title: 'Silence Makes Punchlines Hit',
    body: 'When you freestyle, hold the DROP button (low-pass filter / bass cut) for two beats right before your hardest Hinglish bar.',
    actionHint: 'Drop the filter down right on bar 4, then slam it open on bar 1.',
  },
  {
    id: 'trap-halftime',
    tag: 'DRUMS',
    title: 'Why Trap Feels Half-Time',
    body: 'At 138–145 BPM, moving the Snare from steps 5 & 13 to step 9 (beat 3) opens massive room for rapid-fire double-time flows.',
    actionHint: 'Load Delhi Trap and watch the snare row.',
  },
  {
    id: 'desi-layer',
    tag: 'DRUMS',
    title: 'Locking Tabla with Hip-Hop',
    body: 'Do not stack Tabla/Dholak on top of Kick & Snare every hit. Place Desi perc in the empty gaps (steps 4, 7, 12, 15) for rolling bounce.',
    actionHint: 'Toggle PERC between Tabla and Dholak in Beat Lab.',
  },
  {
    id: 'scale-tension',
    tag: '808 & KEYS',
    title: 'Phrygian = Instant Dark Bollywood Hook',
    body: 'Natural Minor sounds soulful, Dorian feels like rainy Chai Lo-Fi, and Phrygian (flat 2nd semitone) delivers dark Trap & Desi suspense.',
    actionHint: 'Switch Scale to Phrygian in Keys & Chords and hit i → II.',
  },
  {
    id: 'breathing-pocket',
    tag: 'FLOW',
    title: 'Start on Beat 1.5, Not Always Beat 1',
    body: 'Great MCs rarely start every line on the downbeat. Leave a half-beat breath after the snare, stack your Hinglish setup, then punch Beat 4.',
    actionHint: 'Use the AAAA scheme in Warmup until your breath feels natural.',
  },
];
