/**
 * ecs-data.js
 * Curated official ICAP English Communication Skills (ECS) question bank
 * aligned strictly with the 110-minute Aptis/ICAP ECS specification:
 *  - Core (25 min): 25 Grammar MCQs (3 options) + 25 Vocabulary items (4 subtypes)
 *  - Reading (35 min): Part 1 (5x 3-opt sentences), Part 2 (2x 6-sentence cohesion),
 *    Part 3 (4 speakers / 7 statements), Part 4 (~750-word passage, 7 paras / 8 headings)
 *  - Writing (50 min): Part 1 (5 word-level), Part 2 (20-30w), Part 3 (3x 30-40w),
 *    Part 4 (40-50w informal + 120-150w formal email on same announcement)
 */

export const GRAMMAR_TOPICS = [
  'Subject-Verb Agreement',
  'Verb Tenses & Aspect',
  'Prepositions & Particles',
  'Articles & Determiners',
  'Conditionals',
  'Modals & Obligation',
  'Passive Voice',
  'Relative Clauses',
  'Gerunds & Infinitives',
  'Pronouns & Reference',
  'Comparatives & Superlatives',
  'Reported Speech',
  'Formal Register & Redundancy'
];

// 25 Official-Style Exam Grammar Questions (3 options each) + Extra Practice Bank across 13 topics
export const GRAMMAR_BANK = [
  // 1-2: Subject-Verb Agreement
  {
    id: 'gram_01',
    topic: 'Subject-Verb Agreement',
    prompt: 'Neither the engagement manager nor the audit juniors _____ reviewed the revised schedule yet.',
    options: ['have', 'has', 'is'],
    correctIndex: 0,
    explanation: 'With "neither...nor", the verb agrees with the closer subject ("audit juniors", plural -> "have").'
  },
  {
    id: 'gram_02',
    topic: 'Subject-Verb Agreement',
    prompt: 'A complete set of signed bank confirmations _____ required before closing the working papers.',
    options: ['are', 'is', 'were'],
    correctIndex: 1,
    explanation: 'The head noun is singular ("A complete set"), so it takes the singular verb "is".'
  },
  // 3-4: Verb Tenses & Aspect
  {
    id: 'gram_03',
    topic: 'Verb Tenses & Aspect',
    prompt: 'The external auditors _____ the warehouse inventory before the factory manager arrived.',
    options: ['had already counted', 'have already count', 'already counting'],
    correctIndex: 0,
    explanation: 'Past perfect ("had already counted") expresses an action completed prior to another past action ("arrived").'
  },
  {
    id: 'gram_04',
    topic: 'Verb Tenses & Aspect',
    prompt: 'Since March 2024, our tax department _____ quarterly compliance alerts to all corporate clients.',
    options: ['sends', 'has been sending', 'was sending'],
    correctIndex: 1,
    explanation: '"Since March 2024" links a past starting point to the present, requiring present perfect continuous ("has been sending").'
  },
  // 5-6: Prepositions & Particles
  {
    id: 'gram_05',
    topic: 'Prepositions & Particles',
    prompt: 'All trainees must comply _____ the updated confidentiality policy effective immediately.',
    options: ['to', 'with', 'for'],
    correctIndex: 1,
    explanation: 'The verb "comply" always collocates with the preposition "with" (comply with).'
  },
  {
    id: 'gram_06',
    topic: 'Prepositions & Particles',
    prompt: 'During the briefing, the partner emphasized the need to refrain _____ speculative estimates.',
    options: ['from', 'against', 'off'],
    correctIndex: 0,
    explanation: '"Refrain" takes the preposition "from" (refrain from doing something).'
  },
  // 7-8: Articles & Determiners
  {
    id: 'gram_07',
    topic: 'Articles & Determiners',
    prompt: 'Preparing _____ accurate cash flow forecast requires verified customer collection data.',
    options: ['a', 'an', 'the'],
    correctIndex: 1,
    explanation: '"Accurate" begins with a vowel sound, so the indefinite article is "an".'
  },
  {
    id: 'gram_08',
    topic: 'Articles & Determiners',
    prompt: '_____ information provided in the footnote was insufficient for materiality testing.',
    options: ['The', 'An', 'Many'],
    correctIndex: 0,
    explanation: '"Information" is uncountable and specific here ("provided in the footnote"), requiring "The".'
  },
  // 9-10: Conditionals
  {
    id: 'gram_09',
    topic: 'Conditionals',
    prompt: 'If the supplier had submitted the invoice earlier, the payment _____ processed yesterday.',
    options: ['would be', 'would have been', 'will have been'],
    correctIndex: 1,
    explanation: 'Third conditional ("If + past perfect") requires "would have + past participle" ("would have been").'
  },
  {
    id: 'gram_10',
    topic: 'Conditionals',
    prompt: 'Should management fail to resolve the discrepancy, the firm _____ issue a qualified opinion.',
    options: ['may', 'had', 'did'],
    correctIndex: 0,
    explanation: 'Inverted first conditional ("Should + subject + V1") pairs naturally with modal "may" or "will".'
  },
  // 11-12: Modals & Obligation
  {
    id: 'gram_11',
    topic: 'Modals & Obligation',
    prompt: 'Candidates _____ bring valid photo identification to enter the computer-based examination hall.',
    options: ['must', 'might', 'could to'],
    correctIndex: 0,
    explanation: '"Must" expresses strict mandatory obligation without "to".'
  },
  {
    id: 'gram_12',
    topic: 'Modals & Obligation',
    prompt: 'You _____ reprint the entire annexure because the digital summary already includes those figures.',
    options: ['must not', 'need not', 'cannot to'],
    correctIndex: 1,
    explanation: '"Need not" expresses lack of necessity, whereas "must not" expresses prohibition.'
  },
  // 13-14: Passive Voice
  {
    id: 'gram_13',
    topic: 'Passive Voice',
    prompt: 'Every related-party transaction _____ independently by the audit committee next week.',
    options: ['will review', 'will be reviewed', 'has reviewed'],
    correctIndex: 1,
    explanation: 'The subject ("transaction") receives the action in the future passive: "will be reviewed".'
  },
  {
    id: 'gram_14',
    topic: 'Passive Voice',
    prompt: 'Several obsolete inventory items _____ written down to net realizable value last quarter.',
    options: ['were', 'was', 'have'],
    correctIndex: 0,
    explanation: 'Plural subject ("items") with completed past marker ("last quarter") takes plural passive "were".'
  },
  // 15-16: Relative Clauses
  {
    id: 'gram_15',
    topic: 'Relative Clauses',
    prompt: 'The revised regulation, _____ takes effect in July, expands mandatory ESG disclosures.',
    options: ['which', 'that', 'whom'],
    correctIndex: 0,
    explanation: 'Non-defining relative clauses enclosed in commas use "which" (not "that") for things.'
  },
  {
    id: 'gram_16',
    topic: 'Relative Clauses',
    prompt: 'The regional director _____ signature appears on the authorization memo has retired.',
    options: ['who', 'whose', 'which'],
    correctIndex: 1,
    explanation: '"Whose" shows possession linking "director" and "signature".'
  },
  // 17-18: Gerunds & Infinitives
  {
    id: 'gram_17',
    topic: 'Gerunds & Infinitives',
    prompt: 'The finance controller objected to _____ the quarterly projection without verified payroll figures.',
    options: ['publish', 'publishing', 'published'],
    correctIndex: 1,
    explanation: 'In "object to", "to" is a preposition and must be followed by a gerund ("publishing").'
  },
  {
    id: 'gram_18',
    topic: 'Gerunds & Infinitives',
    prompt: 'Our team decided _____ a concise executive summary before circulating the full workbook.',
    options: ['to prepare', 'preparing', 'prepare'],
    correctIndex: 0,
    explanation: 'The verb "decide" is followed by a to-infinitive ("to prepare").'
  },
  // 19-20: Pronouns & Reference
  {
    id: 'gram_19',
    topic: 'Pronouns & Reference',
    prompt: 'The final reconciliation memorandum was drafted jointly by Tariq and _____.',
    options: ['myself', 'me', 'I'],
    correctIndex: 1,
    explanation: 'After a preposition ("by"), use the object pronoun "me", not "myself" or "I".'
  },
  {
    id: 'gram_20',
    topic: 'Pronouns & Reference',
    prompt: 'Each branch office must submit _____ monthly expense return by the fifth working day.',
    options: ['its', 'their', 'it\'s'],
    correctIndex: 0,
    explanation: '"Each branch office" is singular, requiring the possessive determiner "its" (no apostrophe).'
  },
  // 21-22: Comparatives & Superlatives
  {
    id: 'gram_21',
    topic: 'Comparatives & Superlatives',
    prompt: 'The automated reconciliation module proved far _____ than the manual spreadsheet review.',
    options: ['more reliable', 'most reliable', 'reliabler'],
    correctIndex: 0,
    explanation: 'Comparing two methods requires the comparative form "more reliable".'
  },
  {
    id: 'gram_22',
    topic: 'Comparatives & Superlatives',
    prompt: 'Of all the branches audited this year, Lahore recorded the _____ variance rate.',
    options: ['lower', 'lowest', 'most low'],
    correctIndex: 1,
    explanation: 'Comparing three or more branches takes the superlative "lowest".'
  },
  // 23-24: Reported Speech
  {
    id: 'gram_23',
    topic: 'Reported Speech',
    prompt: 'The chief accountant confirmed that the supporting vouchers _____ uploaded the previous evening.',
    options: ['had been', 'are being', 'will be'],
    correctIndex: 0,
    explanation: 'In reported speech after a past reporting verb ("confirmed"), past/present perfect shifts to past perfect ("had been").'
  },
  {
    id: 'gram_24',
    topic: 'Reported Speech',
    prompt: 'The invigilator reminded candidates _____ their desks until all workstations locked.',
    options: ['not to leave', 'to not leaving', 'do not leave'],
    correctIndex: 0,
    explanation: 'Reported commands/reminders follow the pattern "remind + object + not to + V1".'
  },
  // 25: Formal Register & Redundancy
  {
    id: 'gram_25',
    topic: 'Formal Register & Redundancy',
    prompt: 'We will _____ your clarification request as soon as the tax partner signs the file.',
    options: ['revert back to', 'respond to', 'reply back to'],
    correctIndex: 1,
    explanation: '"Revert back" and "reply back" are redundant; "respond to" is clear and formal.'
  },
  // Additional items so all 13 topics have >= 3 questions in Practice Centre
  {
    id: 'gram_26',
    topic: 'Subject-Verb Agreement',
    prompt: 'Every employee, including contract consultants, _____ required to complete the ethics module.',
    options: ['is', 'are', 'were'],
    correctIndex: 0,
    explanation: 'Phrases introduced by "including" do not change the singular subject "Every employee".'
  },
  {
    id: 'gram_27',
    topic: 'Verb Tenses & Aspect',
    prompt: 'By the time the quarterly board packet is printed, the analysts _____ all variances.',
    options: ['will have verified', 'have verify', 'were verifying'],
    correctIndex: 0,
    explanation: 'Future perfect ("will have verified") marks completion before a future reference point.'
  },
  {
    id: 'gram_28',
    topic: 'Prepositions & Particles',
    prompt: 'The client expressed serious concern _____ the delay in issuing the clearance certificate.',
    options: ['regarding', 'about of', 'with over'],
    correctIndex: 0,
    explanation: '"Concern regarding" is concise and standard in business English.'
  },
  {
    id: 'gram_29',
    topic: 'Articles & Determiners',
    prompt: 'Ms. Hina was appointed _____ lead coordinator for the student orientation.',
    options: ['an', 'a', 'the'],
    correctIndex: 2,
    explanation: 'Specific unique role in a committee takes "the" (or zero article in formal titles, while "the" fits the options).'
  },
  {
    id: 'gram_30',
    topic: 'Conditionals',
    prompt: 'Unless the documentation _____ verified by Friday, the application will move to the next cycle.',
    options: ['is', 'will be', 'were'],
    correctIndex: 0,
    explanation: 'Conditional clauses introduced by "unless" use present simple ("is") for future possibility.'
  },
  {
    id: 'gram_31',
    topic: 'Modals & Obligation',
    prompt: 'The shipping invoice _____ have been misplaced in transit, as customs has no record of it.',
    options: ['must', 'should to', 'ought'],
    correctIndex: 0,
    explanation: '"Must have + past participle" expresses a strong logical deduction about a past event.'
  },
  {
    id: 'gram_32',
    topic: 'Passive Voice',
    prompt: 'All candidate appeals are currently _____ by the examination review panel.',
    options: ['being assessed', 'assessing', 'been assessed'],
    correctIndex: 0,
    explanation: 'Present continuous passive requires "are being + past participle".'
  },
  {
    id: 'gram_33',
    topic: 'Relative Clauses',
    prompt: 'Candidates _____ submit incomplete forms will receive an automated reminder.',
    options: ['who', 'which', 'whom'],
    correctIndex: 0,
    explanation: 'Subject relative pronoun referring to people ("Candidates") is "who".'
  },
  {
    id: 'gram_34',
    topic: 'Gerunds & Infinitives',
    prompt: 'We look forward to _____ your feedback on the proposed training calendar.',
    options: ['receive', 'receiving', 'received'],
    correctIndex: 1,
    explanation: '"Look forward to" ends in the preposition "to", so it must take the gerund "receiving".'
  },
  {
    id: 'gram_35',
    topic: 'Pronouns & Reference',
    prompt: 'Between you and _____, the revised timetable allows far better revision balance.',
    options: ['me', 'I', 'myself'],
    correctIndex: 0,
    explanation: 'Prepositions such as "between" always take object pronouns ("you and me").'
  },
  {
    id: 'gram_36',
    topic: 'Comparatives & Superlatives',
    prompt: 'The clearer the project brief is, the _____ questions the junior staff will ask.',
    options: ['fewer', 'less', 'fewest'],
    correctIndex: 0,
    explanation: '"Questions" is a countable plural noun, so use "fewer" rather than "less".'
  },
  {
    id: 'gram_37',
    topic: 'Reported Speech',
    prompt: 'The supervisor asked whether the draft report _____ ready for client circulation.',
    options: ['was', 'is it', 'has'],
    correctIndex: 0,
    explanation: 'Indirect yes/no questions use statement word order and backshifted past tense ("was").'
  },
  {
    id: 'gram_38',
    topic: 'Formal Register & Redundancy',
    prompt: 'During yesterday\'s meeting, the committee _____ the proposed fee structure thoroughly.',
    options: ['discussed', 'discussed about', 'talked'],
    correctIndex: 0,
    explanation: '"Discuss" is transitive and never takes "about".'
  },
  {
    id: 'gram_39',
    topic: 'Formal Register & Redundancy',
    prompt: 'I _____ with the external reviewer\'s assessment of the control weakness.',
    options: ['am agree', 'agree', 'agreed with am'],
    correctIndex: 1,
    explanation: '"Agree" is a verb, never an adjective following "am".'
  }
];

