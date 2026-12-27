import type { RhymeWord } from './schema.ts';

/** The two languages every round mixes. */
export type Language = 'hindi' | 'english';

/** Slang entries that are English, or that carry an English word, such as "phone pe". */
const ENGLISH_SLANG = new Set(
  (
    'hustle,swag,hashtag,stash,bro,scene,lowkey,vibe,cap,slap,flex,og,bill pe,grill pe,skill se,beat pe,street pe,' +
    'seat pe,phone pe,loan pe,throne pe,zone mein,beat laaya,heat laaya,seat paaya,late night,brake light,' +
    'stage light,straight fight,great height,rap track,fat stack,backpack,flashback,snack pack,mic check,' +
    'sound check,paycheck,rain check,tape deck,hot shot,top spot,top slot,non-stop,hip hop,mic drop,name drop,laptop'
  ).split(',')
);

/** Friends' own words carry no language, so they count as Hindi. */
export const languageOf = (w: RhymeWord): Language =>
  w.lang === 'en' || (w.lang === 'slang' && ENGLISH_SLANG.has(w.word.toLowerCase())) ? 'english' : 'hindi';
