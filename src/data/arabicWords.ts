import { ArabicWord, GameModule } from '../types';

export const ARABIC_WORDS: ArabicWord[] = [
  // --- ISMS (Nouns, Adjectives, Pronouns) ---
  {
    id: 'ism_1',
    arabic: 'كِتَابٌ',
    english: 'Book',
    transliteration: 'Kitaabun',
    category: 'ism',
    clue: 'Ends with Tanween (double vowel ٌ )',
    explanation: 'Any word that has Tanween (double vowel at the end) is always an Ism (Noun). It represents a concrete object.',
    difficulty: 'easy'
  },
  {
    id: 'ism_2',
    arabic: 'اَلْمَدْرَسَةُ',
    english: 'The School',
    transliteration: 'Al-Madrasatu',
    category: 'ism',
    clue: 'Starts with Al- ( الـ ) prefix',
    explanation: 'The definite article Al- (ال) can only attach to an Ism (Noun). It also ends with Ta Marbutah (ة), another noun marker.',
    difficulty: 'easy'
  },
  {
    id: 'ism_3',
    arabic: 'مُعَلِّمٌ',
    english: 'Teacher',
    transliteration: 'Mu\'allimun',
    category: 'ism',
    clue: 'Ends with Tanween ( ٌ )',
    explanation: 'Represents a person or profession. The suffix Tanween indicates that this word is indefinite and classified as an Ism.',
    difficulty: 'easy'
  },
  {
    id: 'ism_4',
    arabic: 'بَيْتٌ',
    english: 'House',
    transliteration: 'Baytun',
    category: 'ism',
    clue: 'Ends with Tanween ( ٌ )',
    explanation: 'Baytun represents a place/thing. Nouns of places are Isms and can accept Tanween or the Al- prefix (Al-Baytu).',
    difficulty: 'easy'
  },
  {
    id: 'ism_5',
    arabic: 'جَمِيلٌ',
    english: 'Beautiful',
    transliteration: 'Jameelun',
    category: 'ism',
    clue: 'Adjective with Tanween ( ٌ )',
    explanation: 'Adjectives (Sifah) are classified as Isms in Arabic grammar. They can take Tanween and Al- prefixes.',
    difficulty: 'easy'
  },
  {
    id: 'ism_6',
    arabic: 'قَلَمٌ',
    english: 'Pen',
    transliteration: 'Qalamun',
    category: 'ism',
    clue: 'Ends with Tanween ( ٌ )',
    explanation: 'Qalamun is a noun of instrument. In Arabic, instruments and objects are Isms, marked here by Tanween.',
    difficulty: 'easy'
  },
  {
    id: 'ism_7',
    arabic: 'اَلشَّمْسُ',
    english: 'The Sun',
    transliteration: 'Ash-Shamsu',
    category: 'ism',
    clue: 'Starts with Al- ( الـ )',
    explanation: 'This is a sun letter noun. The "Al-" prefix is assimilated but still written, serving as a decisive marker for an Ism.',
    difficulty: 'medium'
  },
  {
    id: 'ism_8',
    arabic: 'طَالِبَةٌ',
    english: 'Student (female)',
    transliteration: 'Taalibatun',
    category: 'ism',
    clue: 'Ends with Ta Marbutah ( ة ) & Tanween',
    explanation: 'Ta Marbutah (ة) is a feminine marker that exclusively attaches to Isms (nouns/adjectives).',
    difficulty: 'easy'
  },
  {
    id: 'ism_9',
    arabic: 'مَكْتَبَةٌ',
    english: 'Library / Desk',
    transliteration: 'Maktabatun',
    category: 'ism',
    clue: 'Ends with Ta Marbutah ( ة ) & Tanween',
    explanation: 'A noun of place starting with "Ma-" (مَـ) and ending in Ta Marbutah, identifying it as a location Ism.',
    difficulty: 'medium'
  },
  {
    id: 'ism_10',
    arabic: 'هُوَ',
    english: 'He',
    transliteration: 'Huwa',
    category: 'ism',
    clue: 'Personal Pronoun (Dhamir)',
    explanation: 'In Arabic grammar, all personal, demonstrative, and relative pronouns (Dhamir) are classified under the category of Ism.',
    difficulty: 'hard'
  },
  {
    id: 'ism_11',
    arabic: 'هٰذَا',
    english: 'This',
    transliteration: 'Haadha',
    category: 'ism',
    clue: 'Demonstrative Pronoun (Ism Isharah)',
    explanation: 'Demonstrative pronouns used to point at things are nouns (Ism Isharah) in Arabic grammar rules.',
    difficulty: 'hard'
  },
  {
    id: 'ism_12',
    arabic: 'سَفَرٌ',
    english: 'Travel (Noun)',
    transliteration: 'Safarun',
    category: 'ism',
    clue: 'Ends with Tanween ( ٌ )',
    explanation: 'This is a verbal noun (Masdar). Masdars represent the concept of an action without a time element, making them Isms.',
    difficulty: 'hard'
  },

  // --- FI'LS (Verbs - Past, Present, Command) ---
  {
    id: 'fil_1',
    arabic: 'كَتَبَ',
    english: 'He wrote',
    transliteration: 'Kataba',
    category: "fi'l",
    clue: 'Past Tense 3rd Person Male Verb',
    explanation: 'Kataba is a verb indicating a completed action in the past. It cannot take Tanween or Al- prefixes.',
    difficulty: 'easy'
  },
  {
    id: 'fil_2',
    arabic: 'يَكْتُبُ',
    english: 'He writes',
    transliteration: 'Yaktubu',
    category: "fi'l",
    clue: 'Starts with Present Prefix ( يـ )',
    explanation: 'The prefix "Ya-" (يـ) is a Mudhari (present) indicator. This refers to an action occurring in the present or future.',
    difficulty: 'easy'
  },
  {
    id: 'fil_3',
    arabic: 'ذَهَبُوا',
    english: 'They went',
    transliteration: 'Dhahaboo',
    category: "fi'l",
    clue: 'Ends with plural marker ( وا )',
    explanation: 'Dhahaboo is a past-tense verb conjugated for 3rd person masculine plural ("they"), marked by the suffix "Waw-Alif".',
    difficulty: 'medium'
  },
  {
    id: 'fil_4',
    arabic: 'تَقْرَأُ',
    english: 'She reads / You read',
    transliteration: 'Taqra\'u',
    category: "fi'l",
    clue: 'Starts with Present Prefix ( تـ )',
    explanation: 'The prefix "Ta-" (تـ) indicates present tense (Mudhari) for second-person singular male or third-person singular female.',
    difficulty: 'medium'
  },
  {
    id: 'fil_5',
    arabic: 'اِقْرَأْ',
    english: 'Read! (Command)',
    transliteration: 'Iqra\'',
    category: "fi'l",
    clue: 'Imperative Verb (Amr)',
    explanation: 'Iqra\' is an Amr (command verb), instructing someone to perform an action. Command verbs are always Fi\'l.',
    difficulty: 'easy'
  },
  {
    id: 'fil_6',
    arabic: 'سَأُسَافِرُ',
    english: 'I will travel',
    transliteration: 'Sa-usafiru',
    category: "fi'l",
    clue: 'Starts with future marker "Sa-" ( سَـ )',
    explanation: 'The prefix "Sa-" (سَـ) means "will" and attaches exclusively to present tense verbs (Fi\'l Mudhari) to denote the near future.',
    difficulty: 'hard'
  },
  {
    id: 'fil_7',
    arabic: 'أَكَلْتُ',
    english: 'I ate',
    transliteration: 'Akaltu',
    category: "fi'l",
    clue: 'Ends with past subject suffix ( تُ )',
    explanation: 'The suffix "-tu" (تُ) represents the first-person singular subject pronoun ("I") bound directly to a past tense verb.',
    difficulty: 'medium'
  },
  {
    id: 'fil_8',
    arabic: 'نَدْخُلُ',
    english: 'We enter',
    transliteration: 'Nadkhulu',
    category: "fi'l",
    clue: 'Starts with Present Prefix ( نـ )',
    explanation: 'The prefix "Na-" (نـ) is the present tense indicator for "We" (Nahnu). It is a verb indicating ongoing action.',
    difficulty: 'medium'
  },
  {
    id: 'fil_9',
    arabic: 'قَدْ جَاءَ',
    english: 'Has indeed come',
    transliteration: 'Qad Jaa\'a',
    category: "fi'l",
    clue: 'Preceded by assertion "Qad" ( قَدْ )',
    explanation: 'The word "Qad" (قَدْ) is a particle that exclusively precedes verbs (Fi\'l) to indicate certainty or proximity.',
    difficulty: 'hard'
  },
  {
    id: 'fil_10',
    arabic: 'اِعْمَلْ',
    english: 'Work! (Command)',
    transliteration: 'I\'mal',
    category: "fi'l",
    clue: 'Imperative Verb (Amr) with Sukoon',
    explanation: 'This is an imperative verb (Amr) ending with a Sukoon, used to give commands to a single male.',
    difficulty: 'medium'
  },

  // --- HARFS (Particles, Prepositions, Conjunctions) ---
  {
    id: 'harf_1',
    arabic: 'فِي',
    english: 'In / Inside',
    transliteration: 'Fee',
    category: 'harf',
    clue: 'Preposition of place (Harf Jarr)',
    explanation: 'Fee is a preposition (Harf Jarr). It has no independent meaning unless it precedes an Ism, which it makes Genitive (Kasrah).',
    difficulty: 'easy'
  },
  {
    id: 'harf_2',
    arabic: 'مِنْ',
    english: 'From',
    transliteration: 'Min',
    category: 'harf',
    clue: 'Preposition (Harf Jarr)',
    explanation: 'Min is a fundamental preposition. Like all prepositions, it is a Harf and cannot accept markers of nouns or verbs.',
    difficulty: 'easy'
  },
  {
    id: 'harf_3',
    arabic: 'عَلَى',
    english: 'On / Upon',
    transliteration: 'Alaa',
    category: 'harf',
    clue: 'Preposition (Harf Jarr)',
    explanation: 'Alaa is a preposition that causes the following noun to take a Kasrah (genitive case). It belongs to the Harf category.',
    difficulty: 'easy'
  },
  {
    id: 'harf_4',
    arabic: 'إِلَى',
    english: 'To / Towards',
    transliteration: 'Ilaa',
    category: 'harf',
    clue: 'Preposition (Harf Jarr)',
    explanation: 'Ilaa is a preposition indicating direction. It requires a noun to follow it to complete its sense.',
    difficulty: 'easy'
  },
  {
    id: 'harf_5',
    arabic: 'وَ',
    english: 'And',
    transliteration: 'Wa',
    category: 'harf',
    clue: 'Conjunction (Harf \'Atf)',
    explanation: 'Wa is a single-letter conjunction (and) used to connect words or sentences. It is a Harf that attaches directly to the next word.',
    difficulty: 'medium'
  },
  {
    id: 'harf_6',
    arabic: 'ثُمَّ',
    english: 'Then / Afterwards',
    transliteration: 'Thumma',
    category: 'harf',
    clue: 'Conjunction (Harf \'Atf)',
    explanation: 'Thumma is a conjunction indicating sequential action with a delay. Conjunctions are grouped under Harf.',
    difficulty: 'medium'
  },
  {
    id: 'harf_7',
    arabic: 'لَا',
    english: 'No / Not',
    transliteration: 'Laa',
    category: 'harf',
    clue: 'Negation Particle',
    explanation: 'Laa is a particle of negation. It can precede both nouns and verbs to negate meaning and is categorized as a Harf.',
    difficulty: 'medium'
  },
  {
    id: 'harf_8',
    arabic: 'إِنَّ',
    english: 'Indeed / Surely',
    transliteration: 'Inna',
    category: 'harf',
    clue: 'Emphasis Particle',
    explanation: 'Inna is an accusative particle (Harf Nasb) used for absolute emphasis at the beginning of a nominal sentence.',
    difficulty: 'hard'
  },
  {
    id: 'harf_9',
    arabic: 'بِـ',
    english: 'By / With / In',
    transliteration: 'Bi',
    category: 'harf',
    clue: 'Bound Preposition (Harf Jarr)',
    explanation: 'A single-letter preposition "Bi-" that attaches directly as a prefix to a noun. Since it is a preposition, it is a Harf.',
    difficulty: 'medium'
  },
  {
    id: 'harf_10',
    arabic: 'لَمْ',
    english: 'Did not (Negation)',
    transliteration: 'Lam',
    category: 'harf',
    clue: 'Jussive Negation Particle',
    explanation: 'Lam is a particle that negates present verbs and shifts their tense to the past. It is a Harf.',
    difficulty: 'hard'
  }
];