// 25 Official-Style Vocabulary Questions across the 4 ICAP/Aptis subtypes
export const VOCAB_EXAM_BANK = [
  // Subtype 1: Word Matching (Synonyms) — 6 items
  {
    id: 'voc_01',
    subtype: 'Word Matching',
    prompt: 'Select the word closest in meaning to: "Substantial"',
    options: ['Minor', 'Significant', 'Temporary', 'Uncertain'],
    correctIndex: 1,
    explanation: '"Substantial" means large in amount, importance, or significance.',
    romanUrdu: 'Ahem ya bari miqdar mein.'
  },
  {
    id: 'voc_02',
    subtype: 'Word Matching',
    prompt: 'Select the word closest in meaning to: "Verify"',
    options: ['Confirm', 'Delay', 'Conceal', 'Assume'],
    correctIndex: 0,
    explanation: '"Verify" means to check and confirm that facts or figures are accurate.',
    romanUrdu: 'Tasdeeq karna.'
  },
  {
    id: 'voc_03',
    subtype: 'Word Matching',
    prompt: 'Select the word closest in meaning to: "Mitigate"',
    options: ['Worsen', 'Reduce', 'Ignore', 'Duplicate'],
    correctIndex: 1,
    explanation: '"Mitigate" means to make a risk or problem less severe.',
    romanUrdu: 'Shiddat ya khatray ko kam karna.'
  },
  {
    id: 'voc_04',
    subtype: 'Word Matching',
    prompt: 'Select the word closest in meaning to: "Feasible"',
    options: ['Workable', 'Illegal', 'Outdated', 'Rigid'],
    correctIndex: 0,
    explanation: '"Feasible" means practical and possible to achieve.',
    romanUrdu: 'Qabil-e-amal ya mumkin.'
  },
  {
    id: 'voc_05',
    subtype: 'Word Matching',
    prompt: 'Select the word closest in meaning to: "Discrepancy"',
    options: ['Agreement', 'Mismatch', 'Promotion', 'Routine'],
    correctIndex: 1,
    explanation: '"Discrepancy" refers to an unexpected difference or mismatch between records.',
    romanUrdu: 'Records mein farq ya tazad.'
  },
  {
    id: 'voc_06',
    subtype: 'Word Matching',
    prompt: 'Select the word closest in meaning to: "Concise"',
    options: ['Brief and clear', 'Overly long', 'Informal', 'Repetitive'],
    correctIndex: 0,
    explanation: '"Concise" means expressing clear meaning in few well-chosen words.',
    romanUrdu: 'Mukhtasar aur jame.'
  },

  // Subtype 2: Word Definitions — 6 items
  {
    id: 'voc_07',
    subtype: 'Word Definitions',
    prompt: 'Choose the word that matches this definition: "A failure to include something that should have been recorded."',
    options: ['Omission', 'Allocation', 'Endorsement', 'Consensus'],
    correctIndex: 0,
    explanation: 'An "omission" is something left out or excluded.',
    romanUrdu: 'Kisi cheez ka reh jana ya chhoot jana.'
  },
  {
    id: 'voc_08',
    subtype: 'Word Definitions',
    prompt: 'Choose the word that matches this definition: "Using careful judgment to avoid overstating income or assets."',
    options: ['Prudence', 'Ambiguity', 'Complacency', 'Inflation'],
    correctIndex: 0,
    explanation: '"Prudence" is cautious, conservative professional judgment.',
    romanUrdu: 'Ehtiyaat aur samajhdari.'
  },
  {
    id: 'voc_09',
    subtype: 'Word Definitions',
    prompt: 'Choose the word that matches this definition: "To repay a staff member for money spent on official business."',
    options: ['Withhold', 'Reimburse', 'Forfeit', 'Estimate'],
    correctIndex: 1,
    explanation: '"Reimburse" means to repay someone for incurred expenses.',
    romanUrdu: 'Kharch ki gayi raqam wapas ada karna.'
  },
  {
    id: 'voc_10',
    subtype: 'Word Definitions',
    prompt: 'Choose the word that matches this definition: "Written rules or laws enacted by a legislative or regulatory authority."',
    options: ['Statute', 'Rumor', 'Draft', 'Conjecture'],
    correctIndex: 0,
    explanation: 'A "statute" is a formal written law or statutory regulation.',
    romanUrdu: 'Qanooni dastoor ya aain.'
  },
  {
    id: 'voc_11',
    subtype: 'Word Definitions',
    prompt: 'Choose the word that matches this definition: "Able to be checked and traced back to original supporting evidence."',
    options: ['Verifiable', 'Arbitrary', 'Speculative', 'Subjective'],
    correctIndex: 0,
    explanation: '"Verifiable" means capable of being proven true with evidence.',
    romanUrdu: 'Saboot se tasdeeq shuda.'
  },
  {
    id: 'voc_12',
    subtype: 'Word Definitions',
    prompt: 'Choose the word that matches this definition: "To formally give up or move a meeting or deadline to a later time."',
    options: ['Defer', 'Accelerate', 'Audit', 'Compile'],
    correctIndex: 0,
    explanation: '"Defer" means to postpone or put off to a later date.',
    romanUrdu: 'Multavi karna.'
  },

  // Subtype 3: Word Usage in Context — 7 items
  {
    id: 'voc_13',
    subtype: 'Word Usage',
    prompt: 'Complete the sentence: "The team could not _____ the supplier balance because three credit notes were missing."',
    options: ['reconcile', 'exaggerate', 'abandon', 'negotiate'],
    correctIndex: 0,
    explanation: 'You "reconcile" two financial balances or statements so they agree.',
    romanUrdu: 'Do khaton ka hisab barabar karna.'
  },
  {
    id: 'voc_14',
    subtype: 'Word Usage',
    prompt: 'Complete the sentence: "Management must _____ sufficient evidence before recognizing revenue on long-term contracts."',
    options: ['obtain', 'ignore', 'speculate', 'dismiss'],
    correctIndex: 0,
    explanation: '"Obtain evidence" is the standard formal collocation.',
    romanUrdu: 'Saboot haasil karna.'
  },
  {
    id: 'voc_15',
    subtype: 'Word Usage',
    prompt: 'Complete the sentence: "Strict internal controls help _____ the likelihood of duplicate vendor payments."',
    options: ['minimize', 'provoke', 'complicate', 'disrupt'],
    correctIndex: 0,
    explanation: 'Controls aim to "minimize" risk or error likelihood.',
    romanUrdu: 'Kam se kam karna.'
  },
  {
    id: 'voc_16',
    subtype: 'Word Usage',
    prompt: 'Complete the sentence: "Because the factory equipment is damaged beyond repair, its value has suffered severe _____."',
    options: ['impairment', 'appreciation', 'promotion', 'liquidity'],
    correctIndex: 0,
    explanation: 'Permanent loss in asset recoverable value is "impairment".',
    romanUrdu: 'Asset ki qeemat mein kami.'
  },
  {
    id: 'voc_17',
    subtype: 'Word Usage',
    prompt: 'Complete the sentence: "All trainees are expected to maintain professional _____ when questioning client assumptions."',
    options: ['skepticism', 'hostility', 'hesitation', 'indifference'],
    correctIndex: 0,
    explanation: '"Professional skepticism" is questioning critically without hostility.',
    romanUrdu: 'Tehqeeqi aur mohtaat rawaiya.'
  },
  {
    id: 'voc_18',
    subtype: 'Word Usage',
    prompt: 'Complete the sentence: "Please _____ the attached appendix carefully prior to tomorrow\'s committee review."',
    options: ['examine', 'glance', 'skip', 'forfeit'],
    correctIndex: 0,
    explanation: '"Examine" matches formal careful inspection of a document.',
    romanUrdu: 'Ghor se jaiza lena.'
  },
  {
    id: 'voc_19',
    subtype: 'Word Usage',
    prompt: 'Complete the sentence: "Due to rapid expansion, the regional office needs to _____ additional workspace next month."',
    options: ['acquire', 'dispose', 'decline', 'withdraw'],
    correctIndex: 0,
    explanation: '"Acquire" means to obtain or secure an asset/facility.',
    romanUrdu: 'Haasil karna.'
  },

  // Subtype 4: Word Pairs & Collocations — 6 items
  {
    id: 'voc_20',
    subtype: 'Collocations & Pairs',
    prompt: 'Choose the natural word that completes the collocation: "_____ a deadline"',
    options: ['meet', 'win', 'earn', 'do'],
    correctIndex: 0,
    explanation: 'Standard English collocation is "meet a deadline" (not win or do).',
    romanUrdu: 'Waqt ki pabandi poori karna.'
  },
  {
    id: 'voc_21',
    subtype: 'Collocations & Pairs',
    prompt: 'Choose the natural word that completes the collocation: "conduct an _____"',
    options: ['audit', 'homework', 'advice', 'luggage'],
    correctIndex: 0,
    explanation: 'We "conduct an audit / investigation / review".',
    romanUrdu: 'Audit ya tehqeeq karna.'
  },
  {
    id: 'voc_22',
    subtype: 'Collocations & Pairs',
    prompt: 'Choose the natural word that completes the collocation: "_____ an informed decision"',
    options: ['make', 'create', 'manufacture', 'build'],
    correctIndex: 0,
    explanation: 'You always "make a decision" (never create/build a decision).',
    romanUrdu: 'Soch samajh kar faisla karna.'
  },
  {
    id: 'voc_23',
    subtype: 'Collocations & Pairs',
    prompt: 'Choose the natural word that completes the collocation: "exercise _____ judgment"',
    options: ['sound', 'heavy', 'tall', 'loud'],
    correctIndex: 0,
    explanation: '"Sound judgment" is an established formal collocation.',
    romanUrdu: 'Munasib aur pukhta faisla karna.'
  },
  {
    id: 'voc_24',
    subtype: 'Collocations & Pairs',
    prompt: 'Choose the natural word that completes the collocation: "_____ compliance with standards"',
    options: ['ensure', 'insure', 'assure', 'endure'],
    correctIndex: 0,
    explanation: '"Ensure compliance" means to make certain that rules are followed.',
    romanUrdu: 'Pabandi yaqeeni banana.'
  },
  {
    id: 'voc_25',
    subtype: 'Collocations & Pairs',
    prompt: 'Choose the natural word that completes the collocation: "draw a clear _____"',
    options: ['distinction', 'decision', 'permission', 'addition'],
    correctIndex: 0,
    explanation: '"Draw a clear distinction" means clearly separating two concepts.',
    romanUrdu: 'Wazeh farq bayan karna.'
  }
];

