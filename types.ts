export type Category = 'Nouns' | 'Verbs' | 'Adjectives' | 'Adverbs' | 'Prepositions' | 'Conjunctions' | 'Pronouns' | 'Particles';

export interface VocabItem {
  id: string;
  latin: string;
  english: string;
  category: Category;
  notes?: string;
  properties: {
    gender?: string;
    genitive?: string;
    conjugation?: string;
    declension?: string;
    principalParts?: string;
    partOfSpeech?: string;
    feminine?: string;
    neuter?: string;
    type?: string;
    case?: string;
  };
}
