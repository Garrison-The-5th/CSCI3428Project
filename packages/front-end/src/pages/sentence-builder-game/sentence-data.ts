/**
 * Sentence Builder Data
 *
 * Author: Liam Jay
 *
 * Only the sentences in the approved list below are allowed. Each sentence is
 * written as space separated Mi'kmaq words (one tile per word) with its English
 * translation (reference only, not shown in the game). Words that exist in the Word Match game
 * (packages/api/prisma/words/import-words.ts) play their audio when tapped.
 */

export interface Word {
  mikmaq: string;
  english: string;
}

/** Audio clips are named after the lowercase Mi'kmaq word; not every word has one */
const AUDIO = import.meta.glob<string>("../../assets/audio/matching-game-audio/*.mp3", {
  eager: true,
  query: "?url",
  import: "default",
});

/** Spellings in sentences that differ from the clip's file name */
const AUDIO_ALIAS: Record<string, string> = {
  "el'tu": "l'tu",
  "kiju": "kiju'",
};

export const audioFor = (word: Word) => {
  const key = word.mikmaq.toLowerCase().replace(/\?$/, "");
  return AUDIO[`../../assets/audio/matching-game-audio/${AUDIO_ALIAS[key] ?? key}.mp3`] as string | undefined;
};

export interface Sentence {
  id: number;
  /** Tiles in the correct order */
  tiles: Word[];
  /** English reference translation; kept for reference only, never shown to the player */
  english: string;
}

/** [Mi'kmaq sentence, English translation] */
const RAW_SENTENCES: [string, string][] = [
  ["Ni'n na l'nu", "I am a Indian"],
  ["Ni'n teluisi", "My name is"],
  ["Ki'l aqq nitap", "You and my friend"],
  ["Ni'n aqq ki'l", "You and me"],
  ["Mijisi Mcdonalds", "I eat at Mcdonalds"],
  ["Wiktm pi'sa", "I like the taste of pizza"],
  ["Eliey kjikank", "I am going to town"],
  ["El'tu wenji'kuom", "I am making a house"],
  ["Nemitu puktew", "I see a fire"],
  ["Kesatm almi'jkay", "I like to play"],
  ["Wejiey kjikank", "I have been to town"],
  ["Kesalk Ta'ta", "I love Granddad"],
  ["Ta'ta amalkat", "Dad is dancing"],
  ["Kesalk kiju", "I love grandma"],
  ["Nekm nitap", "This is my friend"],
  ["Ala'tu suliewey", "I have money"],
  ["Ula na l'mu'j", "This is a dog"],
  ["Kesalul kiju", "I love you grandma"],
  ["Wiki Eskisoqnik", "I live in Eskasoni"],
  ["Wen net ki'l?", "Who are you?"],
  ["Welta'si pekisin", "I am glad that you came"],
];

/** Tiles are lowercase so the capital doesn't give away the first word; names keep theirs */
const tileText = (word: string) => (/^(Mcdonalds|Eskisoqnik)$/.test(word) ? word : word.toLowerCase());

export const SENTENCES: Sentence[] = RAW_SENTENCES.map(([mikmaq, english], id) => ({
  id,
  tiles: mikmaq.split(" ").map((w) => ({ mikmaq: tileText(w), english: w })),
  english,
}));

/** Every distinct word, used as distractors for the multiple choice */
export const WORDS: Word[] = [
  ...new Map(SENTENCES.flatMap((s) => s.tiles).map((w) => [w.mikmaq, w])).values(),
];