export const VOCAB_STUDY_CARDS = [
  { word: 'Reconcile', category: 'Accounting & Audit', definition: 'To compare two sets of financial records so they match accurately.', romanUrdu: 'Do records ka hisab barabar karna.', example: 'Please reconcile the cash book with the monthly bank statement.', audioText: 'Reconcile. Please reconcile the cash book with the monthly bank statement.' },
  { word: 'Mitigate', category: 'Risk Management', definition: 'To reduce the severity or impact of a risk or loss.', romanUrdu: 'Khatray ya nuqsan ki shiddat kam karna.', example: 'Dual authorization helps mitigate the risk of unauthorized transfers.', audioText: 'Mitigate. Dual authorization helps mitigate the risk of unauthorized transfers.' },
  { word: 'Substantiate', category: 'Evidence & Assurance', definition: 'To provide supporting documentary evidence that proves a claim.', romanUrdu: 'Saboot ke sath kisi baat ki tasdeeq karna.', example: 'Clients must substantiate travel expenses with original receipts.', audioText: 'Substantiate. Clients must substantiate travel expenses with original receipts.' },
  { word: 'Prudence', category: 'Conceptual Framework', definition: 'Exercising caution under uncertainty so assets and income are not overstated.', romanUrdu: 'Ehtiyaat aur samajhdari baratna.', example: 'Prudence requires recognizing expected credit losses promptly.', audioText: 'Prudence. Prudence requires recognizing expected credit losses promptly.' },
  { word: 'Discrepancy', category: 'Reporting & Review', definition: 'An unexpected difference between two figures or accounts that should agree.', romanUrdu: 'Do records ke darmiyan farq ya ghalati.', example: 'The team investigated the PKR 120,000 discrepancy in inventory.', audioText: 'Discrepancy. The team investigated the discrepancy in inventory.' },
  { word: 'Omission', category: 'Compliance & Accuracy', definition: 'Leaving out an item or fact that ought to have been included.', romanUrdu: 'Kisi zaroori cheez ka darj hone se reh jana.', example: 'A material omission can mislead readers of financial statements.', audioText: 'Omission. A material omission can mislead readers of financial statements.' },
  { word: 'Feasible', category: 'Business Decisions', definition: 'Practical and possible to implement given available resources.', romanUrdu: 'Amali taur par mumkin aur munasib.', example: 'Opening an evening study centre proved financially feasible.', audioText: 'Feasible. Opening an evening study centre proved financially feasible.' },
  { word: 'Concise', category: 'Executive Writing', definition: 'Giving clear, complete information in as few words as necessary.', romanUrdu: 'Mukhtasar magar jame.', example: 'Write a concise memo summarizing the tax notice before noon.', audioText: 'Concise. Write a concise memo summarizing the tax notice before noon.' }
];

