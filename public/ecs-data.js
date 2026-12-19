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
  },
  // Expanded Grammar Pool (gram_40 .. gram_78) — bringing every one of the 13 topics to 6 unique questions (78 total)
  {
    id: 'gram_40',
    topic: 'Subject-Verb Agreement',
    prompt: 'The collection of signed engagement letters _____ stored in the fireproof cabinet.',
    options: ['is', 'are', 'were'],
    correctIndex: 0,
    explanation: 'The head noun "collection" is singular, so the verb must be "is".'
  },
  {
    id: 'gram_41',
    topic: 'Subject-Verb Agreement',
    prompt: 'Ten million rupees _____ allocated for upgrading the regional examination terminals.',
    options: ['were', 'was', 'have'],
    correctIndex: 1,
    explanation: 'Sums of money treated as a single unit take a singular verb ("was").'
  },
  {
    id: 'gram_42',
    topic: 'Subject-Verb Agreement',
    prompt: 'Not only the junior auditors but also the team lead _____ attending the briefing.',
    options: ['is', 'are', 'were'],
    correctIndex: 0,
    explanation: 'With "not only...but also", the verb agrees with the closer noun ("team lead", singular -> "is").'
  },
  {
    id: 'gram_43',
    topic: 'Verb Tenses & Aspect',
    prompt: 'By next December, our study centre _____ more than four hundred candidates.',
    options: ['will have trained', 'has trained', 'is training'],
    correctIndex: 0,
    explanation: 'Future perfect ("will have trained") describes completion prior to a specified future date.'
  },
  {
    id: 'gram_44',
    topic: 'Verb Tenses & Aspect',
    prompt: 'While the clerk _____ the bank slips, the power briefly went out.',
    options: ['was sorting', 'sorted', 'has sorted'],
    correctIndex: 0,
    explanation: 'Past continuous ("was sorting") marks an ongoing action interrupted by a simple past event.'
  },
  {
    id: 'gram_45',
    topic: 'Verb Tenses & Aspect',
    prompt: 'The regulatory board _____ revised guidance notes twice since last summer.',
    options: ['issued', 'has issued', 'will issue'],
    correctIndex: 1,
    explanation: '"Since last summer" requires present perfect ("has issued") for actions up to now.'
  },
  {
    id: 'gram_46',
    topic: 'Prepositions & Particles',
    prompt: 'The revised fee schedule applies _____ all candidates registering after June 30.',
    options: ['for', 'to', 'with'],
    correctIndex: 1,
    explanation: 'Rules and schedules "apply to" a person or group.'
  },
  {
    id: 'gram_47',
    topic: 'Prepositions & Particles',
    prompt: 'Applicants must submit their transcripts prior _____ the closing deadline.',
    options: ['to', 'than', 'from'],
    correctIndex: 0,
    explanation: '"Prior" always takes the preposition "to" ("prior to").'
  },
  {
    id: 'gram_48',
    topic: 'Prepositions & Particles',
    prompt: 'The partner congratulated the trainees _____ passing their module on the first attempt.',
    options: ['for', 'on', 'about'],
    correctIndex: 1,
    explanation: 'Standard formal usage is "congratulate someone on" an achievement.'
  },
  {
    id: 'gram_49',
    topic: 'Articles & Determiners',
    prompt: 'Completing _____ university-level ethics module takes roughly four hours of focused study.',
    options: ['a', 'an', 'the'],
    correctIndex: 0,
    explanation: '"University" begins with a consonant /j/ sound ("yoo-"), so use "a".'
  },
  {
    id: 'gram_50',
    topic: 'Articles & Determiners',
    prompt: 'Very _____ candidates noticed the subtle footnote on page four of the balance sheet.',
    options: ['few', 'little', 'much'],
    correctIndex: 0,
    explanation: '"Candidates" is a plural countable noun, so use "few" rather than "little".'
  },
  {
    id: 'gram_51',
    topic: 'Articles & Determiners',
    prompt: 'Working as _____ honest advisor builds lasting trust with corporate boards.',
    options: ['a', 'an', 'zero article'],
    correctIndex: 1,
    explanation: 'Because the "h" in "honest" is silent, the word begins with a vowel sound and takes "an".'
  },
  {
    id: 'gram_52',
    topic: 'Conditionals',
    prompt: 'If the branch _____ its inventory weekly, stock shortages would not occur.',
    options: ['checked', 'checks', 'had checked'],
    correctIndex: 0,
    explanation: 'Second conditional ("would not occur") pairs with simple past ("checked").'
  },
  {
    id: 'gram_53',
    topic: 'Conditionals',
    prompt: 'Provided that the client _____ the signed letter today, fieldwork begins tomorrow.',
    options: ['returns', 'returned', 'will return'],
    correctIndex: 0,
    explanation: '"Provided that" introduces a condition and takes present simple ("returns") for future time.'
  },
  {
    id: 'gram_54',
    topic: 'Conditionals',
    prompt: 'Had the committee reviewed the clause earlier, that dispute _____ easily avoided.',
    options: ['would be', 'would have been', 'will have been'],
    correctIndex: 1,
    explanation: 'Inverted third conditional ("Had + subject + V3") takes "would have been" in the main clause.'
  },
  {
    id: 'gram_55',
    topic: 'Modals & Obligation',
    prompt: 'Staff _____ disclose any personal shareholding in client companies before joining an audit.',
    options: ['must', 'might', 'ought'],
    correctIndex: 0,
    explanation: 'Mandatory independence rules use "must" without "to".'
  },
  {
    id: 'gram_56',
    topic: 'Modals & Obligation',
    prompt: 'Trainees _____ arrive at least twenty minutes early so identity checks run smoothly.',
    options: ['ought to', 'must to', 'can to'],
    correctIndex: 0,
    explanation: '"Ought" requires "to" before the base verb, whereas "must" and "can" never take "to".'
  },
  {
    id: 'gram_57',
    topic: 'Modals & Obligation',
    prompt: 'Even if the system slows down, candidates _____ switch off the workstation manually.',
    options: ['need not to', 'must not', 'do not must'],
    correctIndex: 1,
    explanation: '"Must not" expresses strict prohibition in exam instructions.'
  },
  {
    id: 'gram_58',
    topic: 'Passive Voice',
    prompt: 'All digital mock scores _____ automatically once the candidate clicks submit.',
    options: ['calculate', 'are calculated', 'have calculating'],
    correctIndex: 1,
    explanation: 'General process passive uses present simple passive ("are calculated").'
  },
  {
    id: 'gram_59',
    topic: 'Passive Voice',
    prompt: 'A formal apology letter _____ to every affected student yesterday afternoon.',
    options: ['was sent', 'sent', 'has been send'],
    correctIndex: 0,
    explanation: 'Singular subject + past time marker ("yesterday afternoon") requires "was sent".'
  },
  {
    id: 'gram_60',
    topic: 'Passive Voice',
    prompt: 'Before the inspection ends, every fire exit must _____ clearly marked.',
    options: ['be', 'being', 'been'],
    correctIndex: 0,
    explanation: 'Modal passive structure is "modal + be + past participle" ("must be clearly marked").'
  },
  {
    id: 'gram_61',
    topic: 'Relative Clauses',
    prompt: 'The candidate _____ won the highest writing score attributed her progress to daily outlining.',
    options: ['who', 'which', 'whose'],
    correctIndex: 0,
    explanation: '"Who" serves as the subject relative pronoun for people ("The candidate").'
  },
  {
    id: 'gram_62',
    topic: 'Relative Clauses',
    prompt: 'That is the regional centre _____ my elder brother completed his computer-based assessment.',
    options: ['which', 'where', 'whom'],
    correctIndex: 1,
    explanation: '"Where" refers to a location in which an event took place ("at that centre").'
  },
  {
    id: 'gram_63',
    topic: 'Relative Clauses',
    prompt: 'Any expense claim _____ lacks an original supplier receipt will be returned unapproved.',
    options: ['that', 'who', 'whose'],
    correctIndex: 0,
    explanation: 'Defining relative clauses for things use "that" (or "which").'
  },
  {
    id: 'gram_64',
    topic: 'Gerunds & Infinitives',
    prompt: 'The partner advised the juniors _____ all working-paper cross-references twice.',
    options: ['to check', 'checking', 'check'],
    correctIndex: 0,
    explanation: '"Advise + object" is followed by a to-infinitive ("advised the juniors to check").'
  },
  {
    id: 'gram_65',
    topic: 'Gerunds & Infinitives',
    prompt: 'Avoid _____ informal abbreviations inside formal correspondence with regulators.',
    options: ['using', 'to use', 'use'],
    correctIndex: 0,
    explanation: 'The verb "avoid" is always followed by a gerund ("avoid using").'
  },
  {
    id: 'gram_66',
    topic: 'Gerunds & Infinitives',
    prompt: 'She is accustomed to _____ tight statutory filing deadlines every March.',
    options: ['meet', 'meeting', 'met'],
    correctIndex: 1,
    explanation: 'In "be accustomed to", "to" is a preposition requiring a gerund ("meeting").'
  },
  {
    id: 'gram_67',
    topic: 'Pronouns & Reference',
    prompt: 'Neither of the two regional coordinators submitted _____ quarterly budget on time.',
    options: ['their', 'its', 'his or her'],
    correctIndex: 2,
    explanation: 'In formal examination grammar, singular "Neither" takes singular agreement ("his or her").'
  },
  {
    id: 'gram_68',
    topic: 'Pronouns & Reference',
    prompt: 'The manager asked Bilal and _____ to draft the agenda for Monday\'s board call.',
    options: ['I', 'me', 'myself'],
    correctIndex: 1,
    explanation: 'As the object of "asked", use the object pronoun "me" ("asked Bilal and me").'
  },
  {
    id: 'gram_69',
    topic: 'Pronouns & Reference',
    prompt: 'The firm updated _____ cybersecurity policy after reviewing remote-access logs.',
    options: ['its', 'it\'s', 'their'],
    correctIndex: 0,
    explanation: 'Singular organization ("The firm") takes the possessive determiner "its" without an apostrophe.'
  },
  {
    id: 'gram_70',
    topic: 'Comparatives & Superlatives',
    prompt: 'Among the three study timetables proposed, Option B is by far the _____ practical.',
    options: ['more', 'most', 'very'],
    correctIndex: 1,
    explanation: 'Comparing three options requires the superlative "most practical".'
  },
  {
    id: 'gram_71',
    topic: 'Comparatives & Superlatives',
    prompt: 'This semester\'s writing rubric places _____ emphasis on paragraph cohesion than last year\'s.',
    options: ['greater', 'greatest', 'more great'],
    correctIndex: 0,
    explanation: 'One-syllable adjective "great" forms its comparative with "-er" ("greater...than").'
  },
  {
    id: 'gram_72',
    topic: 'Comparatives & Superlatives',
    prompt: 'Spending twenty focused minutes daily yields _____ retention than cramming on Sundays.',
    options: ['better', 'best', 'more good'],
    correctIndex: 0,
    explanation: 'The irregular comparative form of "good" before "than" is "better".'
  },
  {
    id: 'gram_73',
    topic: 'Reported Speech',
    prompt: 'The tutor explained that consistent reading _____ vocabulary recognition steadily.',
    options: ['improves', 'is improve', 'has improving'],
    correctIndex: 0,
    explanation: 'General truths in reported speech commonly stay in present simple ("improves").'
  },
  {
    id: 'gram_74',
    topic: 'Reported Speech',
    prompt: 'Tariq mentioned that he _____ attend the evening workshop the following day.',
    options: ['would', 'will', 'can'],
    correctIndex: 0,
    explanation: 'After past "mentioned", "will" backshifts to "would".'
  },
  {
    id: 'gram_75',
    topic: 'Reported Speech',
    prompt: 'The receptionist asked the visitor what purpose _____ him to the campus.',
    options: ['had brought', 'did bring', 'was bring'],
    correctIndex: 0,
    explanation: 'Indirect wh-questions use statement order without "did" and backshift ("had brought").'
  },
  {
    id: 'gram_76',
    topic: 'Formal Register & Redundancy',
    prompt: 'Please _____ the attached schedule and confirm your availability by noon.',
    options: ['peruse through', 'review', 'check out on'],
    correctIndex: 1,
    explanation: '"Peruse through" is redundant and "check out on" is informal; "review" is concise and formal.'
  },
  {
    id: 'gram_77',
    topic: 'Formal Register & Redundancy',
    prompt: 'We kindly _____ you to update your mailing address in the candidate portal.',
    options: ['request', 'order', 'demand'],
    correctIndex: 0,
    explanation: '"Request" strikes the polite, professional register expected in formal institutional letters.'
  },
  {
    id: 'gram_78',
    topic: 'Formal Register & Redundancy',
    prompt: 'Kindly _____ the signed attendance sheet to the regional desk before 5:00 p.m.',
    options: ['return back', 'return', 'revert'],
    correctIndex: 1,
    explanation: '"Return back" is redundant ("return" already means send back), and "revert" means go back to an earlier state.'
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
  },
  // Expanded Vocabulary Pool (voc_26 .. voc_76) — 19 items per subtype (76 total)
  // Word Matching (+13)
  {
    id: 'voc_26',
    subtype: 'Word Matching',
    prompt: 'Select the word closest in meaning to: "Ambiguous"',
    options: ['Unclear', 'Definite', 'Logical', 'Brief'],
    correctIndex: 0,
    explanation: '"Ambiguous" means open to more than one interpretation or unclear.',
    romanUrdu: 'Mubham ya ghair wazeh.'
  },
  {
    id: 'voc_27',
    subtype: 'Word Matching',
    prompt: 'Select the word closest in meaning to: "Mandatory"',
    options: ['Optional', 'Compulsory', 'Delayed', 'Casual'],
    correctIndex: 1,
    explanation: '"Mandatory" means required by rule or law.',
    romanUrdu: 'Lazmi ya zaroori.'
  },
  {
    id: 'voc_28',
    subtype: 'Word Matching',
    prompt: 'Select the word closest in meaning to: "Allocate"',
    options: ['Distribute', 'Postpone', 'Cancel', 'Inspect'],
    correctIndex: 0,
    explanation: '"Allocate" means to assign or distribute resources for a specific purpose.',
    romanUrdu: 'Mukhtas ya taqseem karna.'
  },
  {
    id: 'voc_29',
    subtype: 'Word Matching',
    prompt: 'Select the word closest in meaning to: "Viable"',
    options: ['Practical', 'Fragile', 'Secretive', 'Costly'],
    correctIndex: 0,
    explanation: '"Viable" means capable of working successfully; practical.',
    romanUrdu: 'Kamyab aur qabil-e-amal.'
  },
  {
    id: 'voc_30',
    subtype: 'Word Matching',
    prompt: 'Select the word closest in meaning to: "Rectify"',
    options: ['Ignore', 'Correct', 'Complicate', 'Approve'],
    correctIndex: 1,
    explanation: '"Rectify" means to put right or correct an error.',
    romanUrdu: 'Ghalati durust karna.'
  },
  {
    id: 'voc_31',
    subtype: 'Word Matching',
    prompt: 'Select the word closest in meaning to: "Consistent"',
    options: ['Steady', 'Careless', 'Random', 'Harsh'],
    correctIndex: 0,
    explanation: '"Consistent" means acting or performed in the same reliable way over time.',
    romanUrdu: 'Mustaqil mizaj aur ham-aahang.'
  },
  {
    id: 'voc_32',
    subtype: 'Word Matching',
    prompt: 'Select the word closest in meaning to: "Prohibit"',
    options: ['Forbid', 'Encourage', 'Sponsor', 'Clarify'],
    correctIndex: 0,
    explanation: '"Prohibit" means to formally forbid something by rule.',
    romanUrdu: 'Mana karna.'
  },
  {
    id: 'voc_33',
    subtype: 'Word Matching',
    prompt: 'Select the word closest in meaning to: "Interim"',
    options: ['Permanent', 'Temporary', 'Excessive', 'Annual'],
    correctIndex: 1,
    explanation: '"Interim" means provisional or temporary until a permanent arrangement begins.',
    romanUrdu: 'Uboori ya aarzi.'
  },
  {
    id: 'voc_34',
    subtype: 'Word Matching',
    prompt: 'Select the word closest in meaning to: "Scrutinize"',
    options: ['Examine closely', 'Skim quickly', 'Approve blindly', 'Delete permanently'],
    correctIndex: 0,
    explanation: '"Scrutinize" means to inspect closely and critically.',
    romanUrdu: 'Bareeki se jaiza lena.'
  },
  {
    id: 'voc_35',
    subtype: 'Word Matching',
    prompt: 'Select the word closest in meaning to: "Sufficient"',
    options: ['Adequate', 'Scarce', 'Faulty', 'Irrelevant'],
    correctIndex: 0,
    explanation: '"Sufficient" means enough or adequate for a specific need.',
    romanUrdu: 'Kaafi.'
  },
  {
    id: 'voc_36',
    subtype: 'Word Matching',
    prompt: 'Select the word closest in meaning to: "Adhere"',
    options: ['Comply', 'Resist', 'Withdraw', 'Debate'],
    correctIndex: 0,
    explanation: '"Adhere (to)" means to follow or comply strictly with rules or principles.',
    romanUrdu: 'Pabandi karna.'
  },
  {
    id: 'voc_37',
    subtype: 'Word Matching',
    prompt: 'Select the word closest in meaning to: "Prevalent"',
    options: ['Widespread', 'Rare', 'Hidden', 'Expired'],
    correctIndex: 0,
    explanation: '"Prevalent" means commonly occurring or widespread in a period or place.',
    romanUrdu: 'Aam ya raij.'
  },
  {
    id: 'voc_38',
    subtype: 'Word Matching',
    prompt: 'Select the word closest in meaning to: "Facilitate"',
    options: ['Hinder', 'Assist', 'Punish', 'Duplicate'],
    correctIndex: 1,
    explanation: '"Facilitate" means to make a process easier or smoother.',
    romanUrdu: 'Aasaan banana.'
  },
  // Word Definitions (+13)
  {
    id: 'voc_39',
    subtype: 'Word Definitions',
    prompt: 'Choose the word that matches this definition: "Information or objects presented to establish the truth of a financial claim."',
    options: ['Evidence', 'Prejudice', 'Rumour', 'Compliment'],
    correctIndex: 0,
    explanation: '"Evidence" supports or proves whether an assertion is true.',
    romanUrdu: 'Saboot ya shahadat.'
  },
  {
    id: 'voc_40',
    subtype: 'Word Definitions',
    prompt: 'Choose the word that matches this definition: "A situation in which personal interests could improperly influence professional judgment."',
    options: ['Conflict of interest', 'Economies of scale', 'Gross margin', 'Trial balance'],
    correctIndex: 0,
    explanation: 'A "conflict of interest" arises when private gain competes with professional duty.',
    romanUrdu: 'Mufaadat ka tasadum.'
  },
  {
    id: 'voc_41',
    subtype: 'Word Definitions',
    prompt: 'Choose the word that matches this definition: "To gradually reduce a financial figure or asset value over successive periods."',
    options: ['Amortize', 'Inflate', 'Solicit', 'Endorse'],
    correctIndex: 0,
    explanation: '"Amortize" means allocating or reducing an amount systematically over time.',
    romanUrdu: 'Muddat ke sath raqam taqseem karna.'
  },
  {
    id: 'voc_42',
    subtype: 'Word Definitions',
    prompt: 'Choose the word that matches this definition: "A short official summary placed at the start of a longer report."',
    options: ['Abstract', 'Invoice', 'Voucher', 'Complaint'],
    correctIndex: 0,
    explanation: 'An "abstract" (or executive summary) condenses the core findings of a document.',
    romanUrdu: 'Khulasa.'
  },
  {
    id: 'voc_43',
    subtype: 'Word Definitions',
    prompt: 'Choose the word that matches this definition: "Following a systematic, logical sequence without skipping steps."',
    options: ['Methodical', 'Impulsive', 'Haphazard', 'Erratic'],
    correctIndex: 0,
    explanation: '"Methodical" means orderly, structured, and systematic.',
    romanUrdu: 'Ba-qaida aur munazzam.'
  },
  {
    id: 'voc_44',
    subtype: 'Word Definitions',
    prompt: 'Choose the word that matches this definition: "Open and honest communication without concealing important facts."',
    options: ['Transparency', 'Secrecy', 'Negligence', 'Hostility'],
    correctIndex: 0,
    explanation: '"Transparency" means operating openly so decisions and facts are clear.',
    romanUrdu: 'Shaffafiyat.'
  },
  {
    id: 'voc_45',
    subtype: 'Word Definitions',
    prompt: 'Choose the word that matches this definition: "A formal written request signed by several stakeholders asking for action."',
    options: ['Petition', 'Receipt', 'Penalty', 'Ledger'],
    correctIndex: 0,
    explanation: 'A "petition" is a formal collective written request.',
    romanUrdu: 'Darkhwast.'
  },
  {
    id: 'voc_46',
    subtype: 'Word Definitions',
    prompt: 'Choose the word that matches this definition: "No longer used or useful because newer methods have replaced it."',
    options: ['Obsolete', 'Vital', 'Innovative', 'Mandatory'],
    correctIndex: 0,
    explanation: '"Obsolete" means out of date and replaced by something newer.',
    romanUrdu: 'Matrook ya purana.'
  },
  {
    id: 'voc_47',
    subtype: 'Word Definitions',
    prompt: 'Choose the word that matches this definition: "Legally or financially responsible for an obligation or damage."',
    options: ['Liable', 'Exempt', 'Indifferent', 'Eligible'],
    correctIndex: 0,
    explanation: '"Liable" means legally accountable or responsible.',
    romanUrdu: 'Zimmedar ya qanooni paband.'
  },
  {
    id: 'voc_48',
    subtype: 'Word Definitions',
    prompt: 'Choose the word that matches this definition: "To make a formal decision or rule legally valid by official approval."',
    options: ['Ratify', 'Repeal', 'Breach', 'Overlook'],
    correctIndex: 0,
    explanation: '"Ratify" means to give formal sanction or approval.',
    romanUrdu: 'Manzoori de kar nafiz karna.'
  },
  {
    id: 'voc_49',
    subtype: 'Word Definitions',
    prompt: 'Choose the word that matches this definition: "A sudden unexpected obstacle that delays normal progress."',
    options: ['Setback', 'Breakthrough', 'Dividend', 'Incentive'],
    correctIndex: 0,
    explanation: 'A "setback" is an interruption or reversal of progress.',
    romanUrdu: 'Rukawat ya pesh-qadmi mein kami.'
  },
  {
    id: 'voc_50',
    subtype: 'Word Definitions',
    prompt: 'Choose the word that matches this definition: "Working smoothly together to produce a combined outcome."',
    options: ['Cohesion', 'Friction', 'Isolation', 'Stagnation'],
    correctIndex: 0,
    explanation: '"Cohesion" describes unified, logical, smooth connection across parts or people.',
    romanUrdu: 'Rabt aur yakjehti.'
  },
  {
    id: 'voc_51',
    subtype: 'Word Definitions',
    prompt: 'Choose the word that matches this definition: "Something that happens at the exact same rate or schedule every year."',
    options: ['Annual', 'Sporadic', 'Arbitrary', 'Tentative'],
    correctIndex: 0,
    explanation: '"Annual" means occurring once every year.',
    romanUrdu: 'Salana.'
  },
  // Word Usage (+12)
  {
    id: 'voc_52',
    subtype: 'Word Usage',
    prompt: 'Complete the sentence: "Before signing the advisory contract, please _____ every clause with legal counsel."',
    options: ['clarify', 'violate', 'conceal', 'neglect'],
    correctIndex: 0,
    explanation: 'You "clarify" clauses to remove uncertainty before signing.',
    romanUrdu: 'Wazahat talab karna.'
  },
  {
    id: 'voc_53',
    subtype: 'Word Usage',
    prompt: 'Complete the sentence: "Because the quarterly figures looked unusually high, the partner decided to _____ deeper."',
    options: ['investigate', 'applaud', 'postpone', 'guess'],
    correctIndex: 0,
    explanation: '"Investigate deeper" fits careful verification of unusual figures.',
    romanUrdu: 'Tehqeeq karna.'
  },
  {
    id: 'voc_54',
    subtype: 'Word Usage',
    prompt: 'Complete the sentence: "Effective study groups _____ diverse viewpoints so every member learns faster."',
    options: ['foster', 'suppress', 'penalize', 'ignore'],
    correctIndex: 0,
    explanation: '"Foster" means to encourage the development of positive practices or ideas.',
    romanUrdu: 'Farogh dena.'
  },
  {
    id: 'voc_55',
    subtype: 'Word Usage',
    prompt: 'Complete the sentence: "Please _____ any confidential client printouts immediately after leaving the testing desk."',
    options: ['shred', 'broadcast', 'borrow', 'duplicate'],
    correctIndex: 0,
    explanation: 'Confidential printouts are safely destroyed by "shredding" them.',
    romanUrdu: 'Kaghazat ko tukre kar ke zaya karna.'
  },
  {
    id: 'voc_56',
    subtype: 'Word Usage',
    prompt: 'Complete the sentence: "The revised timetable will _____ overlapping revision workshops for weekend trainees."',
    options: ['eliminate', 'invent', 'exaggerate', 'offend'],
    correctIndex: 0,
    explanation: '"Eliminate" means removing unwanted scheduling overlaps.',
    romanUrdu: 'Khatam karna.'
  },
  {
    id: 'voc_57',
    subtype: 'Word Usage',
    prompt: 'Complete the sentence: "Strong time management helps candidates _____ calm even when an essay prompt looks unfamiliar."',
    options: ['remain', 'decline', 'forfeit', 'interrupt'],
    correctIndex: 0,
    explanation: '"Remain calm" is the natural collocation.',
    romanUrdu: 'Pur-sukoon rehna.'
  },
  {
    id: 'voc_58',
    subtype: 'Word Usage',
    prompt: 'Complete the sentence: "Management failed to _____ adequate cash reserves for unexpected equipment repairs."',
    options: ['maintain', 'abolish', 'disrupt', 'forbid'],
    correctIndex: 0,
    explanation: '"Maintain reserves" means keeping sufficient funds available.',
    romanUrdu: 'Barqarar rakhna.'
  },
  {
    id: 'voc_59',
    subtype: 'Word Usage',
    prompt: 'Complete the sentence: "Candidates must _____ all personal bags inside the corridor lockers before registration."',
    options: ['deposit', 'negotiate', 'verify', 'endorse'],
    correctIndex: 0,
    explanation: '"Deposit" here means to place safely in lockers.',
    romanUrdu: 'Amanatan rakhna.'
  },
  {
    id: 'voc_60',
    subtype: 'Word Usage',
    prompt: 'Complete the sentence: "Clear subheadings _____ busy executives to locate key financial conclusions within seconds."',
    options: ['enable', 'forbid', 'prevent', 'delay'],
    correctIndex: 0,
    explanation: '"Enable someone to" means making an action possible.',
    romanUrdu: 'Qabil banana.'
  },
  {
    id: 'voc_61',
    subtype: 'Word Usage',
    prompt: 'Complete the sentence: "When citing figures in an executive memo, always _____ your primary data source."',
    options: ['attribute', 'conceal', 'abandon', 'omit'],
    correctIndex: 0,
    explanation: '"Attribute" (or cite) credits the original source accurately.',
    romanUrdu: 'Hawala dena.'
  },
  {
    id: 'voc_62',
    subtype: 'Word Usage',
    prompt: 'Complete the sentence: "Our regional campus intends to _____ solar backup lighting across all evening classrooms."',
    options: ['install', 'evade', 'cancel', 'withdraw'],
    correctIndex: 0,
    explanation: 'Physical equipment like solar lighting is "installed".',
    romanUrdu: 'Nasb karna.'
  },
  {
    id: 'voc_63',
    subtype: 'Word Usage',
    prompt: 'Complete the sentence: "Without clear written minutes, teams easily _____ responsibility for follow-up tasks."',
    options: ['overlook', 'guarantee', 'compile', 'reward'],
    correctIndex: 0,
    explanation: '"Overlook" means failing to notice or attend to a responsibility.',
    romanUrdu: 'Nazar-andaz ho jana.'
  },
  // Collocations & Pairs (+13)
  {
    id: 'voc_64',
    subtype: 'Collocations & Pairs',
    prompt: 'Choose the natural word that completes the collocation: "_____ a formal complaint"',
    options: ['lodge', 'build', 'cook', 'repair'],
    correctIndex: 0,
    explanation: 'Formal English uses "lodge a complaint" (or file a complaint).',
    romanUrdu: 'Ba-qaida shikayat darj karwana.'
  },
  {
    id: 'voc_65',
    subtype: 'Collocations & Pairs',
    prompt: 'Choose the natural word that completes the collocation: "reach a unanimous _____"',
    options: ['consensus', 'homework', 'furniture', 'luggage'],
    correctIndex: 0,
    explanation: 'Committees "reach a unanimous consensus" when everyone agrees.',
    romanUrdu: 'Muttafiqa rai par pahunchna.'
  },
  {
    id: 'voc_66',
    subtype: 'Collocations & Pairs',
    prompt: 'Choose the natural word that completes the collocation: "_____ corrective action"',
    options: ['take', 'do', 'say', 'win'],
    correctIndex: 0,
    explanation: 'Standard formal pairing is "take corrective action".',
    romanUrdu: 'Islahi iqdam uthana.'
  },
  {
    id: 'voc_67',
    subtype: 'Collocations & Pairs',
    prompt: 'Choose the natural word that completes the collocation: "bear full _____ for the error"',
    options: ['responsibility', 'destination', 'celebration', 'attendance'],
    correctIndex: 0,
    explanation: '"Bear responsibility" means accepting accountability.',
    romanUrdu: 'Poori zimmedari qubool karna.'
  },
  {
    id: 'voc_68',
    subtype: 'Collocations & Pairs',
    prompt: 'Choose the natural word that completes the collocation: "_____ strict confidentiality"',
    options: ['uphold', 'throw', 'divide', 'borrow'],
    correctIndex: 0,
    explanation: 'Professionals "uphold" (or maintain) confidentiality.',
    romanUrdu: 'Raazdari barqarar rakhna.'
  },
  {
    id: 'voc_69',
    subtype: 'Collocations & Pairs',
    prompt: 'Choose the natural word that completes the collocation: "raise a valid _____"',
    options: ['concern', 'weather', 'luggage', 'traffic'],
    correctIndex: 0,
    explanation: 'We "raise a concern" or "raise an objection" in meetings.',
    romanUrdu: 'Wajib tashwish zahir karna.'
  },
  {
    id: 'voc_70',
    subtype: 'Collocations & Pairs',
    prompt: 'Choose the natural word that completes the collocation: "_____ a realistic target"',
    options: ['set', 'boil', 'lend', 'escape'],
    correctIndex: 0,
    explanation: 'Organizations "set a target" or "set an objective".',
    romanUrdu: 'Amali hadaf muqarrar karna.'
  },
  {
    id: 'voc_71',
    subtype: 'Collocations & Pairs',
    prompt: 'Choose the natural word that completes the collocation: "deliver a _____ presentation"',
    options: ['persuasive', 'liquid', 'fragile', 'narrow'],
    correctIndex: 0,
    explanation: 'A clear, convincing talk is a "persuasive presentation".',
    romanUrdu: 'Muassar taqreer ya presentation.'
  },
  {
    id: 'voc_72',
    subtype: 'Collocations & Pairs',
    prompt: 'Choose the natural word that completes the collocation: "_____ a thorough review"',
    options: ['perform', 'sleep', 'arrest', 'paint'],
    correctIndex: 0,
    explanation: 'Auditors "perform a thorough review" of working papers.',
    romanUrdu: 'Tafseeli jaiza lena.'
  },
  {
    id: 'voc_73',
    subtype: 'Collocations & Pairs',
    prompt: 'Choose the natural word that completes the collocation: "strike a healthy _____"',
    options: ['balance', 'invoice', 'penalty', 'lecture'],
    correctIndex: 0,
    explanation: '"Strike a balance" means finding an equitable middle ground.',
    romanUrdu: 'Munasib tawazun qaim karna.'
  },
  {
    id: 'voc_74',
    subtype: 'Collocations & Pairs',
    prompt: 'Choose the natural word that completes the collocation: "_____ compelling evidence"',
    options: ['present', 'cook', 'drop', 'cancel'],
    correctIndex: 0,
    explanation: 'Lawyers and auditors "present compelling evidence".',
    romanUrdu: 'Mazboot saboot pesh karna.'
  },
  {
    id: 'voc_75',
    subtype: 'Collocations & Pairs',
    prompt: 'Choose the natural word that completes the collocation: "implement robust _____"',
    options: ['safeguards', 'excuses', 'rumours', 'delays'],
    correctIndex: 0,
    explanation: 'Firms "implement robust safeguards" to protect data and assets.',
    romanUrdu: 'Mazboot hifazati iqdamat.'
  },
  {
    id: 'voc_76',
    subtype: 'Collocations & Pairs',
    prompt: 'Choose the natural word that completes the collocation: "_____ steady progress"',
    options: ['achieve', 'break', 'arrest', 'forget'],
    correctIndex: 0,
    explanation: 'Learners "achieve steady progress" (or make steady progress).',
    romanUrdu: 'Musalsal tarraqi haasil karna.'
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
  { word: 'Concise', category: 'Executive Writing', definition: 'Giving clear, complete information in as few words as necessary.', romanUrdu: 'Mukhtasar magar jame.', example: 'Write a concise memo summarizing the tax notice before noon.', audioText: 'Concise. Write a concise memo summarizing the tax notice before noon.' },
  { word: 'Scrutinize', category: 'Assurance & Review', definition: 'To inspect figures, contracts, or claims closely and critically.', romanUrdu: 'Ghor aur bareeki se jaiza lena.', example: 'The committee will scrutinize every travel reimbursement claim.', audioText: 'Scrutinize. The committee will scrutinize every travel reimbursement claim.' },
  { word: 'Interim', category: 'Governance & Reporting', definition: 'Provisional or temporary until final audited arrangements take effect.', romanUrdu: 'Uboori ya aarzi.', example: 'Management issued an interim policy while the main server is upgraded.', audioText: 'Interim. Management issued an interim policy while the main server is upgraded.' },
  { word: 'Rectify', category: 'Quality Control', definition: 'To correct an error, flaw, or control weakness promptly.', romanUrdu: 'Ghalati ya kami ko durust karna.', example: 'Please rectify the invoice numbering error before filing.', audioText: 'Rectify. Please rectify the invoice numbering error before filing.' },
  { word: 'Transparency', category: 'Corporate Ethics', definition: 'Operating openly so decisions and financial disclosures are verifiable.', romanUrdu: 'Shaffafiyat aur khula pan.', example: 'Public fee breakdowns strengthen institutional transparency.', audioText: 'Transparency. Public fee breakdowns strengthen institutional transparency.' },
  { word: 'Ambiguous', category: 'Executive Writing', definition: 'Unclear or open to more than one possible interpretation.', romanUrdu: 'Ghair wazeh ya do-mani.', example: 'Avoid ambiguous deadlines; state the exact date and time.', audioText: 'Ambiguous. Avoid ambiguous deadlines; state the exact date and time.' },
  { word: 'Consensus', category: 'Team Communication', definition: 'General agreement reached among all members of a committee or team.', romanUrdu: 'Muttafiqa rai.', example: 'After reviewing both drafts, the panel reached a clear consensus.', audioText: 'Consensus. After reviewing both drafts, the panel reached a clear consensus.' },
  { word: 'Adhere', category: 'Regulatory Compliance', definition: 'To follow rules, deadlines, or professional codes strictly.', romanUrdu: 'Qawaneen ki pabandi karna.', example: 'Candidates must adhere to word limits across all four writing tasks.', audioText: 'Adhere. Candidates must adhere to word limits across all four writing tasks.' },
  { word: 'Allocate', category: 'Time & Budgeting', definition: 'To assign time, funds, or staff to a specific task deliberately.', romanUrdu: 'Waqt ya wasail mukhtas karna.', example: 'Allocate thirty-five minutes specifically for the four reading parts.', audioText: 'Allocate. Allocate thirty-five minutes specifically for the four reading parts.' },
  { word: 'Reimburse', category: 'Finance & Operations', definition: 'To repay someone for valid out-of-pocket expenses already paid.', romanUrdu: 'Kharch shuda raqam wapas ada karna.', example: 'The office will reimburse approved courier charges upon receipt submission.', audioText: 'Reimburse. The office will reimburse approved courier charges upon receipt submission.' },
  { word: 'Cohesion', category: 'Reading & Writing', definition: 'Clear, logical flow linking sentences and paragraphs together smoothly.', romanUrdu: 'Jumlon aur paragraphs mein rabt.', example: 'Using clear transition markers significantly improves paragraph cohesion.', audioText: 'Cohesion. Using clear transition markers significantly improves paragraph cohesion.' }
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

// Second Reading Set & Third Reading Set so Practice Centre & Mock Exam Rotation have 3 complete official-format P1-P4 papers
export const READING_SET_2 = {
  id: 'read_set_2',
  label: 'Practice Paper B — Logistics & Training',
  pool: 'practice',
  part1: {
    title: 'Part 1: Sentence Comprehension',
    instructions: 'Choose the most appropriate word to complete each of the 5 sentences.',
    questions: [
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
  },
  part2: {
    title: 'Part 2: Text Cohesion',
    instructions: 'Two separate ordering tasks. Sentence 1 is fixed in each task. Arrange Sentences 2–6 into the most logical sequence.',
    tasks: [
      {
        id: 'r2b_t1',
        title: 'Task 2A: First-Week Audit Trainee Onboarding',
        fixedFirstSentence: '1. Every September, our regional office welcomes twenty new audit trainees through a structured five-day induction programme.',
        sentences: [
          { id: 'r2b_t1_s4', text: 'On Thursday afternoon, senior managers pair each recruit with a mentor to review sample working-paper files.', correctPosition: 3 },
          { id: 'r2b_t1_s2', text: 'Once workstation credentials are active, the IT desk guides everyone through encrypted file-sharing rules.', correctPosition: 1 },
          { id: 'r2b_t1_s1', text: 'On the opening morning, human resources staff verify identity documents and issue building access passes.', correctPosition: 0 },
          { id: 'r2b_t1_s5', text: 'By Friday evening, trainees complete a short readiness checklist before joining their first client engagement.', correctPosition: 4 },
          { id: 'r2b_t1_s3', text: 'Midweek sessions then focus on business email etiquette and clear documentation standards.', correctPosition: 2 }
        ],
        explanation: 'Chronological progression: Monday morning passes -> IT setup -> Midweek documentation sessions -> Thursday mentor pairing -> Friday readiness checklist.'
      },
      {
        id: 'r2b_t2',
        title: 'Task 2B: Launching a Hostel Library Silent Wing',
        fixedFirstSentence: '1. Student representatives proposed converting the unused third-floor corridor into a quiet late-night reading wing.',
        sentences: [
          { id: 'r2b_t2_s3', text: 'Maintenance crews subsequently fitted acoustic door seals and glare-free desk lamps across twelve tables.', correctPosition: 2 },
          { id: 'r2b_t2_s1', text: 'To test genuine demand, the committee circulated a brief three-question survey across all dormitories.', correctPosition: 0 },
          { id: 'r2b_t2_s5', text: 'Within three weeks of opening, evening seat occupancy consistently stayed above ninety percent.', correctPosition: 4 },
          { id: 'r2b_t2_s2', text: 'After eighty-five percent of respondents backed the plan, the warden approved a modest renovation budget.', correctPosition: 1 },
          { id: 'r2b_t2_s4', text: 'Before opening night, volunteers posted clear etiquette reminders asking readers to mute phones outside.', correctPosition: 3 }
        ],
        explanation: 'Order: Survey demand -> Budget approval -> Physical acoustic & lighting work -> Posting etiquette rules -> Measuring post-launch occupancy.'
      }
    ]
  },
  part3: {
    title: 'Part 3: Opinion Matching',
    instructions: 'Four professionals (A–D) share their views on Continuing Professional Education (CPE) workshops. Match each of the 7 statements to the right person.',
    topic: 'Topic: Effective Formats for Continuing Professional Training',
    people: [
      {
        id: 'A',
        name: 'Person A — Farhan (Senior Manager)',
        text: 'Long three-hour lectures rarely stick when managers return to busy client deadlines on Monday morning. Short sixty-minute case clinics where teams dissect real anonymized errors keep everyone engaged and produce immediate improvements in report quality.'
      },
      {
        id: 'B',
        name: 'Person B — Ayesha (Compliance Officer)',
        text: 'Live sessions are valuable, yet regional staff outside major cities often miss out due to travel costs. Recording high-definition briefings with mandatory five-question knowledge checks ensures equal regulatory updates across every branch regardless of postcode.'
      },
      {
        id: 'C',
        name: 'Person C — Danish (Junior Associate)',
        text: 'What helps me most as a newcomer is structured peer feedback after workshops. Listening to an instructor is useful, but rewriting a short client memo and having a senior mark my tone builds real confidence far faster.'
      },
      {
        id: 'D',
        name: 'Person D — Samina (Curriculum Lead)',
        text: 'The biggest gap I observe is poor timing rather than weak material. Scheduling technical seminars right before quarterly tax deadlines guarantees exhausted rooms and distracted laptops. Spacing workshops cleanly across quieter months transforms participation.'
      }
    ],
    statements: [
      { id: 'op2_1', statement: 'Believes timing workshops outside peak reporting weeks boosts focus.', correctPerson: 'D', explanation: 'Person D emphasizes avoiding quarterly tax deadlines and using quieter months.' },
      { id: 'op2_2', statement: 'Prefers brief practical case sessions over lengthy lectures.', correctPerson: 'A', explanation: 'Person A advocates sixty-minute case clinics dissecting real errors.' },
      { id: 'op2_3', statement: 'Highlights recorded briefings to include distant branch offices.', correctPerson: 'B', explanation: 'Person B notes recorded sessions with checks keep regional staff included without travel cost.' },
      { id: 'op2_4', statement: 'Values hands-on writing practice followed by senior critique.', correctPerson: 'C', explanation: 'Person C learns fastest by rewriting memos and getting senior feedback.' },
      { id: 'op2_5', statement: 'Suggests short follow-up checks on digital training videos.', correctPerson: 'B', explanation: 'Person B recommends mandatory five-question knowledge checks on recordings.' },
      { id: 'op2_6', statement: 'Notes that fatigue before tax deadlines distracts attendees.', correctPerson: 'D', explanation: 'Person D points out exhausted rooms and distracted laptops during busy deadlines.' },
      { id: 'op2_7', statement: 'Finds analyzing anonymized past mistakes improves output immediately.', correctPerson: 'A', explanation: 'Person A links analyzing anonymized errors directly to better report quality.' }
    ]
  },
  part4: {
    title: 'Part 4: Long-Text Comprehension',
    instructions: 'Read the 7-paragraph article. Match 7 of the 8 headings to Paragraphs 1–7. One heading is not needed.',
    passageTitle: 'Modernizing Cold-Chain Logistics for South Asian Agricultural Exports',
    headings: [
      { id: 'H1', text: 'Why post-harvest temperature gaps undermine farm incomes' },
      { id: 'H2', text: 'Shared village pre-cooling hubs for small growers' },
      { id: 'H3', text: 'Solar-assisted storage cutting diesel bills in rural towns' },
      { id: 'H4', text: 'Digital temperature logs building buyer trust overseas' },
      { id: 'H5', text: 'Training drivers and packhouse teams on careful handling' },
      { id: 'H6', text: 'Credit barriers preventing cooperatives from buying equipment' },
      { id: 'H7', text: 'Standardizing recyclable crates to stop transit bruising' },
      { id: 'H8', text: 'Replacing domestic rail freight with passenger airliners' } // Distractor
    ],
    paragraphs: [
      {
        num: 1,
        correctHeadingId: 'H1',
        text: 'Across fertile river plains in South Asia, growers routinely produce premium mangoes, citrus, and winter vegetables that command strong wholesale prices abroad. Yet agricultural economists estimate that nearly a quarter of perishable harvests spoil before reaching urban supermarkets or international seaport terminals. Leaving freshly picked fruit stacked beneath open midday shade for several hours triggers rapid moisture loss, premature sugar breakdown, and internal bruising that cannot be reversed later in transit. Without unbroken cooling from the orchard row to the shipping container, farmers absorb steep price discounts at domestic mandis while overseas importers reject entire refrigerated consignments upon port inspection.'
      },
      {
        num: 2,
        correctHeadingId: 'H2',
        text: 'Because an individual smallholder cultivating three or four acres cannot afford an industrial blast chiller alone, producer cooperatives increasingly pool modest capital into shared district pre-cooling stations. Located within twenty minutes of feeder farm roads, these compact packhouses receive harvest crates directly from morning pickers and lower core fruit temperature steadily within two hours of arrival. Members pay transparent per-kilogram handling fees deducted only after final wholesale settlement, turning an otherwise unattainable capital asset into an affordable seasonal utility shared equitably across dozens of neighboring farming households throughout peak picking weeks.'
      },
      {
        num: 3,
        correctHeadingId: 'H3',
        text: 'In rural agricultural belts where regional grid feeders suffer frequent afternoon voltage drops, heavy diesel generators historically consumed nearly half of a cold-room operator\'s monthly operating budget. Recent cooperative installations pair high-efficiency rooftop photovoltaic arrays with insulated thermal phase-change banks that freeze ice-packs during peak midday sunshine hours. Once ambient evening temperatures drop, stored thermal energy keeps insulated storage chambers steady through the night without noisy fuel combustion or exhaust fumes. Early cooperative energy audits show net cooling expenses dropping by forty percent while shielding delicate produce against sudden midnight grid blackouts.'
      },
      {
        num: 4,
        correctHeadingId: 'H7',
        text: 'Temperature control alone fails when tender crops are stacked loosely inside overfilled wooden boxes or woven jute sacks that collapse under uneven rural road vibration. Progressive regional exporters now mandate ventilated, stackable polypropylene crates engineered to lock securely atop one another without crushing delicate bottom layers during braking. Standardized external crate dimensions also slide neatly onto automated port pallets, trimming manual truck unloading times in half at crowded wholesale docks. Although upfront crate deposit ledgers require careful tracking across village collection centres, durable reusable containers survive five full harvest seasons and slash physical transit waste dramatically.'
      },
      {
        num: 5,
        correctHeadingId: 'H4',
        text: 'Winning premium supermarket contracts in Europe, East Asia, or the Gulf demands verifiable documentary proof that cold-chain thresholds held steady across every border crossing. Export lorries increasingly carry tamper-resistant wireless loggers that record relative humidity and cabin air temperature every fifteen minutes from initial packhouse departure through final customs clearance. Whenever international buyers scan a shipment\'s digital code at receiving warehouses, an unbroken chart confirms that refrigerated compressors never switched off overnight to save diesel fuel. Transparent audit trails shorten lengthy port disputes and unlock dependable multi-season procurement contracts with stable pricing.'
      },
      {
        num: 6,
        correctHeadingId: 'H6',
        text: 'Despite clear economic returns, expanding rural cold networks slows down whenever small cooperatives approach commercial banks for multi-year refrigeration equipment loans. Many urban lending officers insist on city real-estate collateral that village farmer associations simply do not possess, treating agricultural cooling plants as high-risk seasonal speculation. Development finance specialists argue that verified warehouse-receipt guarantees, tripartite buyer contracts, and lease-to-own machinery agreements offer far safer lending structures with predictable repayment schedules. Until commercial banking models adapt to seasonal rural cash cycles, promising cold-chain pilots remain heavily concentrated near metropolitan highway corridors.'
      },
      {
        num: 7,
        correctHeadingId: 'H5',
        text: 'Finally, even spotless refrigerated trailers underperform if seasonal loading crews leave insulated rear doors propped open during midday tea breaks or stack cardboard cartons flush against cold-air ceiling vents. Leading export houses now run short bilingual refresher workshops ahead of every harvest peak, demonstrating proper airflow spacing, gentle crate lifting, and rapid pre-departure seal checklists. Equipping lorry drivers with clear cabin dashboard alerts empowers frontline staff to catch worn rubber gaskets or compressor faults early rather than discovering spoiled cargo days later at port. Hardware investments endure permanently only when everyday handling discipline advances alongside them.'
      }
    ]
  }
};

export const READING_SET_3 = {
  id: 'read_set_3',
  label: 'Practice Paper C — Workplace & Digital Systems',
  pool: 'practice',
  part1: {
    title: 'Part 1: Sentence Comprehension',
    instructions: 'Choose the most appropriate word to complete each of the 5 sentences.',
    questions: [
      {
        id: 'rp3_01',
        prompt: 'All visiting speakers must wear a temporary security badge while _____ inside the main building.',
        options: ['remaining', 'forgetting', 'cancelling'],
        correctIndex: 0,
        explanation: '"Remaining inside" accurately fits staying on premises.'
      },
      {
        id: 'rp3_02',
        prompt: 'The finance committee postponed its vote so members could _____ the revised budget notes.',
        options: ['study', 'decorate', 'hesitate'],
        correctIndex: 0,
        explanation: 'Members "study" budget notes before voting.'
      },
      {
        id: 'rp3_03',
        prompt: 'Regular backup checks _____ that student work is never lost during unexpected server restarts.',
        options: ['ensure', 'avoid', 'complain'],
        correctIndex: 0,
        explanation: '"Ensure" means make certain that data stays safe.'
      },
      {
        id: 'rp3_04',
        prompt: 'Because the morning train arrived twenty minutes late, the seminar began slightly behind _____.',
        options: ['schedule', 'weather', 'luggage'],
        correctIndex: 0,
        explanation: '"Behind schedule" is the fixed English idiom for running late.'
      },
      {
        id: 'rp3_05',
        prompt: 'Please write your candidate registration number _____ on the top corner of every annexure.',
        options: ['clearly', 'loudly', 'softly'],
        correctIndex: 0,
        explanation: 'Numbers on forms should be written "clearly".'
      }
    ]
  },
  part2: {
    title: 'Part 2: Text Cohesion',
    instructions: 'Two separate ordering tasks. Sentence 1 is fixed in each task. Arrange Sentences 2–6 into the most logical sequence.',
    tasks: [
      {
        id: 'r3b_t1',
        title: 'Task 2A: Migrating Client Files to an Encrypted Portal',
        fixedFirstSentence: '1. Last quarter, our advisory practice moved away from sending large spreadsheet attachments by email.',
        sentences: [
          { id: 'r3b_t1_s4', text: 'Once clients activated two-factor login codes, upload speeds and version tracking improved immediately.', correctPosition: 3 },
          { id: 'r3b_t1_s2', text: 'To manage the shift smoothly, the operations team piloted the portal first with five long-standing clients.', correctPosition: 1 },
          { id: 'r3b_t1_s1', text: 'Security reviews had warned that unencrypted attachments risked exposing sensitive payroll schedules.', correctPosition: 0 },
          { id: 'r3b_t1_s5', text: 'Encouraged by zero lost files during tax season, the firm retired legacy email dropboxes altogether.', correctPosition: 4 },
          { id: 'r3b_t1_s3', text: 'Feedback from that trial helped simplify folder labels before rolling out access to every account.', correctPosition: 2 }
        ],
        explanation: 'Logical sequence: Security driver -> Pilot with five clients -> Feedback refinement -> Active roll-out gains -> Retiring legacy email.'
      },
      {
        id: 'r3b_t2',
        title: 'Task 2B: Reducing Paper Consumption Across Regional Desks',
        fixedFirstSentence: '1. An internal audit revealed that our four regional branches printed over ninety thousand pages each month.',
        sentences: [
          { id: 'r3b_t2_s3', text: 'Simultaneously, printers were reconfigured to require a staff ID tap before releasing queued jobs.', correctPosition: 2 },
          { id: 'r3b_t2_s1', text: 'Nearly a third of those pages were abandoned beside shared copiers without ever being collected.', correctPosition: 0 },
          { id: 'r3b_t2_s5', text: 'At year end, paper savings funded two extra quiet study booths for exam trainees.', correctPosition: 4 },
          { id: 'r3b_t2_s2', text: 'To eliminate needless waste, department heads enabled double-sided printing as the office default.', correctPosition: 1 },
          { id: 'r3b_t2_s4', text: 'Within sixty days, monthly cartridge and ream orders dropped by almost half.', correctPosition: 3 }
        ],
        explanation: 'Order: Uncollected waste finding -> Double-sided defaults -> ID tap release -> Measurable 60-day reduction -> Reinvesting savings.'
      }
    ]
  },
  part3: {
    title: 'Part 3: Opinion Matching',
    instructions: 'Four professionals (A–D) share their views on paperless audit workpapers. Match each of the 7 statements to the right speaker.',
    topic: 'Topic: Paperless Audit Documentation & Review',
    people: [
      {
        id: 'A',
        name: 'Person A — Omar (Audit Partner)',
        text: 'Searching across thousands of PDF working papers by keyword saves partners hours before sign-off meetings. However, trainees sometimes attach huge scanned folders without summarizing key exceptions at the top; clean digital indexing matters just as much as storage speed.'
      },
      {
        id: 'B',
        name: 'Person B — Mahnoor (IT Security Specialist)',
        text: 'Cloud audit workspaces protect client confidentiality far better than cardboard archive boxes sitting in office corridors. Every view and edit leaves an automatic timestamped trail, provided firms enforce strong password hygiene and revoke access the moment an engagement closes.'
      },
      {
        id: 'C',
        name: 'Person C — Zubair (Field Senior)',
        text: 'I still sketch flowcharts with pen and notebook during factory walk-throughs because balancing an open laptop beside noisy assembly lines feels awkward. Later that evening at the hotel desk, uploading clean typed notes to the shared file gives me the best of both worlds.'
      },
      {
        id: 'D',
        name: 'Person D — Hira (Quality Reviewer)',
        text: 'Before switching fully paperless, teams must invest in dual widescreen monitors at review desks. Comparing a trial balance on a tiny thirteen-inch laptop screen while scrolling through footnotes triggers avoidable eyestrain and slows down senior reviews.'
      }
    ],
    statements: [
      { id: 'op3_1', statement: 'Believes large dual displays are essential for comfortable digital reviews.', correctPerson: 'D', explanation: 'Person D highlights eyestrain on small screens and recommends dual widescreen monitors.' },
      { id: 'op3_2', statement: 'Combines handwritten field notes with evening digital uploads.', correctPerson: 'C', explanation: 'Person C prefers notebook sketches on the factory floor, typed up later.' },
      { id: 'op3_3', statement: 'Points out that digital audit logs track every file view automatically.', correctPerson: 'B', explanation: 'Person B stresses timestamped access trails and prompt access revocation.' },
      { id: 'op3_4', statement: 'Criticizes attaching bulky PDF files without clear top summaries.', correctPerson: 'A', explanation: 'Person A notes trainees attach huge folders without summarizing exceptions.' },
      { id: 'op3_5', statement: 'Finds typing or carrying laptops awkward in noisy industrial areas.', correctPerson: 'C', explanation: 'Person C dislikes balancing a laptop beside noisy assembly lines.' },
      { id: 'op3_6', statement: 'Appreciates fast keyword search ahead of final review meetings.', correctPerson: 'A', explanation: 'Person A saves hours using keyword search across PDF files.' },
      { id: 'op3_7', statement: 'Reminds firms to remove staff permissions as soon as projects finish.', correctPerson: 'B', explanation: 'Person B emphasizes revoking access once an engagement closes.' }
    ]
  },
  part4: {
    title: 'Part 4: Long-Text Comprehension',
    instructions: 'Read the 7-paragraph article. Match 7 of the 8 headings to Paragraphs 1–7. One heading is not needed.',
    passageTitle: 'Designing Calmer, Healthier Open-Plan Professional Offices',
    headings: [
      { id: 'H1', text: 'Why early open-plan layouts hurt concentration' },
      { id: 'H2', text: 'Using quiet booths and zoning to balance teamwork and focus' },
      { id: 'H3', text: 'Acoustic ceiling panels absorbing background chatter' },
      { id: 'H4', text: 'Daylight and indoor greenery boosting afternoon alertness' },
      { id: 'H5', text: 'Adjustable chairs preventing long-term posture strain' },
      { id: 'H6', text: 'Shared etiquette agreements keeping noise predictable' },
      { id: 'H7', text: 'Measuring air quality before redesigning floor space' },
      { id: 'H8', text: 'Moving corporate headquarters out of city centres entirely' } // Distractor
    ],
    paragraphs: [
      {
        num: 1,
        correctHeadingId: 'H1',
        text: 'When corporate real-estate planners first tore down private office walls twenty years ago, they promised effortless spontaneous collaboration, brighter common floors, flexible team seating, and noticeably lower seasonal heating expenses. Yet post-occupancy workplace surveys quickly exposed a persistent unintended side effect: audit analysts and tax associates handling dense financial models repeatedly lost their train of thought whenever nearby phone conversations echoed across uninterrupted rows of desks. Far from sparking productive teamwork, constant ambient chatter forced fatigued employees to wear bulky noise-cancelling headphones all afternoon and retreat into silent chat messages rather than holding brief constructive face-to-face conversations beside colleagues.'
      },
      {
        num: 2,
        correctHeadingId: 'H2',
        text: 'Modern office architects increasingly replace uniform open desk halls with thoughtful activity-based zoning tailored to distinct daily professional tasks and acoustic needs. High-traffic reception lounges, quick stand-up boards, visual project timelines, and shared project tables are deliberately clustered close to staff kitchenettes where lively brainstorming and informal greetings feel natural and welcome. Meanwhile, dedicated deep-focus quiet wings equipped with glass-fronted single-person acoustic booths give professionals reliable privacy for confidential client calls, sensitive peer quality reviews, or uninterrupted timed exam preparation without forcing busy trainees to commute all the way back home merely to read complex technical material calmly and accurately.'
      },
      {
        num: 3,
        correctHeadingId: 'H3',
        text: 'Controlling distracting speech reverberation requires treating hard reflective building surfaces directly rather than merely printing polite corridor notices asking colleagues to whisper. Hanging dense recycled felt baffles from exposed concrete ceilings, laying soft cushioned carpet tiles along central walking aisles, and positioning upholstered fabric pinboards between open desk clusters absorb mid-frequency voice waves before they travel across the entire floorplate. Even subtle ambient sound-masking emitters tucked unobtrusively near overhead air diffusers smooth out sudden footsteps, chair scrapes, or distant keyboard clatter so minor background noises blend harmlessly rather than breaking fragile mental concentration.'
      },
      {
        num: 4,
        correctHeadingId: 'H4',
        text: 'Natural lighting and visual warmth play an equally decisive role in sustaining steady mental alertness past late-afternoon filing deadlines. Positioning shared bench desks perpendicular to tall perimeter windows allows natural daylight to penetrate deeply across the office without casting harsh mirror glare across dual laptop monitors. Adding hardy, low-maintenance indoor plants along low storage partitions softens sterile concrete geometry and visually marks quiet study areas, while warm-spectrum adjustable desk lamps help evening audit teams avoid eyestrain caused by cool overhead fluorescent flicker during demanding statutory reporting cycles and late revision sessions.'
      },
      {
        num: 5,
        correctHeadingId: 'H7',
        text: 'Before commissioning expensive interior glass partitions, experienced facility engineers routinely monitor indoor carbon dioxide concentration, relative humidity balance, and fresh-air turnover across crowded conference rooms. Stale, poorly circulated air trapped inside sealed glass boxes frequently triggers unexplained afternoon drowsiness, mild headaches, and noticeably slower analytical problem-solving during ninety-minute team briefings, regardless of how modern the chairs look. Installing demand-controlled mechanical ventilation vents linked directly to room occupancy sensors keeps oxygen levels crisp throughout back-to-back client workshops while simultaneously lowering winter heating waste and reducing seasonal respiratory illness across dense office floors.'
      },
      {
        num: 6,
        correctHeadingId: 'H5',
        text: 'Long hours examining detailed multi-tab spreadsheets and drafting formal client correspondence also place steady cumulative mechanical strain on wrists, necks, shoulders, and lower backs. Forward-looking advisory firms therefore pair supportive lumbar task chairs and optional electric sit-stand frames with clear thirty-second workstation setup diagrams illustrating healthy monitor eye height and neutral forearm posture. Encouraging brief standing stretch intervals every hour prevents recurring musculoskeletal stiffness far more effectively than handing out generic wellness brochures only after staff report persistent discomfort or request prolonged physiotherapy leave during peak quarter-end work.'
      },
      {
        num: 7,
        correctHeadingId: 'H6',
        text: 'Even thoughtfully engineered rooms lose their calm atmosphere rapidly without explicit, mutually agreed team habits shared respectfully across every seniority level. High-performing professional offices adopt simple everyday etiquette printed cleanly on shared floor guides: impromptu technical troubleshooting belongs inside side booths, speakerphones remain disabled along open desk benches, and subtle desk indicators signal uninterrupted deadline windows. When senior partners visibly respect those exact everyday boundaries alongside newly inducted first-year audit trainees, modern open-plan workplaces finally reconcile energetic daily mentorship with the quiet, sustained precision that complex professional writing and rigorous financial analysis consistently demand.'
      }
    ]
  }
};

export const READING_SETS = [
  { id: 'read_set_1', label: 'Mock Paper A — Infrastructure & Hybrid Work', pool: 'exam', ...READING_EXAM_SET },
  READING_SET_2,
  READING_SET_3
];

// Second Reading Practice Set for Practice Centre so learners have extra material
export const READING_PRACTICE_SET = {
  part1: READING_SET_2.part1.questions,
  sets: [READING_SET_2, READING_SET_3]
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

export const WRITING_SET_2 = {
  id: 'write_set_2',
  label: 'Practice Set B — Campus Workshop Relocation',
  pool: 'practice',
  part1: {
    title: 'Part 1: Word-Level Writing',
    instructions: 'Write short, word-level replies (1–5 words each) to the 5 onboarding prompts.',
    maxRecommendedWords: 5,
    prompts: [
      { id: 'w2_1_1', prompt: 'What is your preferred morning study slot?', sample: 'Eight thirty' },
      { id: 'w2_1_2', prompt: 'Which office software do you use most?', sample: 'Microsoft Excel' },
      { id: 'w2_1_3', prompt: 'How do you commute to campus?', sample: 'Metro bus' },
      { id: 'w2_1_4', prompt: 'Name one business quality you admire.', sample: 'Punctuality' },
      { id: 'w2_1_5', prompt: 'Which topic do you plan to revise tonight?', sample: 'Passive voice' }
    ]
  },
  part2: {
    title: 'Part 2: Short-Text Writing',
    instructions: 'Respond to the Peer Mentoring Club application form in 20–30 words.',
    minWords: 20,
    maxWords: 30,
    prompt: 'Explain briefly why you would like to volunteer as a peer study mentor for first-term candidates and what communication habit you will emphasize. (20–30 words)',
    modelAnswer: 'I want to mentor newcomers because structured encouragement lowers exam anxiety early. I will emphasize reading instructions carefully and planning concise outlines before writing full responses.'
  },
  part3: {
    title: 'Part 3: Three Written Responses',
    instructions: 'Reply to three student forum questions on professional communication habits in 30–40 words each.',
    minWords: 30,
    maxWords: 40,
    prompts: [
      {
        id: 'w2_3_1',
        speaker: 'Sara (Mentoring Lead)',
        prompt: 'What is the biggest difference between university essays and workplace memos? (30–40 words)',
        modelAnswer: 'University essays reward extended theory, whereas workplace memos demand immediate clarity. Busy managers need the main conclusion in the opening sentence, supported by brief evidence and clear next actions rather than long background paragraphs.'
      },
      {
        id: 'w2_3_2',
        speaker: 'Usman (Audit Trainee)',
        prompt: 'How do you stay polite when declining an unrealistic deadline from a senior colleague? (30–40 words)',
        modelAnswer: 'I explain my current active workload calmly using specific deliverable dates, confirm which priority matters most to them, and propose the earliest realistic completion time instead of simply saying no or missing the commitment silently.'
      },
      {
        id: 'w2_3_3',
        speaker: 'Neha (Peer Candidate)',
        prompt: 'Do short daily flashcards actually help with formal business collocations? (30–40 words)',
        modelAnswer: 'Yes, brief daily flashcards help strongly when you memorize complete word pairs rather than isolated single words. Reviewing "mitigate risk" or "meet a deadline" in context builds instant accuracy under strict exam timers.'
      }
    ]
  },
  part4: {
    title: 'Part 4: Formal & Informal Writing',
    instructions: 'Read the announcement below and write BOTH emails carefully matching tone and word limits.',
    announcement: 'ANNOUNCEMENT — ECS Mock Feedback Clinic Venue & Timing Shift: Due to unexpected ceiling maintenance in Hall B, Saturday\'s 10:00 a.m. Writing & Reading Clinic has been relocated to Seminar Room 4 (Third Floor) and moved to 2:00 p.m. Coffee break vouchers will be provided, though seating is capped at 35 candidates on a first-come basis.',
    informalTask: {
      label: 'Email 1 — Informal Email (40–50 words)',
      audience: 'To your study buddy (Hamza)',
      minWords: 40,
      maxWords: 50,
      prompt: 'Write a friendly informal email to Hamza letting him know Saturday\'s clinic moved to 2:00 p.m. in Seminar Room 4 and suggesting when to arrive so you both get seats.',
      modelAnswer: 'Hey Hamza,\n\nHeads-up—Saturday\'s writing clinic moved from Hall B to Seminar Room 4 on the third floor, and it now starts at 2:00 p.m. instead of ten. Since seats are capped at 35, let\'s meet downstairs at 1:35 p.m. to grab spots together!\n\nCheers,\nBilal'
    },
    formalTask: {
      label: 'Email 2 — Formal Email (120–150 words)',
      audience: 'To the Student Affairs Director (Mr. Kamran Tariq)',
      minWords: 120,
      maxWords: 150,
      prompt: 'Write a formal email to Mr. Kamran Tariq explaining why the 2:00 p.m. shift and 35-seat limit may exclude outstation trainees, and politely requesting a parallel live stream or second afternoon session.',
      modelAnswer: 'Dear Mr. Tariq,\n\nThank you for arranging Saturday\'s ECS Mock Feedback Clinic in Seminar Room 4 following the maintenance update in Hall B.\n\nWhile I appreciate the quick relocation, moving the start time to 2:00 p.m. and capping attendance at thirty-five seats creates difficulty for outstation trainees whose return coaches depart at 4:30 p.m., as well as many candidates who registered earlier for Hall B.\n\nWould your office consider enabling a live audio-visual stream for overflow attendees or opening a second brief session at 11:00 a.m. in an adjacent classroom? Sharing the annotated sample slides afterward on the student portal would also ensure every registered candidate benefits equally.\n\nThank you for considering this request and supporting our examination readiness.\n\nYours sincerely,\nBilal Raza\nCA Trainee (CRN-51904)'
    }
  }
};

export const WRITING_SET_3 = {
  id: 'write_set_3',
  label: 'Practice Set C — Digital Check-In Policy',
  pool: 'practice',
  part1: {
    title: 'Part 1: Word-Level Writing',
    instructions: 'Write short, word-level replies (1–5 words each) to the 5 check-in prompts.',
    maxRecommendedWords: 5,
    prompts: [
      { id: 'w3_1_1', prompt: 'What is your strongest ECS reading skill?', sample: 'Sentence comprehension' },
      { id: 'w3_1_2', prompt: 'Which writing part needs more timing discipline?', sample: 'Formal email' },
      { id: 'w3_1_3', prompt: 'What tool helps you track mistakes?', sample: 'Mistake notebook' },
      { id: 'w3_1_4', prompt: 'How many mock papers have you tried?', sample: 'Two full mocks' },
      { id: 'w3_1_5', prompt: 'What motivates your daily study habit?', sample: 'Career progression' }
    ]
  },
  part2: {
    title: 'Part 2: Short-Text Writing',
    instructions: 'Respond to the Audit Research Digest sign-up question in 20–30 words.',
    minWords: 20,
    maxWords: 30,
    prompt: 'Tell the editorial desk which business communication topic you want featured in next month\'s digest and why it matters for trainees. (20–30 words)',
    modelAnswer: 'Please feature practical examples of polite discrepancy follow-up emails. Trainees often hesitate when querying missing client invoices, so clear diplomatic phrasing templates would help immediately on engagements.'
  },
  part3: {
    title: 'Part 3: Three Written Responses',
    instructions: 'Answer three peer discussion prompts on study discipline and teamwork in 30–40 words each.',
    minWords: 30,
    maxWords: 40,
    prompts: [
      {
        id: 'w3_3_1',
        speaker: 'Maha (Study Group Host)',
        prompt: 'Why is proofreading your final writing task harder at the end of a long exam? (30–40 words)',
        modelAnswer: 'Mental fatigue after ninety minutes makes writers read what they intended rather than what appears on screen. Reserving three dedicated minutes strictly to verify verb agreement, spelling, and word limits catches small slips reliably.'
      },
      {
        id: 'w3_3_2',
        speaker: 'Salman (Trainee Accountant)',
        prompt: 'How should a trainee respond if two seniors assign conflicting deadlines? (30–40 words)',
        modelAnswer: 'Politely inform both seniors promptly in a single concise message summarizing both tasks and current completion estimates. Asking them to confirm priority prevents hidden delays and demonstrates mature workload ownership.'
      },
      {
        id: 'w3_3_3',
        speaker: 'Iqra (Senior Candidate)',
        prompt: 'What helped you eliminate casual texting habits from formal emails? (30–40 words)',
        modelAnswer: 'Keeping a personal Mistake Notebook of overly casual phrases helped tremendously. Whenever I catch informal shortcuts like "pls" or "kindly do the needful", I replace them with direct, specific action verbs.'
      }
    ]
  },
  part4: {
    title: 'Part 4: Formal & Informal Writing',
    instructions: 'Read the announcement below and write BOTH emails carefully matching register and word limits.',
    announcement: 'OFFICIAL CIRCULAR — Mandatory Biometric Check-In & Locker Rule: Starting next Monday, all candidates entering the Regional Mock Test Wing must scan biometric ID cards 30 minutes prior to login and store smartwatches inside corridor lockers. Candidates arriving less than 15 minutes before test login will be rescheduled to the next weekly cycle.',
    informalTask: {
      label: 'Email 1 — Informal Email (40–50 words)',
      audience: 'To your friend (Zainab)',
      minWords: 40,
      maxWords: 50,
      prompt: 'Write a quick informal email to your friend Zainab warning her about the new biometric check-in and 15-minute cut-off rule for Monday\'s mock test.',
      modelAnswer: 'Hi Zainab,\n\nQuick reminder before Monday—the test wing just introduced mandatory biometric check-in 30 minutes early, and smartwatches must stay in corridor lockers. Anyone arriving under 15 minutes before login gets deferred a week! Let\'s leave home earlier at 8:00 a.m.\n\nBest,\nSana'
    },
    formalTask: {
      label: 'Email 2 — Formal Email (120–150 words)',
      audience: 'To the Examination Operations Head (Ms. Farah Siddiqui)',
      minWords: 120,
      maxWords: 150,
      prompt: 'Write a formal email to Ms. Farah Siddiqui supporting the security improvements while respectfully raising concern about possible biometric queue delays on opening morning and proposing practical mitigations.',
      modelAnswer: 'Dear Ms. Siddiqui,\n\nI am writing to acknowledge the new biometric check-in and locker circular taking effect next Monday at the Regional Mock Test Wing.\n\nWhile candidates appreciate the strengthened identity security and uniform locker rules, requiring every examinee to complete first-time biometric scanning thirty minutes prior to login may cause unanticipated corridor queues on the opening morning. Candidates arriving responsibly twenty-five minutes ahead could inadvertently cross the strict fifteen-minute cut-off solely due to scanner congestion.\n\nCould the operations team kindly open a second registration desk during the initial week or stamp arrival timestamps at the corridor entrance? Providing a brief ten-minute grace window on Day 1 would ensure fair enforcement without penalizing punctual candidates.\n\nThank you for your attention and steady guidance.\n\nYours sincerely,\nSana Tariq\nCA Trainee (CRN-54218)'
    }
  }
};

export const WRITING_SETS = [
  { id: 'write_set_1', label: 'Mock Set A — Lab Transformer Maintenance', pool: 'exam', ...WRITING_EXAM_SET },
  WRITING_SET_2,
  WRITING_SET_3
];

/**
 * Deterministic-friendly / balanced mock exam assembly helper.
 * Picks 25 balanced Grammar items across all 13 topics, 25 balanced Vocab items
 * across all 4 subtypes, and selects a complete Reading & Writing set while
 * preferring items not seen in `recentQuestionIds`.
 */
export function buildBalancedMockExam({ recentQuestionIds = [], preferredSetIndex = null } = {}) {
  const recentSet = new Set(Array.isArray(recentQuestionIds) ? recentQuestionIds : []);

  const pickFresh = (pool, count) => {
    const unseen = pool.filter((q) => !recentSet.has(q.id));
    const seen = pool.filter((q) => recentSet.has(q.id));
    const ordered = [...unseen, ...seen];
    return ordered.slice(0, count);
  };

  // Balanced 25 Grammar across 13 topics (aim ~2 per topic)
  const grammarPicked = [];
  const pickedGrammarIds = new Set();
  GRAMMAR_TOPICS.forEach((topic) => {
    const topicPool = GRAMMAR_BANK.filter((q) => q.topic === topic);
    const chosen = pickFresh(topicPool, 2);
    chosen.forEach((q) => {
      if (grammarPicked.length < 25 && !pickedGrammarIds.has(q.id)) {
        grammarPicked.push(q);
        pickedGrammarIds.add(q.id);
      }
    });
  });
  if (grammarPicked.length < 25) {
    const remaining = GRAMMAR_BANK.filter((q) => !pickedGrammarIds.has(q.id));
    pickFresh(remaining, 25 - grammarPicked.length).forEach((q) => {
      grammarPicked.push(q);
      pickedGrammarIds.add(q.id);
    });
  }

  // Balanced 25 Vocabulary across 4 subtypes (6 + 6 + 7 + 6)
  const subtypeQuotas = [
    ['Word Matching', 6],
    ['Word Definitions', 6],
    ['Word Usage', 7],
    ['Collocations & Pairs', 6]
  ];
  const vocabPicked = [];
  const pickedVocabIds = new Set();
  subtypeQuotas.forEach(([subtype, quota]) => {
    const pool = VOCAB_EXAM_BANK.filter((q) => q.subtype === subtype);
    pickFresh(pool, quota).forEach((q) => {
      if (!pickedVocabIds.has(q.id)) {
        vocabPicked.push(q);
        pickedVocabIds.add(q.id);
      }
    });
  });
  if (vocabPicked.length < 25) {
    const remaining = VOCAB_EXAM_BANK.filter((q) => !pickedVocabIds.has(q.id));
    pickFresh(remaining, 25 - vocabPicked.length).forEach((q) => {
      vocabPicked.push(q);
      pickedVocabIds.add(q.id);
    });
  }

  const rIdx = typeof preferredSetIndex === 'number' && preferredSetIndex >= 0
    ? preferredSetIndex % READING_SETS.length
    : 0;
  const wIdx = typeof preferredSetIndex === 'number' && preferredSetIndex >= 0
    ? preferredSetIndex % WRITING_SETS.length
    : 0;

  return {
    grammar: grammarPicked.slice(0, 25),
    vocab: vocabPicked.slice(0, 25),
    reading: READING_SETS[rIdx],
    writing: WRITING_SETS[wIdx],
    setIndex: rIdx
  };
}