export const GAME_MODULES: GameModule[] = [
  {
    id: 'mod_1',
    name: "Module 1: Ism vs. Fi'l",
    description: "Learn to distinguish between Arabic Nouns (Ism) and Verbs (Fi'l) using basic markers like Tanween and present-tense prefixes.",
    difficulty: "Beginner",
    categories: ['ism', "fi'l"],
    words: [
      'ism_1', 'ism_2', 'ism_3', 'ism_4', 'ism_5', 'ism_6', 'ism_8',
      'fil_1', 'fil_2', 'fil_4', 'fil_5', 'fil_7', 'fil_8', 'fil_10'
    ]
  },
  {
    id: 'mod_2',
    name: "Module 2: Ism vs. Fi'l vs. Harf",
    description: "Introduce Particles (Harf) such as prepositions and conjunctions, expanding your knowledge to all three Arabic parts of speech.",
    difficulty: "Intermediate",
    categories: ['ism', "fi'l", 'harf'],
    words: [
      'ism_1', 'ism_2', 'ism_3', 'ism_4', 'ism_6', 'ism_7', 'ism_9',
      'fil_1', 'fil_2', 'fil_3', 'fil_5', 'fil_8',
      'harf_1', 'harf_2', 'harf_3', 'harf_4', 'harf_5', 'harf_9'
    ]
  },
  {
    id: 'mod_3',
    name: "Module 3: Advanced Clues Challenge",
    description: "Test your mastery with trickier indicators like pronouns (Ism), future prefixes (Fi'l), assertion particles, and complex prepositions.",
    difficulty: "Advanced",
    categories: ['ism', "fi'l", 'harf'],
    words: [
      'ism_5', 'ism_7', 'ism_10', 'ism_11', 'ism_12',
      'fil_3', 'fil_6', 'fil_7', 'fil_9', 'fil_10',
      'harf_5', 'harf_6', 'harf_7', 'harf_8', 'harf_10'
    ]
  }
];