// Official ICAP ECS Reading Structure (4 Parts)
export const READING_EXAM_SET = {
  part1: {
    title: 'Part 1: Sentence Comprehension',
    instructions: 'Choose the most appropriate word to complete each of the 5 sentences.',
    questions: [
      {
        id: 'r1_01',
        prompt: 'Because the library closes early on Fridays, candidates should _____ their reference manuals before 4:00 p.m.',
        options: ['borrow', 'invent', 'resign'],
        correctIndex: 0,
        explanation: 'You "borrow" reference manuals from a library.'
      },
      {
        id: 'r1_02',
        prompt: 'The internship coordinator sent a brief message to _____ everyone of Friday\'s schedule change.',
        options: ['inform', 'repair', 'donate'],
        correctIndex: 0,
        explanation: '"Inform" means to notify people about an update.'
      },
      {
        id: 'r1_03',
        prompt: 'Although the software update took two hours, it noticeably _____ the report export speed.',
        options: ['improved', 'cancelled', 'borrowed'],
        correctIndex: 0,
        explanation: '"Improved" logically matches a beneficial update result.'
      },
      {
        id: 'r1_04',
        prompt: 'Before signing the lease agreement, read every clause carefully to avoid future _____.',
        options: ['misunderstandings', 'celebrations', 'destinations'],
        correctIndex: 0,
        explanation: 'Careful reading prevents "misunderstandings".'
      },
      {
        id: 'r1_05',
        prompt: 'Our branch manager is away on leave today, so her deputy will _____ the client call.',
        options: ['attend', 'postpone', 'forget'],
        correctIndex: 0,
        explanation: 'A deputy "attends" the call in the manager\'s absence.'
      }
    ]
  },
  part2: {
    title: 'Part 2: Text Cohesion',
    instructions: 'Two separate ordering tasks. Sentence 1 is fixed in each task. Arrange Sentences 2–6 into the most logical sequence.',
    tasks: [
      {
        id: 'r2_t1',
        title: 'Task 2A: Preparing for a Digital Assessment Centre',
        fixedFirstSentence: '1. Candidates attending a digital examination centre should review the check-in checklist at least twenty-four hours in advance.',
        // Shuffled items with canonical correctOrder rank (0..4)
        sentences: [
          { id: 't1_s3', text: 'Finally, once seated at the assigned workstation, test the keyboard and adjust the screen brightness before starting.', correctPosition: 4 },
          { id: 't1_s1', text: 'This early check ensures that you carry both your printed admit card and valid photo identification.', correctPosition: 0 },
          { id: 't1_s4', text: 'After verification, invigilators will guide candidates to secure lockers for mobile phones and smartwatches.', correctPosition: 2 },
          { id: 't1_s2', text: 'On examination day, aim to reach the venue thirty minutes before registration closes to complete identity verification calmly.', correctPosition: 1 },
          { id: 't1_s5', text: 'With personal belongings stored safely, candidates enter the quiet testing room ten minutes prior to login.', correctPosition: 3 }
        ],
        explanation: 'Order: Early checklist (admit card & ID) -> Arriving 30 min early for verification -> Placing phones in lockers -> Entering testing room -> Adjusting workstation before start.'
      },
      {
        id: 'r2_t2',
        title: 'Task 2B: Launching a Campus Paperless Billing System',
        fixedFirstSentence: '1. Last autumn, Greenfield College replaced its printed tuition receipts with an automated digital billing portal.',
        sentences: [
          { id: 't2_s4', text: 'Within two months of that training week, help-desk queues dropped by nearly seventy percent.', correctPosition: 3 },
          { id: 't2_s2', text: 'To resolve those early problems, the finance office hosted short drop-in workshops for students and parents.', correctPosition: 1 },
          { id: 't2_s1', text: 'During the first week, however, several students struggled to locate their downloadable payment confirmations.', correctPosition: 0 },
          { id: 't2_s5', text: 'Encouraged by this success, the administration now plans to digitize hostel fee clearance next semester.', correctPosition: 4 },
          { id: 't2_s3', text: 'Volunteers demonstrated step by step how to verify bank transfers and save PDF receipts.', correctPosition: 2 }
        ],
        explanation: 'Order: First-week struggle -> Finance office hosted workshops -> Volunteers demonstrated steps -> Help-desk queues dropped -> Future expansion plan.'
      }
    ]
  },
  part3: {
    title: 'Part 3: Opinion Matching',
    instructions: 'Four professionals (A–D) share their views on hybrid remote work in accounting firms. Match each of the 7 statements to the correct person.',
    topic: 'Topic: Hybrid Work Policies in Accounting & Finance Teams',
    people: [
      {
        id: 'A',
        name: 'Person A — Nadia (Audit Senior)',
        text: 'Working from home two days a week has transformed how I focus on complex spreadsheet reconciliations without constant desk interruptions. However, when new trainees join our team, sitting together in the office is irreplaceable; shadowing a senior in person helps juniors pick up judgment far faster than scheduled video calls.'
      },
      {
        id: 'B',
        name: 'Person B — Kamran (Managing Partner)',
        text: 'Client confidentiality and review discipline remain my top priorities. Before approving wider remote access, firms must invest in encrypted laptops and strict document tracking. Once those safeguards are established, flexibility improves staff retention and reduces expensive commute fatigue across large cities.'
      },
      {
        id: 'C',
        name: 'Person C — Sana (Tax Associate)',
        text: 'I actually prefer working on site almost every day because my apartment lacks a quiet dedicated desk. Being at the office also keeps clear boundaries between work and family evenings—when I shut my computer at six and travel home, my workday truly ends.'
      },
      {
        id: 'D',
        name: 'Person D — Bilal (HR & Training Lead)',
        text: 'The biggest trap in hybrid teams is assuming productivity equals long online hours. Managers need structured weekly milestones and clear turnaround times instead of monitoring green status icons. Fair evaluation matters far more than whether a task is completed at headquarters or from home.'
      }
    ],
    statements: [
      { id: 'op_1', statement: 'Believes structured goals matter more than tracking online presence.', correctPerson: 'D', explanation: 'Person D criticizes monitoring green status icons and emphasizes weekly milestones.' },
      { id: 'op_2', statement: 'Finds remote days helpful for uninterrupted analytical tasks.', correctPerson: 'A', explanation: 'Person A notes home days help focus on complex spreadsheet reconciliations.' },
      { id: 'op_3', statement: 'Prefers working at headquarters to maintain work-life separation.', correctPerson: 'C', explanation: 'Person C likes leaving the office at six so the workday clearly ends.' },
      { id: 'op_4', statement: 'Stresses hardware security before expanding remote privileges.', correctPerson: 'B', explanation: 'Person B requires encrypted laptops and document tracking prior to wider remote access.' },
      { id: 'op_5', statement: 'Feels new recruits learn practical skills best beside experienced colleagues.', correctPerson: 'A', explanation: 'Person A says shadowing a senior in person helps trainees learn faster.' },
      { id: 'op_6', statement: 'Mentions limited quiet study or work space at home as a drawback.', correctPerson: 'C', explanation: 'Person C notes her apartment lacks a quiet dedicated desk.' },
      { id: 'op_7', statement: 'Points out that flexibility helps keep experienced employees long-term.', correctPerson: 'B', explanation: 'Person B observes that flexibility improves staff retention.' }
    ]
  },
  part4: {
    title: 'Part 4: Long-Text Comprehension',
    instructions: 'Read the 7-paragraph article (~750 words). Match 7 of the 8 headings to Paragraphs 1–7. One heading is not needed.',
    passageTitle: 'Rethinking Municipal Water Infrastructure in Growing Asian Cities',
    headings: [
      { id: 'H1', text: 'Why surface expansion alone fails to solve seasonal shortages' },
      { id: 'H2', text: 'Measuring hidden pipe losses before building new dams' },
      { id: 'H3', text: 'Community-led monitoring and transparent billing trust' },
      { id: 'H4', text: 'Financial barriers facing aging city utilities' },
      { id: 'H5', text: 'Integrating rainwater capture into commercial rooftops' },
      { id: 'H6', text: 'How smart pressure sensors cut repair response times' },
      { id: 'H7', text: 'Training municipal technicians for long-term maintenance' },
      { id: 'H8', text: 'Exporting bottled desalination plants to rural highlands' } // Distractor
    ],
    paragraphs: [
      {
        num: 1,
        correctHeadingId: 'H1',
        text: 'Across rapidly expanding metropolitan corridors in South and Southeast Asia, municipal planners have traditionally responded to rising water demand by proposing larger reservoirs, distant river diversions, or deeper groundwater extraction wells. Yet comparative engineering audits over the past decade reveal a stubborn paradox: cities that rely solely on expanding upstream supply frequently face severe dry-season rationing within five years of opening a costly new facility. Rapid urban paving reduces natural soil absorption, unpredictable monsoon shifts alter seasonal river flows, and uncontrolled industrial borehole pumping lowers aquifers far faster than annual rainfall can replenish them. Consequently, adding bulk supply without redesigning distribution efficiency behaves much like pouring fresh water into a cracked bucket.'
      },
      {
        num: 2,
        correctHeadingId: 'H2',
        text: 'Before approving multi-million-dollar capital projects, utility economists increasingly insist on conducting comprehensive non-revenue water audits across each municipal service zone. In several aging metropolitan networks, between thirty-five and fifty percent of treated drinking water mysteriously disappears somewhere between the treatment plant and customer taps. Severe internal corrosion in cast-iron mains installed fifty years ago, unrecorded illegal service connections, and poorly calibrated bulk meters silently drain precious municipal reserves every hour of operation. Recovering even half of this lost volume through systematic line surveys often delivers more reliable daily supply to households than constructing an entirely new treatment plant, while avoiding massive pumping energy and chemical treatment expenses.'
      },
      {
        num: 3,
        correctHeadingId: 'H6',
        text: 'Modern leak management has been transformed by relatively inexpensive acoustic loggers and automated pressure-modulating valves installed across segmented district metered areas. Previously, underground main bursts in congested neighborhoods could remain undetected for weeks until treated water pooled visibly along a busy road surface or weakened building foundations. Today, continuous telemetry transmits night-time minimum flow anomalies directly to central control dashboards within minutes of an emerging rupture, allowing repair crews to pinpoint leaks precisely before excavation begins. By gently lowering excessive midnight network pressure—when household consumption drops sharply—utilities also reduce mechanical stress on fragile pipe joints, preventing minor hairline fractures from escalating into disruptive failures.'
      },
      {
        num: 4,
        correctHeadingId: 'H5',
        text: 'Parallel to pipeline rehabilitation, progressive municipal building codes now encourage large logistics warehouses, university campuses, and multi-storey office complexes to capture roof runoff during peak wet months. Rather than letting clean storm water overwhelm street drains and trigger disruptive urban flash flooding, engineered leaf-screening filters and sedimentation chambers direct rooftop yields cleanly into underground concrete storage cisterns. Commercial tenants routinely use this harvested supply for HVAC cooling towers, courtyard landscape irrigation, and restroom sanitation flushing, cutting treated potable municipal demand by up to thirty percent during peak summer business hours while easing storm drainage pressure.'
      },
      {
        num: 5,
        correctHeadingId: 'H4',
        text: 'Despite proven technical blueprints, upgrading urban water grids frequently stalls due to deeply strained municipal utility balance sheets. Historic political subsidies have kept residential tariffs artificially low for decades, leaving local water boards barely able to cover monthly electricity pumping bills, let alone set aside realistic depreciation reserves for systematic pipe replacement. Delayed commercial receivables from public institutions further compound operational cash shortages, forcing understaffed maintenance teams into costly reactive emergency patching instead of scheduled preventive asset renewal. Without credible ring-fenced capital budgets and transparent multi-year tariff reform frameworks, development lenders remain hesitant to finance major infrastructure overhauls.'
      },
      {
        num: 6,
        correctHeadingId: 'H3',
        text: 'Equally decisive for long-term recovery is public confidence in how household water consumption is measured, verified, and billed each month. In neighborhoods where residents previously received arbitrary flat-rate estimates regardless of actual tap flow or prolonged supply outages, resistance to any tariff adjustment understandably ran high. Pilot districts that replaced broken mechanical dials with tamper-resistant ultrasonic smart meters alongside accessible neighborhood verification desks observed dramatic shifts in civic cooperation. When families could inspect daily usage logs on simple mobile portals and track street leak repairs through verified SMS hotlines, on-time bill collection rose steadily and illegal pipe tampering declined sharply.'
      },
      {
        num: 7,
        correctHeadingId: 'H7',
        text: 'Finally, any technological investment gradually falters unless local operational teams possess the practical diagnostic skills required to sustain it long after external engineering contractors depart. Forward-looking municipalities therefore pair major equipment procurement contracts with certified apprenticeship tracks in hydraulic network modeling, telemetry calibration, valve servicing, and pipe corrosion diagnostics. Retaining experienced field engineers and meter technicians through clear, merit-based career progression guarantees that pressure zones remain balanced and treatment quality standards hold firm decades after public ribbon-cutting ceremonies conclude. Sustainable urban water security ultimately depends as much on skilled institutional craftsmanship as on concrete and steel.'
      }
    ]
  }
};

// Second Reading Practice Set for Practice Centre so learners have extra material
export const READING_PRACTICE_SET = {
  part1: [
    {
      id: 'rp1_01',
      prompt: 'Due to heavy traffic near the convention centre, attendees should allow _____ travel time.',
      options: ['extra', 'narrow', 'silent'],
      correctIndex: 0,
      explanation: '"Allow extra travel time" is natural and idiomatic.'
    },
    {
      id: 'rp1_02',
      prompt: 'All training slides will be _____ to registered candidates shortly after the workshop ends.',
      options: ['emailed', 'decorated', 'invented'],
      correctIndex: 0,
      explanation: 'Digital slides are "emailed" to participants.'
    },
    {
      id: 'rp1_03',
      prompt: 'The revised seating chart helps _____ noise levels in the quiet study lounge.',
      options: ['reduce', 'celebrate', 'borrow'],
      correctIndex: 0,
      explanation: '"Reduce noise levels" is the intended logical action.'
    },
    {
      id: 'rp1_04',
      prompt: 'Please check that your contact phone number is _____ before confirming the courier delivery.',
      options: ['accurate', 'hungry', 'fragile'],
      correctIndex: 0,
      explanation: 'Contact details need to be "accurate".'
    },
    {
      id: 'rp1_05',
      prompt: 'If the printer runs out of toner, notify the reception desk _____ so a replacement can be fitted.',
      options: ['promptly', 'seldom', 'heavily'],
      correctIndex: 0,
      explanation: '"Notify promptly" means without delay.'
    }
  ]
};

// Official ICAP ECS Writing Prompts (4 Parts)
export const WRITING_EXAM_SET = {
  part1: {
    title: 'Part 1: Word-Level Writing',
    instructions: 'Write short, word-level replies (1–5 words each, no full paragraphs) to the 5 quick chat prompts from a study group coordinator.',
    maxRecommendedWords: 5,
    prompts: [
      { id: 'w1_1', prompt: 'What city are you joining the study session from?', sample: 'Lahore' },
      { id: 'w1_2', prompt: 'Which day works best for our mock review?', sample: 'Saturday morning' },
      { id: 'w1_3', prompt: 'What is your preferred study beverage?', sample: 'Green tea' },
      { id: 'w1_4', prompt: 'Which ECS component feels hardest right now?', sample: 'Text cohesion' },
      { id: 'w1_5', prompt: 'How many hours can you revise on weekends?', sample: 'Four hours' }
    ]
  },
  part2: {
    title: 'Part 2: Short-Text Writing',
    instructions: 'Respond to the society registration form question in 20–30 words.',
    minWords: 20,
    maxWords: 30,
    prompt: 'You are joining the ICAP Student Professional Writing Club. Briefly describe why you want to join and what kind of writing feedback would help you most. (20–30 words)',
    modelAnswer: 'I want to join the club to sharpen my formal email tone and report clarity before my ECS exam. Detailed feedback on grammar accuracy and conciseness would help me most.'
  },
  part3: {
    title: 'Part 3: Three Written Responses',
    instructions: 'You are chatting in an online student forum about workplace communication skills. Reply to all three questions in 30–40 words each.',
    minWords: 30,
    maxWords: 40,
    prompts: [
      {
        id: 'w3_1',
        speaker: 'Hamza (Forum Moderator)',
        prompt: 'Hi! Welcome to the forum. Do you think daily reading or timed writing drills build better exam confidence? Why? (30–40 words)',
        modelAnswer: 'I believe combining both works best, though timed writing builds stronger exam confidence. Daily reading naturally improves vocabulary and sentence flow, while strict timed drills train you to organize clear ideas quickly under real assessment pressure.'
      },
      {
        id: 'w3_2',
        speaker: 'Amina (Senior Trainee)',
        prompt: 'What is the most common mistake you notice when colleagues write professional emails, and how do you avoid it? (30–40 words)',
        modelAnswer: 'Many colleagues use overly casual phrasing or repetitive expressions such as "revert back" in formal emails. I avoid this by planning a brief bullet outline first and carefully proofreading every sentence for direct, polite, and concise wording.'
      },
      {
        id: 'w3_3',
        speaker: 'Zain (Peer Candidate)',
        prompt: 'How do you manage time when a reading or writing task looks unexpectedly difficult during practice? (30–40 words)',
        modelAnswer: 'When a task feels unexpectedly difficult, I take ten seconds to reread the instructions calmly, answer the clearest parts first, and allocate fixed minutes per section. That prevents panic and leaves buffer time for final proofreading.'
      }
    ]
  },
  part4: {
    title: 'Part 4: Formal & Informal Writing',
    instructions: 'Read the announcement below and write BOTH emails to two different audiences. Pay close attention to tone, register, and word limits.',
    announcement: 'OFFICIAL NOTICE — Library & Computer Lab Extended Hours Change: Due to electrical transformer maintenance at the Regional Study Centre, the Evening Practice Lab (normally open until 9:00 p.m.) will close at 5:30 p.m. from Monday 12th to Friday 16th. Weekend Saturday sessions remain unaffected, and remote access to digital mock modules will remain open 24/7.',
    informalTask: {
      label: 'Email 1 — Informal Email (40–50 words)',
      audience: 'To your study partner / close friend (Tariq)',
      minWords: 40,
      maxWords: 50,
      prompt: 'Write an informal email to your study friend Tariq telling him about the lab closing early next week and suggesting how you two can adjust your evening revision plan.',
      modelAnswer: 'Hi Tariq,\n\nQuick heads-up—the study centre lab is closing early at 5:30 p.m. next Monday to Friday because of electrical maintenance. Since we usually practice there until eight, let\'s meet online via voice call at 6:30 p.m. instead and revise our saved reading drills.\n\nSee you soon,\nAli'
    },
    formalTask: {
      label: 'Email 2 — Formal Email (120–150 words)',
      audience: 'To the Regional Study Centre Coordinator (Ms. Sadia Mahmood)',
      minWords: 120,
      maxWords: 150,
      prompt: 'Write a formal email to the Regional Study Centre Coordinator explaining how the temporary 5:30 p.m. closure affects evening trainees preparing for upcoming exams, and politely requesting a practical temporary alternative (such as an extra Saturday lab slot or quiet classroom access).',
      modelAnswer: 'Dear Ms. Mahmood,\n\nI am writing on behalf of several full-time CA trainees who regularly use the Regional Study Centre Evening Practice Lab after office hours.\n\nWhile we fully understand the necessity of the scheduled transformer maintenance from Monday the 12th to Friday the 16th, closing the lab at 5:30 p.m. prevents working trainees from accessing supervised mock workstations during the week immediately preceding our assessment.\n\nCould the administration kindly consider extending Sunday hours temporarily or opening an alternative ground-floor classroom with power backup from 6:00 p.m. to 8:30 p.m. during maintenance week? Alternatively, allocating two additional supervised mock slots on Saturday afternoon would greatly assist affected candidates.\n\nThank you for your continued support of student preparation. We look forward to your guidance.\n\nYours sincerely,\nAli Ahmed\nCA Trainee (CRN-48210)'
    }
  }
};
