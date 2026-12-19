'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  GraduationCap,
  ArrowRight,
  BookOpen,
  PenTool,
  Layers,
  LayoutDashboard,
  Sparkles,
  Zap,
  ShieldCheck,
  Menu,
  X,
  Languages,
  Award,
  Volume2,
  Settings,
  Download,
  CheckCircle2,
  ChevronDown,
  RefreshCw,
  Eye,
  EyeOff,
  ExternalLink,
  ArrowUp,
  Bookmark,
  BookmarkCheck,
  Copy,
  Check,
  ChevronLeft,
  ChevronRight,
  Lightbulb,
  CheckCircle,
  XCircle,
  Target,
} from 'lucide-react';
import {
  migrateNextStorageIfNeeded,
  saveHomepageItemToUnifiedBank,
  syncGeminiApiKeyStorage,
  getSyncedGeminiApiKey,
} from '@/lib/engi-storage';

function getSettingsSnapshot() {
  if (typeof window === 'undefined') {
    return JSON.stringify({ name: '', gender: 'male', key: '' });
  }
  const name = localStorage.getItem('engi_user_name') || '';
  const gender = localStorage.getItem('engi_user_gender') || 'male';
  const key = getSyncedGeminiApiKey();
  return JSON.stringify({ name, gender, key });
}

function subscribeSettings(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener('engi_settings_change', callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener('engi_settings_change', callback);
  };
}

const practiceItems = {
  urdu: [
    {
      id: 'u1',
      thought: 'Aapka is audit report key barey mein kia khayal hai?',
      english: 'What is your opinion regarding this audit report?',
      formal: 'Could you kindly share your assessment of this draft audit report?',
      context: 'Senior Manager Consultation',
      examinerTip:
        "Avoid 'What is your idea about this?'. Use 'opinion regarding' or 'assessment of' in ICAP writing.",
      difficulty: 'Basic',
    },
    {
      id: 'u2',
      thought: 'Main is financial statement se poori tarah muttafiq hoon.',
      english: 'I agree with these financial statements.',
      formal: 'I concur with the conclusions presented in the financial statements.',
      context: 'Audit Team Debrief',
      examinerTip: "Never write 'I am agree'. 'Agree' is an active verb, not an adjective.",
      difficulty: 'Essential',
    },
    {
      id: 'u3',
      thought: 'Hum kal client meeting schedule kar lein ge.',
      english: 'We will schedule the client meeting tomorrow.',
      formal: 'We propose convening with the client tomorrow at your earliest convenience.',
      context: 'Client Engagement',
      examinerTip: "Use 'schedule' or 'convene' instead of casual phrasing.",
      difficulty: 'Intermediate',
    },
    {
      id: 'u4',
      thought: 'Is voucher mein calculation ki ghalti nazar aa rahi hai.',
      english: 'There appears to be a calculation discrepancy in this voucher.',
      formal: 'An arithmetic discrepancy has been identified in voucher sequence #402.',
      context: 'Audit Observation Memo',
      examinerTip: "Use 'discrepancy' or 'variance' rather than basic 'mistake' in working papers.",
      difficulty: 'Advanced',
    },
    {
      id: 'u5',
      thought: 'Management ne documentation dene mein der kardi.',
      english: 'Management delayed providing the requested documentation.',
      formal: 'There was a delay by management in submitting the supporting audit documentation.',
      context: 'Audit Scope Limitation',
      examinerTip: 'State facts neutrally without accusatory phrasing in ICAP working papers.',
      difficulty: 'Intermediate',
    },
  ],
  grammar: [
    {
      id: 'g1',
      incorrect: 'I am agree with the auditor recommendation.',
      correct: "I agree with the auditor's recommendation.",
      rule: "'Agree' is a verb, not an adjective. Never write 'I am agree'.",
      whyCommon: "Literal translation of Urdu 'Main raazi hoon' causes learners to add 'am'.",
      icapImpact: 'Penalized under Grammatical Accuracy in ICAP ECS Core and Writing sections.',
      difficulty: 'High Frequency Error',
    },
    {
      id: 'g2',
      incorrect: 'We will revert back to you regarding the tax inquiry.',
      correct: 'We will reply to you regarding the tax inquiry.',
      rule: "'Revert' means returning to a prior state. Adding 'back' is redundant.",
      whyCommon: 'Frequent corporate phrasing error in regional email correspondence.',
      icapImpact: 'Flagged by examiners for redundancy and imprecise word choice.',
      difficulty: 'Corporate Habit',
    },
    {
      id: 'g3',
      incorrect: 'We discussed about the reconciliation issue yesterday.',
      correct: 'We discussed the reconciliation issue yesterday.',
      rule: "'Discuss' is a transitive verb and takes a direct object without 'about'.",
      whyCommon: "Confused with 'talk about'. Write 'talk about' OR 'discuss'.",
      icapImpact: 'Tested directly in Core Grammar 3-option MCQs.',
      difficulty: 'Core Grammar',
    },
    {
      id: 'g4',
      incorrect: 'The balance sheet has been completed by myself.',
      correct: 'I completed the balance sheet / The balance sheet was completed by me.',
      rule: "Reflexive pronouns ('myself') cannot replace 'I' or 'me' without an antecedent.",
      whyCommon: 'Misguided attempt to sound overly formal in accounting firms.',
      icapImpact: 'Pronoun usage violation penalized in Business Writing.',
      difficulty: 'Formal Memo',
    },
    {
      id: 'g5',
      incorrect: 'He did not gave the bank confirmation certificate.',
      correct: 'He did not give the bank confirmation certificate.',
      rule: "After auxiliary 'did / did not', always use the base form (V1) of the verb.",
      whyCommon: 'Double past tense marking in spoken audit inquiries.',
      icapImpact: 'Fundamental verb-form accuracy rule tested across Core & Writing.',
      difficulty: 'Grammar Core',
    },
  ],
  vocab: [
    {
      id: 'v1',
      word: 'Accrual Accounting',
      urdu: 'Wajib-ul-ada hisab kitab (Deni/Leni buniyaad)',
      definition: 'Recording revenue and expenses when they are incurred, regardless of when cash is exchanged.',
      example: 'The firm adopts accrual accounting to match revenue with monthly operational expenses.',
      examUse: 'Core terminology across ICAP accounting and business correspondence.',
      difficulty: 'Fundamental',
    },
    {
      id: 'v2',
      word: 'Material Misstatement',
      urdu: 'Numaya Ghalat Bayani / Ahem ghalti',
      definition: 'An error or omission in financial statements significant enough to alter user decision-making.',
      example: 'Auditors perform risk assessment to identify assertions susceptible to material misstatement.',
      examUse: 'Essential audit register for ICAP CAF and CFAP reporting.',
      difficulty: 'Core Audit',
    },
    {
      id: 'v3',
      word: 'Bank Reconciliation',
      urdu: 'Bank aur Cash Book ka Mautabqat / Hisab Barabar',
      definition: 'The systematic comparison of company cash book balances with bank statements to resolve differences.',
      example: 'Monthly bank reconciliation statements prevent unrecorded charges and timing errors.',
      examUse: 'Frequent context in working papers and formal office memos.',
      difficulty: 'Standard',
    },
    {
      id: 'v4',
      word: 'Going Concern Assumption',
      urdu: 'Idaray ki musalsal jari rehne ki umeed',
      definition: 'The foundational accounting assumption that an entity will continue operating for the foreseeable future.',
      example: 'Management must provide verifiable cash-flow forecasts supporting going concern status.',
      examUse: 'High-register assurance phrase used in management letters.',
      difficulty: 'Advanced',
    },
    {
      id: 'v5',
      word: 'Depreciation vs. Amortization',
      urdu: 'Tangible aur Intangible asason ki qeemat mein kami',
      definition: 'Depreciation allocates the cost of tangible assets; amortization allocates the cost of intangible assets.',
      example: 'Plant equipment is depreciated over 10 years, whereas patent software is amortized over 5 years.',
      examUse: 'Key distinction in precise financial writing.',
      difficulty: 'Essential',
    },
  ],
  quiz: [
    {
      id: 'q1',
      question: 'Which of the following sentences is grammatically accurate for an audit memo?',
      scenario: 'Reporting a reconciliation issue to the engagement partner',
      options: [
        "I am agree with the manager's observation.",
        'We discussed about the discrepancy during the meeting.',
        "I agree with the manager's observation regarding the discrepancy.",
        'The reconciliation report was prepared by myself.',
      ],
      correctIndex: 2,
      explanation:
        "'Agree' is a verb (never 'I am agree'), 'discussed' does not take 'about', and 'myself' cannot replace 'me'.",
    },
    {
      id: 'q2',
      question: "What is the accurate accounting term for 'Hisab barabar karna'?",
      scenario: 'Aligning the general ledger with supplier statements',
      options: ['Financial Settlement', 'Reconciliation', 'Voucher Balance', 'Double Counter'],
      correctIndex: 1,
      explanation:
        "'Reconciliation' is the standard international accounting term for verifying that two sets of records agree.",
    },
    {
      id: 'q3',
      question: 'Select the sentence with the correct past tense auxiliary structure:',
      scenario: 'Communicating with a client regarding pending invoices',
      options: [
        'The client did not sent the payment confirmation.',
        'The client did not send the payment confirmation.',
        'The client does not sent the payment confirmation yesterday.',
        'The client had not send the payment confirmation.',
      ],
      correctIndex: 1,
      explanation: "After 'did not', the main verb must remain in base form (V1: 'send', not 'sent').",
    },
    {
      id: 'q4',
      question: 'Which phrasing avoids redundancy in formal correspondence?',
      scenario: 'Replying to an official regulatory notice',
      options: [
        'We will revert back to your notice by Friday.',
        'We will reply to your notice by Friday.',
        'We will reply you back on Friday.',
        'We will revert back again on Friday.',
      ],
      correctIndex: 1,
      explanation: "'Reply to' is direct, concise, and avoids redundant words such as 'revert back'.",
    },
  ],
};

export default function Page() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const savedSettingsRaw = React.useSyncExternalStore(
    subscribeSettings,
    getSettingsSnapshot,
    () => JSON.stringify({ name: '', gender: 'male', key: '' })
  );
  const parsedSettings = JSON.parse(savedSettingsRaw);

  const [practiceTab, setPracticeTab] = useState<'urdu' | 'grammar' | 'vocab' | 'quiz'>('urdu');
  const [practiceIndex, setPracticeIndex] = useState(0);
  const [isAnswerRevealed, setIsAnswerRevealed] = useState(true);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState(false);
  const [bookmarkNotice, setBookmarkNotice] = useState(false);

  const [quizSelectedOption, setQuizSelectedOption] = useState<number | null>(null);
  const [quizAnswered, setQuizAnswered] = useState(false);
  const [quizScore, setQuizScore] = useState({ correct: 0, total: 0 });

  const [studentName, setStudentName] = useState(parsedSettings.name);
  const [voiceGender, setVoiceGender] = useState<'male' | 'female'>(parsedSettings.gender as 'male' | 'female');
  const [geminiKey, setGeminiKey] = useState(parsedSettings.key);
  const [showKey, setShowKey] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');

  const openSettings = () => {
    setStudentName(parsedSettings.name);
    setVoiceGender(parsedSettings.gender);
    setGeminiKey(parsedSettings.key);
    setSettingsOpen(true);
  };

  useEffect(() => {
    // Ensure light academic theme consistency and migrate legacy storage
    if (typeof document !== 'undefined') {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('engi_theme', 'light');
    }
    migrateNextStorageIfNeeded();
    window.dispatchEvent(new Event('engi_settings_change'));

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/service-worker.js').catch(() => {});
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxOpen(false);
        setSettingsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleShuffle = () => {
    const items = practiceItems[practiceTab];
    const newIdx = Math.floor(Math.random() * items.length);
    setPracticeIndex(newIdx === practiceIndex ? (newIdx + 1) % items.length : newIdx);
    setQuizSelectedOption(null);
    setQuizAnswered(false);
    setIsAnswerRevealed(practiceTab !== 'quiz');
  };

  const handleNext = () => {
    const items = practiceItems[practiceTab];
    setPracticeIndex((prev) => (prev + 1) % items.length);
    setQuizSelectedOption(null);
    setQuizAnswered(false);
    setIsAnswerRevealed(practiceTab !== 'quiz');
  };

  const handlePrev = () => {
    const items = practiceItems[practiceTab];
    setPracticeIndex((prev) => (prev - 1 + items.length) % items.length);
    setQuizSelectedOption(null);
    setQuizAnswered(false);
    setIsAnswerRevealed(practiceTab !== 'quiz');
  };

  const handleTabChange = (tab: 'urdu' | 'grammar' | 'vocab' | 'quiz') => {
    setPracticeTab(tab);
    setPracticeIndex(0);
    setQuizSelectedOption(null);
    setQuizAnswered(false);
    setIsAnswerRevealed(tab !== 'quiz');
  };

  const playTTS = (text: string) => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.92;
      utterance.pitch = 1.0;
      utterance.lang = 'en-GB';
      utterance.onstart = () => setIsPlayingAudio(true);
      utterance.onend = () => setIsPlayingAudio(false);
      utterance.onerror = () => setIsPlayingAudio(false);
      window.speechSynthesis.speak(utterance);
    }
  };

  const copyContent = (text: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedNotice(true);
      setTimeout(() => setCopiedNotice(false), 2000);
    }
  };

  const saveToDashboard = (title: string, note: string, extraData?: Record<string, unknown>) => {
    if (typeof window === 'undefined') return;
    const itemType =
      practiceTab === 'urdu' ? 'phrase' : practiceTab === 'grammar' ? 'error' : 'vocab';
    saveHomepageItemToUnifiedBank({
      type: itemType,
      title,
      subtitle: note,
      category:
        practiceTab === 'urdu'
          ? 'Roman Urdu Bridge'
          : practiceTab === 'grammar'
            ? 'Grammar Error'
            : 'CA Vocabulary',
      data: extraData || { word: title, note },
    });
    setBookmarkNotice(true);
    setTimeout(() => setBookmarkNotice(false), 2500);
  };

  const handleQuizOptionClick = (optionIdx: number, correctIdx: number) => {
    if (quizAnswered) return;
    setQuizSelectedOption(optionIdx);
    setQuizAnswered(true);
    setIsAnswerRevealed(true);
    setQuizScore((prev) => ({
      correct: optionIdx === correctIdx ? prev.correct + 1 : prev.correct,
      total: prev.total + 1,
    }));
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    if (typeof window !== 'undefined') {
      localStorage.setItem('engi_user_name', studentName.trim());
      localStorage.setItem('engi_user_gender', voiceGender);
      syncGeminiApiKeyStorage(geminiKey);
      window.dispatchEvent(new Event('engi_settings_change'));
      setSaveMessage('Settings saved successfully!');
      setTimeout(() => {
        setSaveMessage('');
        setSettingsOpen(false);
      }, 1000);
    }
  };

  const currentUrdu = practiceItems.urdu[practiceIndex % practiceItems.urdu.length];
  const currentGrammar = practiceItems.grammar[practiceIndex % practiceItems.grammar.length];
  const currentVocab = practiceItems.vocab[practiceIndex % practiceItems.vocab.length];
  const currentQuiz = practiceItems.quiz[practiceIndex % practiceItems.quiz.length];

  return (
    <div className="min-h-screen bg-[#F5F6F2] text-[#172B3A] font-sans selection:bg-[#167A68] selection:text-white flex flex-col antialiased overflow-x-hidden">
      {/* SINGLE-ROW ACADEMIC STICKY NAVBAR */}
      <nav className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-[#DDE4DF] shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center gap-3">
            {/* Brand Logo */}
            <Link href="/" className="flex-shrink-0 flex items-center gap-2.5 group">
              <Image
                src="/favicon.svg"
                alt="Engi Logo"
                width={36}
                height={36}
                priority
                referrerPolicy="no-referrer"
                className="w-9 h-9"
              />
              <div className="flex flex-col">
                <span className="font-display-serif font-black text-xl tracking-tight text-[#172B3A] leading-none">
                  Engi
                </span>
                <span className="text-[10px] font-bold text-[#167A68] uppercase tracking-widest mt-0.5">
                  ICAP ECS Prep
                </span>
              </div>
            </Link>

            {/* Desktop Single-Row Navigation */}
            <div className="hidden lg:flex items-center gap-1 bg-[#EDF1EE] p-1 rounded-xl border border-[#DDE4DF]">
              <Link
                href="/"
                className="px-3 py-1.5 text-xs font-bold text-white bg-[#167A68] rounded-lg whitespace-nowrap"
              >
                Home
              </Link>
              <a
                href="/zero-foundation.html"
                className="px-3 py-1.5 text-xs font-semibold text-[#172B3A] hover:text-[#167A68] hover:bg-white rounded-lg transition-colors whitespace-nowrap"
              >
                Zero Foundation
              </a>
              <a
                href="/practice-centre.html"
                className="px-3 py-1.5 text-xs font-semibold text-[#172B3A] hover:text-[#167A68] hover:bg-white rounded-lg transition-colors whitespace-nowrap"
              >
                ECS Practice Centre
              </a>
              <a
                href="/exam.html"
                className="px-3 py-1.5 text-xs font-semibold text-[#172B3A] hover:text-[#167A68] hover:bg-white rounded-lg transition-colors whitespace-nowrap"
              >
                Exam Engine
              </a>
              <a
                href="/writing-lab.html"
                className="px-3 py-1.5 text-xs font-semibold text-[#172B3A] hover:text-[#167A68] hover:bg-white rounded-lg transition-colors whitespace-nowrap"
              >
                Writing Lab
              </a>
              <a
                href="/free-resources.html"
                className="px-3 py-1.5 text-xs font-semibold text-[#8E692A] hover:bg-[#F5EFE2] rounded-lg transition-colors whitespace-nowrap"
              >
                Free Resources
              </a>
              <a
                href="/dashboard.html"
                className="px-3 py-1.5 text-xs font-semibold text-[#172B3A] hover:text-[#167A68] hover:bg-white rounded-lg transition-colors whitespace-nowrap"
              >
                Student Dashboard
              </a>
              <button
                type="button"
                onClick={openSettings}
                aria-label="Open Settings Modal"
                className="px-3 py-1.5 text-xs font-semibold text-[#172B3A] hover:text-[#167A68] hover:bg-white rounded-lg transition-colors flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Settings className="w-3.5 h-3.5" />
                <span>Settings</span>
              </button>
            </div>

            {/* Mobile Controls */}
            <div className="lg:hidden flex items-center gap-2">
              <button
                type="button"
                onClick={openSettings}
                aria-label="Settings"
                className="p-2 rounded-xl bg-[#EDF1EE] border border-[#DDE4DF] text-[#172B3A] cursor-pointer"
              >
                <Settings className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                aria-label="Toggle Navigation Menu"
                aria-expanded={mobileMenuOpen}
                className="p-2 rounded-xl bg-[#EDF1EE] border border-[#DDE4DF] text-[#172B3A] hover:text-[#167A68] focus:outline-none cursor-pointer"
              >
                {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-white border-b border-[#DDE4DF] px-4 pt-3 pb-5 space-y-1.5">
            <Link
              href="/"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-4 py-2.5 rounded-xl font-bold bg-[#167A68] text-white text-sm"
            >
              Home
            </Link>
            <a
              href="/zero-foundation.html"
              className="block px-4 py-2.5 rounded-xl font-semibold text-[#172B3A] hover:bg-[#EDF1EE] text-sm"
            >
              Zero Foundation
            </a>
            <a
              href="/practice-centre.html"
              className="block px-4 py-2.5 rounded-xl font-semibold text-[#172B3A] hover:bg-[#EDF1EE] text-sm"
            >
              ECS Practice Centre
            </a>
            <a
              href="/exam.html"
              className="block px-4 py-2.5 rounded-xl font-semibold text-[#172B3A] hover:bg-[#EDF1EE] text-sm"
            >
              Exam Engine (110 Min)
            </a>
            <a
              href="/writing-lab.html"
              className="block px-4 py-2.5 rounded-xl font-semibold text-[#172B3A] hover:bg-[#EDF1EE] text-sm"
            >
              Writing Lab
            </a>
            <a
              href="/free-resources.html"
              className="block px-4 py-2.5 rounded-xl font-semibold text-[#8E692A] bg-[#F5EFE2] border border-[#E3D1AE] text-sm"
            >
              Free Resources &amp; Guides
            </a>
            <a
              href="/dashboard.html"
              className="block px-4 py-2.5 rounded-xl font-semibold text-[#172B3A] hover:bg-[#EDF1EE] text-sm"
            >
              Student Dashboard
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                openSettings();
              }}
              className="w-full text-left px-4 py-2.5 rounded-xl font-semibold text-[#167A68] bg-[#E8F3F0] border border-[#BFDAD2] text-sm flex items-center gap-2 cursor-pointer"
            >
              <Settings className="w-4 h-4" />
              <span>Account &amp; API Key Settings</span>
            </button>
          </div>
        )}
      </nav>

      {/* MAIN CONTAINER */}
      <main className="flex-grow max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10 space-y-16">
        {/* 1. ACADEMIC HERO SECTION */}
        <section className="bg-white border border-[#DDE4DF] rounded-3xl p-7 sm:p-10 lg:p-12 shadow-xs">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Left: Editorial Copy & Action Controls */}
            <div className="lg:col-span-7 space-y-6 text-left">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#E8F3F0] border border-[#BFDAD2] text-[#105B50] text-xs font-bold">
                <Award className="w-4 h-4 text-[#167A68]" />
                <span>
                  {parsedSettings.name ? `Assalam-o-Alaikum, ${parsedSettings.name} • ` : ''}
                  ICAP English Communication Skills (ECS)
                </span>
              </div>

              <h1 className="font-display-serif text-3xl sm:text-5xl font-black tracking-tight text-[#172B3A] leading-[1.12]">
                Structured Preparation for ICAP CA English Communication Skills
              </h1>

              <p className="text-base sm:text-lg text-[#64727D] leading-relaxed max-w-2xl">
                Built for Pakistani Chartered Accountancy students: progress from{' '}
                <strong className="text-[#172B3A] font-semibold">Zero-Foundation Roman Urdu bridges</strong> to targeted{' '}
                <strong className="text-[#172B3A] font-semibold">ECS topic drills</strong>, formal{' '}
                <strong className="text-[#172B3A] font-semibold">business writing feedback</strong>, and a{' '}
                <strong className="text-[#172B3A] font-semibold">110-minute timed mock exam</strong>.
              </p>

              {/* Hero CTAs */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href="/exam.html"
                  className="bg-[#167A68] hover:bg-[#105B50] text-white font-bold text-sm sm:text-base px-6 py-3.5 rounded-xl shadow-xs transition-colors flex items-center gap-2"
                >
                  <Zap className="w-4 h-4" />
                  <span>Launch 110-Min Mock Exam</span>
                  <ArrowRight className="w-4 h-4" />
                </a>

                <a
                  href="/practice-centre.html"
                  className="bg-[#EDF1EE] hover:bg-[#DDE4DF] text-[#172B3A] font-bold text-sm sm:text-base px-6 py-3.5 rounded-xl border border-[#DDE4DF] transition-colors flex items-center gap-2"
                >
                  <Layers className="w-4 h-4 text-[#167A68]" />
                  <span>Open ECS Practice Centre</span>
                </a>

                <a
                  href="/zero-foundation.html"
                  className="bg-[#F5EFE2] hover:bg-[#EBE1CC] text-[#8E692A] font-bold text-sm px-5 py-3.5 rounded-xl border border-[#E3D1AE] transition-colors flex items-center gap-2"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Zero Foundation</span>
                </a>
              </div>

              {/* Compact Syllabus Guarantees */}
              <div className="pt-2 flex flex-wrap items-center gap-4 text-xs font-semibold text-[#64727D]">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#167A68]" />
                  Free &amp; Local-First Storage
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Languages className="w-4 h-4 text-[#167A68]" />
                  Roman Urdu Grammar Support
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Volume2 className="w-4 h-4 text-[#167A68]" />
                  UK Speech Pronunciation
                </span>
              </div>
            </div>

            {/* Right: Official 110-Min Exam Blueprint + Showcase Graphic */}
            <div className="lg:col-span-5 space-y-4">
              <div className="bg-[#F5F6F2] border border-[#DDE4DF] rounded-2xl p-5 space-y-3.5">
                <div className="flex items-center justify-between border-b border-[#DDE4DF] pb-3">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#167A68]">
                    Official 110-Minute Assessment Structure
                  </span>
                  <span className="text-xs font-bold text-[#172B3A] bg-white px-2.5 py-1 rounded-lg border border-[#DDE4DF] tabular-nums">
                    3 Components
                  </span>
                </div>

                <div className="space-y-2.5 text-xs">
                  <div className="bg-white border border-[#DDE4DF] rounded-xl p-3 flex items-center justify-between gap-3">
                    <div>
                      <div className="font-bold text-[#172B3A]">A. Core (Grammar &amp; Vocabulary)</div>
                      <div className="text-[#64727D] mt-0.5">25 grammar 3-option MCQs + 25 vocabulary tasks</div>
                    </div>
                    <span className="font-bold text-[#167A68] bg-[#E8F3F0] px-2.5 py-1 rounded-lg shrink-0 tabular-nums">
                      25 min
                    </span>
                  </div>

                  <div className="bg-white border border-[#DDE4DF] rounded-xl p-3 flex items-center justify-between gap-3">
                    <div>
                      <div className="font-bold text-[#172B3A]">B. Reading (Parts 1–4)</div>
                      <div className="text-[#64727D] mt-0.5">Comprehension, two 6-sentence orders, opinions, headings</div>
                    </div>
                    <span className="font-bold text-[#167A68] bg-[#E8F3F0] px-2.5 py-1 rounded-lg shrink-0 tabular-nums">
                      35 min
                    </span>
                  </div>

                  <div className="bg-white border border-[#DDE4DF] rounded-xl p-3 flex items-center justify-between gap-3">
                    <div>
                      <div className="font-bold text-[#172B3A]">C. Writing (Parts 1–4)</div>
                      <div className="text-[#64727D] mt-0.5">Short replies, forum responses, informal &amp; formal emails</div>
                    </div>
                    <span className="font-bold text-[#8E692A] bg-[#F5EFE2] px-2.5 py-1 rounded-lg shrink-0 tabular-nums">
                      50 min
                    </span>
                  </div>
                </div>
              </div>

              <div
                onClick={() => setLightboxOpen(true)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') setLightboxOpen(true);
                }}
                className="relative rounded-2xl overflow-hidden border border-[#DDE4DF] bg-white cursor-pointer group"
              >
                <Image
                  src="/banner-image.png"
                  alt="Engi ICAP ECS Learning Workspace Overview"
                  width={1200}
                  height={630}
                  priority
                  referrerPolicy="no-referrer"
                  className="w-full h-40 object-cover group-hover:scale-[1.02] transition-transform duration-300"
                />
                <div className="px-4 py-2.5 bg-white border-t border-[#DDE4DF] flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#172B3A]">Engi Platform Overview</span>
                  <span className="font-bold text-[#167A68] inline-flex items-center gap-1">
                    <Eye className="w-3.5 h-3.5" /> Expand Graphic
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. LIVE INTERACTIVE MINI-PRACTICE PREVIEW */}
        <section id="mini-practice" className="scroll-mt-24">
          <div className="bg-white rounded-3xl p-6 sm:p-8 md:p-10 border border-[#DDE4DF] shadow-xs relative">
            {/* Notification Toasts */}
            {copiedNotice && (
              <div className="fixed bottom-6 right-6 z-50 bg-[#172B3A] text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2">
                <Check className="w-4 h-4 text-[#DCFCE7]" />
                <span>Copied expression to clipboard!</span>
              </div>
            )}

            {bookmarkNotice && (
              <div className="fixed bottom-6 right-6 z-50 bg-[#167A68] text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2">
                <BookmarkCheck className="w-4 h-4 text-[#FEF3C7]" />
                <span>Saved card to your Student Dashboard!</span>
              </div>
            )}

            {/* Header with Title and Mode Switcher */}
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-5 mb-7 border-b border-[#DDE4DF] pb-6">
              <div className="space-y-1.5 max-w-xl">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#E8F3F0] text-[#105B50] text-xs font-bold uppercase tracking-wider border border-[#BFDAD2]">
                  Interactive Skill Preview
                </span>
                <h2 className="font-display-serif text-2xl sm:text-3xl font-black text-[#172B3A] tracking-tight">
                  Instant On-Page English Trainer
                </h2>
                <p className="text-[#64727D] text-xs sm:text-sm leading-relaxed">
                  Practice Roman Urdu mental conversions, fix common local grammar slips, review CA terms, or try a quick diagnostic question.
                </p>
              </div>

              {/* 4-Tab Category Switcher */}
              <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5 p-1.5 bg-[#EDF1EE] rounded-2xl border border-[#DDE4DF] w-full lg:w-auto">
                <button
                  type="button"
                  onClick={() => handleTabChange('urdu')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                    practiceTab === 'urdu'
                      ? 'bg-[#167A68] text-white shadow-2xs'
                      : 'text-[#64727D] hover:text-[#172B3A] hover:bg-white'
                  }`}
                >
                  <span>Urdu → English</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleTabChange('grammar')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                    practiceTab === 'grammar'
                      ? 'bg-[#B91C1C] text-white shadow-2xs'
                      : 'text-[#64727D] hover:text-[#172B3A] hover:bg-white'
                  }`}
                >
                  <span>Error Buster</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleTabChange('vocab')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                    practiceTab === 'vocab'
                      ? 'bg-[#B58A43] text-white shadow-2xs'
                      : 'text-[#64727D] hover:text-[#172B3A] hover:bg-white'
                  }`}
                >
                  <span>CA Vocab</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleTabChange('quiz')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                    practiceTab === 'quiz'
                      ? 'bg-[#172B3A] text-white shadow-2xs'
                      : 'text-[#64727D] hover:text-[#172B3A] hover:bg-white'
                  }`}
                >
                  <Target className="w-3.5 h-3.5" />
                  <span>Rapid Quiz</span>
                  {quizScore.total > 0 && (
                    <span className="text-[10px] bg-white/20 px-1.5 py-0.5 rounded-md tabular-nums">
                      {quizScore.correct}/{quizScore.total}
                    </span>
                  )}
                </button>
              </div>
            </div>

            {/* Interactive Control Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5 bg-[#F5F6F2] p-3 rounded-2xl border border-[#DDE4DF]">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[#64727D] bg-white px-3 py-1 rounded-xl border border-[#DDE4DF] tabular-nums">
                  Item {(practiceIndex % practiceItems[practiceTab].length) + 1} of{' '}
                  {practiceItems[practiceTab].length}
                </span>

                {practiceTab !== 'quiz' && (
                  <button
                    type="button"
                    onClick={() => setIsAnswerRevealed(!isAnswerRevealed)}
                    className="flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-xl bg-white text-[#172B3A] border border-[#DDE4DF] hover:bg-[#EDF1EE] transition-colors cursor-pointer"
                  >
                    {isAnswerRevealed ? (
                      <EyeOff className="w-3.5 h-3.5 text-[#167A68]" />
                    ) : (
                      <Eye className="w-3.5 h-3.5 text-[#167A68]" />
                    )}
                    <span>{isAnswerRevealed ? 'Hide Answer (Test Mode)' : 'Reveal Solution'}</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label="Previous Challenge"
                  className="p-1.5 rounded-xl bg-white text-[#172B3A] border border-[#DDE4DF] hover:bg-[#EDF1EE] transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={handleShuffle}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white text-xs font-bold text-[#167A68] border border-[#DDE4DF] hover:bg-[#E8F3F0] transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Shuffle</span>
                </button>

                <button
                  type="button"
                  onClick={handleNext}
                  aria-label="Next Challenge"
                  className="p-1.5 rounded-xl bg-white text-[#172B3A] border border-[#DDE4DF] hover:bg-[#EDF1EE] transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* MAIN INTERACTIVE CARD */}
            <div className="bg-[#F5F6F2] border border-[#DDE4DF] rounded-2xl p-5 sm:p-7 space-y-5">
              {/* TAB 1: URDU THOUGHT TO ENGLISH */}
              {practiceTab === 'urdu' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap justify-between items-center gap-2 border-b border-[#DDE4DF] pb-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#105B50] bg-[#E8F3F0] px-2.5 py-1 rounded-lg border border-[#BFDAD2]">
                        Mental Conversion • {currentUrdu.difficulty}
                      </span>
                      <span className="text-xs text-[#64727D] font-medium">
                        Context: <strong className="text-[#172B3A]">{currentUrdu.context}</strong>
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        saveToDashboard(currentUrdu.english, currentUrdu.thought, {
                          thought: currentUrdu.thought,
                          english: currentUrdu.english,
                          formal: currentUrdu.formal,
                          tip: currentUrdu.examinerTip,
                        })
                      }
                      className="text-xs font-semibold text-[#172B3A] hover:text-[#167A68] flex items-center gap-1 cursor-pointer bg-white px-2.5 py-1 rounded-lg border border-[#DDE4DF]"
                    >
                      <Bookmark className="w-3.5 h-3.5 text-[#B58A43]" />
                      <span>Bookmark</span>
                    </button>
                  </div>

                  <div className="bg-white p-4 rounded-xl border border-[#DDE4DF]">
                    <p className="text-[11px] font-bold text-[#64727D] uppercase tracking-wider">
                      Casual Urdu Mental Thought:
                    </p>
                    <p className="text-lg sm:text-xl font-bold text-[#172B3A] mt-1">
                      &ldquo;{currentUrdu.thought}&rdquo;
                    </p>
                  </div>

                  {isAnswerRevealed ? (
                    <div className="space-y-3">
                      <div className="p-4 bg-[#E8F3F0] rounded-xl border border-[#BFDAD2] space-y-2">
                        <div className="flex justify-between items-center gap-2">
                          <span className="text-xs font-bold text-[#105B50] uppercase tracking-wider">
                            Spoken Dialogue (Meetings / Audit Walkthrough):
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => playTTS(currentUrdu.english)}
                              className={`p-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1 ${
                                isPlayingAudio
                                  ? 'bg-[#167A68] text-white'
                                  : 'bg-white text-[#167A68] border border-[#BFDAD2] hover:bg-[#167A68] hover:text-white'
                              }`}
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                              <span>Listen</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => copyContent(currentUrdu.english)}
                              className="p-1.5 rounded-lg bg-white text-[#167A68] border border-[#BFDAD2] hover:bg-[#EDF1EE] text-xs font-bold cursor-pointer"
                              title="Copy phrase"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <p className="text-base sm:text-lg font-extrabold text-[#172B3A]">
                          &ldquo;{currentUrdu.english}&rdquo;
                        </p>
                      </div>

                      <div className="p-3.5 bg-white rounded-xl border border-[#DDE4DF] flex flex-col sm:flex-row justify-between sm:items-center gap-2">
                        <div>
                          <span className="text-[11px] font-bold text-[#64727D] uppercase tracking-wider">
                            Formal Written Memo / Working Paper Version:
                          </span>
                          <p className="text-sm font-semibold text-[#172B3A] mt-0.5">
                            &ldquo;{currentUrdu.formal}&rdquo;
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => playTTS(currentUrdu.formal)}
                          className="self-start sm:self-auto text-xs font-bold text-[#172B3A] hover:text-[#167A68] flex items-center gap-1 bg-[#EDF1EE] px-2.5 py-1 rounded-lg border border-[#DDE4DF] cursor-pointer"
                        >
                          <Volume2 className="w-3 h-3" />
                          <span>TTS</span>
                        </button>
                      </div>

                      <div className="p-3 bg-[#F5EFE2] rounded-xl border border-[#E3D1AE] flex items-start gap-2.5">
                        <Lightbulb className="w-4 h-4 text-[#8E692A] flex-shrink-0 mt-0.5" />
                        <p className="text-xs text-[#172B3A] leading-relaxed font-medium">
                          <strong>ICAP Examiner Tip:</strong> {currentUrdu.examinerTip}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="p-8 text-center bg-white rounded-xl border border-dashed border-[#DDE4DF] space-y-3">
                      <p className="text-sm text-[#64727D] font-medium">
                        How would you formulate this thought into professional English?
                      </p>
                      <button
                        type="button"
                        onClick={() => setIsAnswerRevealed(true)}
                        className="px-5 py-2.5 rounded-xl bg-[#167A68] hover:bg-[#105B50] text-white font-bold text-xs shadow-2xs transition-colors cursor-pointer inline-flex items-center gap-2"
                      >
                        <Eye className="w-4 h-4" />
                        <span>Reveal English Solution &amp; Audio</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: GRAMMAR ERROR FIX */}
              {practiceTab === 'grammar' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap justify-between items-center gap-2 border-b border-[#DDE4DF] pb-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#B91C1C] bg-[#FEE2E2] px-2.5 py-1 rounded-lg border border-[#FECACA]">
                      Pakistani Grammar Error Fix • {currentGrammar.difficulty}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        saveToDashboard(currentGrammar.correct, currentGrammar.rule, {
                          incorrect: currentGrammar.incorrect,
                          correct: currentGrammar.correct,
                          rule: currentGrammar.rule,
                        })
                      }
                      className="text-xs font-semibold text-[#172B3A] hover:text-[#167A68] flex items-center gap-1 cursor-pointer bg-white px-2.5 py-1 rounded-lg border border-[#DDE4DF]"
                    >
                      <Bookmark className="w-3.5 h-3.5 text-[#B58A43]" />
                      <span>Bookmark Rule</span>
                    </button>
                  </div>

                  <div className="p-4 bg-[#FEE2E2] rounded-xl border border-[#FECACA] space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#B91C1C] uppercase tracking-wider">
                      <XCircle className="w-4 h-4" />
                      <span>Common Incorrect Usage (Avoid):</span>
                    </div>
                    <p className="text-base sm:text-lg font-bold text-[#991B1B] line-through">
                      &ldquo;{currentGrammar.incorrect}&rdquo;
                    </p>
                  </div>

                  {isAnswerRevealed ? (
                    <div className="space-y-3">
                      <div className="p-4 bg-[#DCFCE7] rounded-xl border border-[#BBF7D0] space-y-2">
                        <div className="flex justify-between items-center gap-2">
                          <span className="text-xs font-bold text-[#15803D] uppercase tracking-wider flex items-center gap-1.5">
                            <CheckCircle className="w-4 h-4" />
                            <span>Corrected Professional Expression:</span>
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => playTTS(currentGrammar.correct)}
                              className="p-1.5 rounded-lg text-xs font-bold bg-white text-[#15803D] border border-[#BBF7D0] hover:bg-[#15803D] hover:text-white transition-colors cursor-pointer flex items-center gap-1"
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                              <span>Listen</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => copyContent(currentGrammar.correct)}
                              className="p-1.5 rounded-lg bg-white text-[#15803D] border border-[#BBF7D0] hover:bg-[#EDF1EE] text-xs font-bold cursor-pointer"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <p className="text-base sm:text-lg font-extrabold text-[#172B3A]">
                          &ldquo;{currentGrammar.correct}&rdquo;
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="p-3 bg-white rounded-xl border border-[#DDE4DF] space-y-1">
                          <span className="text-[11px] font-bold text-[#167A68] uppercase tracking-wider">
                            Grammatical Rule:
                          </span>
                          <p className="text-xs text-[#172B3A] font-medium leading-relaxed">
                            {currentGrammar.rule}
                          </p>
                        </div>

                        <div className="p-3 bg-white rounded-xl border border-[#DDE4DF] space-y-1">
                          <span className="text-[11px] font-bold text-[#B45309] uppercase tracking-wider">
                            Root Cause in Pakistan:
                          </span>
                          <p className="text-xs text-[#172B3A] font-medium leading-relaxed">
                            {currentGrammar.whyCommon}
                          </p>
                        </div>
                      </div>

                      <div className="p-3 bg-[#E8F3F0] rounded-xl border border-[#BFDAD2] flex items-start gap-2.5">
                        <Award className="w-4 h-4 text-[#167A68] flex-shrink-0 mt-0.5" />
                        <p className="text-xs text-[#172B3A] font-medium leading-relaxed">
                          <strong>ICAP ECS Impact:</strong> {currentGrammar.icapImpact}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="p-8 text-center bg-white rounded-xl border border-dashed border-[#DDE4DF] space-y-3">
                      <p className="text-sm text-[#64727D] font-medium">
                        Identify the grammar error above before checking the correction.
                      </p>
                      <button
                        type="button"
                        onClick={() => setIsAnswerRevealed(true)}
                        className="px-5 py-2.5 rounded-xl bg-[#B91C1C] hover:bg-[#991B1B] text-white font-bold text-xs shadow-2xs transition-colors cursor-pointer inline-flex items-center gap-2"
                      >
                        <Eye className="w-4 h-4" />
                        <span>Reveal Grammar Correction</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: CA VOCABULARY */}
              {practiceTab === 'vocab' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap justify-between items-center gap-2 border-b border-[#DDE4DF] pb-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#8E692A] bg-[#F5EFE2] px-2.5 py-1 rounded-lg border border-[#E3D1AE]">
                      CA Accounting Terminology • {currentVocab.difficulty}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        saveToDashboard(currentVocab.word, currentVocab.urdu, {
                          word: currentVocab.word,
                          romanUrdu: currentVocab.urdu,
                          definition: currentVocab.definition,
                          example: currentVocab.example,
                          category: 'CA Vocabulary',
                        })
                      }
                      className="text-xs font-semibold text-[#172B3A] hover:text-[#167A68] flex items-center gap-1 cursor-pointer bg-white px-2.5 py-1 rounded-lg border border-[#DDE4DF]"
                    >
                      <Bookmark className="w-3.5 h-3.5 text-[#B58A43]" />
                      <span>Bookmark Term</span>
                    </button>
                  </div>

                  <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 bg-white p-4 rounded-xl border border-[#DDE4DF]">
                    <div>
                      <h4 className="text-xl sm:text-2xl font-black text-[#172B3A] font-display-serif">
                        {currentVocab.word}
                      </h4>
                      <p className="text-xs text-[#167A68] font-bold mt-0.5">
                        Roman Urdu Meaning: {currentVocab.urdu}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => playTTS(`${currentVocab.word}. ${currentVocab.definition}`)}
                      className="self-start sm:self-auto px-3.5 py-2 rounded-xl text-xs font-bold bg-[#F5EFE2] text-[#8E692A] border border-[#E3D1AE] hover:bg-[#EBE1CC] transition-colors cursor-pointer flex items-center gap-1.5"
                    >
                      <Volume2 className="w-4 h-4" />
                      <span>Pronounce &amp; Read</span>
                    </button>
                  </div>

                  <div className="p-4 bg-white rounded-xl border border-[#DDE4DF] space-y-1.5">
                    <span className="text-[11px] font-bold text-[#64727D] uppercase tracking-wider">
                      Professional Accounting Definition:
                    </span>
                    <p className="text-sm font-medium text-[#172B3A] leading-relaxed">
                      {currentVocab.definition}
                    </p>
                  </div>

                  <div className="p-3.5 bg-[#F5EFE2] rounded-xl border border-[#E3D1AE] space-y-1">
                    <span className="text-[11px] font-bold text-[#8E692A] uppercase tracking-wider">
                      Practical Audit &amp; Working Paper Example:
                    </span>
                    <p className="text-xs sm:text-sm font-semibold text-[#172B3A] italic">
                      &ldquo;{currentVocab.example}&rdquo;
                    </p>
                  </div>

                  <div className="p-3 bg-[#E8F3F0] rounded-xl border border-[#BFDAD2] flex items-start gap-2.5">
                    <Award className="w-4 h-4 text-[#167A68] flex-shrink-0 mt-0.5" />
                    <p className="text-xs text-[#172B3A] font-medium">
                      <strong>ICAP Scope:</strong> {currentVocab.examUse}
                    </p>
                  </div>
                </div>
              )}

              {/* TAB 4: RAPID DIAGNOSTIC QUIZ */}
              {practiceTab === 'quiz' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap justify-between items-center gap-2 border-b border-[#DDE4DF] pb-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#15803D] bg-[#DCFCE7] px-2.5 py-1 rounded-lg border border-[#BBF7D0]">
                      Interactive Diagnostic Quiz
                    </span>

                    <div className="flex items-center gap-3 text-xs font-bold tabular-nums">
                      <span className="text-[#64727D]">
                        Score: <strong className="text-[#167A68] font-extrabold">{quizScore.correct}</strong> /{' '}
                        {quizScore.total}
                      </span>
                      {quizScore.total > 0 && (
                        <button
                          type="button"
                          onClick={() => setQuizScore({ correct: 0, total: 0 })}
                          className="text-[11px] text-[#64727D] hover:text-[#B91C1C] cursor-pointer underline"
                        >
                          Reset Score
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="bg-white p-4 rounded-xl border border-[#DDE4DF] space-y-1.5">
                    <span className="text-[11px] font-bold text-[#167A68] uppercase tracking-wider flex items-center gap-1">
                      <span>Scenario:</span>
                      <strong className="text-[#64727D]">{currentQuiz.scenario}</strong>
                    </span>
                    <h4 className="text-base sm:text-lg font-bold text-[#172B3A]">{currentQuiz.question}</h4>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {currentQuiz.options.map((option, idx) => {
                      const isSelected = quizSelectedOption === idx;
                      const isCorrect = idx === currentQuiz.correctIndex;

                      let btnStyle = 'bg-white border-[#DDE4DF] text-[#172B3A] hover:border-[#167A68]';

                      if (quizAnswered) {
                        if (isCorrect) {
                          btnStyle = 'bg-[#DCFCE7] border-[#15803D] text-[#172B3A] font-bold';
                        } else if (isSelected && !isCorrect) {
                          btnStyle = 'bg-[#FEE2E2] border-[#B91C1C] text-[#172B3A] font-medium';
                        } else {
                          btnStyle = 'bg-[#F5F6F2] border-[#DDE4DF] text-[#64727D] opacity-70';
                        }
                      }

                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleQuizOptionClick(idx, currentQuiz.correctIndex)}
                          disabled={quizAnswered}
                          className={`p-3.5 rounded-xl border text-left text-xs sm:text-sm transition-colors flex items-start gap-3 cursor-pointer ${btnStyle}`}
                        >
                          <span
                            className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold flex-shrink-0 mt-0.5 ${
                              quizAnswered && isCorrect
                                ? 'bg-[#15803D] text-white'
                                : quizAnswered && isSelected && !isCorrect
                                  ? 'bg-[#B91C1C] text-white'
                                  : 'bg-[#EDF1EE] text-[#172B3A]'
                            }`}
                          >
                            {String.fromCharCode(65 + idx)}
                          </span>
                          <span className="flex-1 leading-snug">{option}</span>
                        </button>
                      );
                    })}
                  </div>

                  {quizAnswered && (
                    <div className="p-4 rounded-xl border space-y-2 bg-[#E8F3F0] border-[#BFDAD2]">
                      <div className="flex justify-between items-center">
                        <span
                          className={`text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ${
                            quizSelectedOption === currentQuiz.correctIndex
                              ? 'text-[#15803D]'
                              : 'text-[#B91C1C]'
                          }`}
                        >
                          {quizSelectedOption === currentQuiz.correctIndex ? (
                            <>
                              <CheckCircle className="w-4 h-4" />
                              <span>Correct Answer</span>
                            </>
                          ) : (
                            <>
                              <XCircle className="w-4 h-4" />
                              <span>Incorrect Choice</span>
                            </>
                          )}
                        </span>

                        <button
                          type="button"
                          onClick={handleNext}
                          className="px-3 py-1 rounded-lg bg-[#167A68] hover:bg-[#105B50] text-white text-xs font-bold cursor-pointer flex items-center gap-1"
                        >
                          <span>Next Question</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <p className="text-xs text-[#172B3A] leading-relaxed font-medium">
                        <strong>Explanation:</strong> {currentQuiz.explanation}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Bottom Footer Actions */}
            <div className="flex flex-wrap items-center justify-between pt-5 gap-3 text-xs font-medium text-[#64727D] border-t border-[#DDE4DF] mt-6">
              <span>Built-in ICAP ECS scenarios with UK speech pronunciation</span>
              <div className="flex items-center gap-4">
                <a
                  href="/zero-foundation.html"
                  className="text-[#167A68] font-bold hover:underline flex items-center gap-1"
                >
                  <span>Zero Foundation Workspace</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
                <a
                  href="/exam.html"
                  className="text-[#172B3A] font-bold hover:text-[#167A68] hover:underline flex items-center gap-1"
                >
                  <span>Full Exam Engine</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* 3. ZERO FOUNDATION SPOTLIGHT BANNER */}
        <section>
          <div className="bg-white rounded-3xl p-7 md:p-10 border border-[#DDE4DF] shadow-xs">
            <div className="flex flex-col lg:flex-row items-center justify-between gap-8">
              <div className="space-y-4 max-w-2xl text-left">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#E8F3F0] text-[#105B50] text-xs font-bold uppercase tracking-wider rounded-lg border border-[#BFDAD2]">
                  <Sparkles className="w-3.5 h-3.5" />
                  Zero Foundation Bridge
                </span>
                <h2 className="font-display-serif text-2xl sm:text-3xl font-black text-[#172B3A]">
                  Starting From Scratch? Build Your Foundation Step by Step
                </h2>
                <p className="text-[#64727D] text-sm sm:text-base leading-relaxed">
                  Designed for Pakistani CA beginners: practice accounting flashcards with Roman Urdu translations, UK TTS pronunciation, office dialogues, and targeted grammar error fixes.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                  <div className="bg-[#F5F6F2] border border-[#DDE4DF] p-3 rounded-xl text-left">
                    <div className="text-[#167A68] font-bold text-sm">10 Daily Cards</div>
                    <div className="text-[#64727D] text-xs mt-0.5">CA Accounting Vocabulary</div>
                  </div>
                  <div className="bg-[#F5F6F2] border border-[#DDE4DF] p-3 rounded-xl text-left">
                    <div className="text-[#172B3A] font-bold text-sm">Office Phrases</div>
                    <div className="text-[#64727D] text-xs mt-0.5">Audit firm dialogues</div>
                  </div>
                  <div className="bg-[#F5F6F2] border border-[#DDE4DF] p-3 rounded-xl text-left">
                    <div className="text-[#8E692A] font-bold text-sm">Common Fixes</div>
                    <div className="text-[#64727D] text-xs mt-0.5">Urdu-to-English rules</div>
                  </div>
                </div>
              </div>

              <div className="flex-shrink-0 w-full lg:w-auto">
                <a
                  href="/zero-foundation.html"
                  className="w-full lg:w-auto bg-[#167A68] hover:bg-[#105B50] text-white font-bold text-sm sm:text-base px-7 py-4 rounded-xl shadow-xs flex items-center justify-center gap-2.5 transition-colors"
                >
                  <span>Open Zero Foundation Space</span>
                  <ArrowRight className="w-5 h-5" />
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* 4. FEATURE HUBS GRID (6 MODULES) */}
        <section id="hubs-section" className="space-y-8 scroll-mt-24">
          <div className="text-center space-y-2.5">
            <span className="text-xs font-bold uppercase tracking-widest text-[#105B50] bg-[#E8F3F0] px-3.5 py-1.5 rounded-lg border border-[#BFDAD2]">
              6 Dedicated Learning Workspaces
            </span>
            <h2 className="font-display-serif text-3xl sm:text-4xl font-black text-[#172B3A]">
              Explore Engi Workspaces
            </h2>
            <p className="text-[#64727D] text-sm sm:text-base max-w-2xl mx-auto">
              Focused modules aligned with the ICAP English Communication Skills curriculum.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <a
              href="/zero-foundation.html"
              className="bg-white hover:border-[#167A68] rounded-3xl p-7 flex flex-col justify-between h-full group border border-[#DDE4DF] shadow-2xs transition-colors"
            >
              <div>
                <div className="flex justify-between items-start mb-5">
                  <div className="w-12 h-12 bg-[#E8F3F0] text-[#167A68] rounded-xl flex items-center justify-center border border-[#BFDAD2]">
                    <Sparkles className="w-6 h-6" />
                  </div>
                  <span className="px-2.5 py-1 bg-[#E8F3F0] text-[#105B50] text-xs font-bold rounded-lg border border-[#BFDAD2] uppercase tracking-wider">
                    Beginner
                  </span>
                </div>

                <h3 className="font-display-serif text-xl font-bold text-[#172B3A] mb-2 group-hover:text-[#167A68] transition-colors">
                  Zero Foundation
                </h3>
                <p className="text-[#64727D] text-sm leading-relaxed mb-5">
                  Step-by-step workspace for beginners: dynamic vocabulary flashcards, spoken office phrases, Roman Urdu grammar rules, and reading stories.
                </p>
              </div>
              <div className="text-[#167A68] font-bold text-sm">Start Learning &rarr;</div>
            </a>

            <a
              href="/exam.html"
              className="bg-white hover:border-[#167A68] rounded-3xl p-7 flex flex-col justify-between h-full group border border-[#DDE4DF] shadow-2xs transition-colors"
            >
              <div>
                <div className="flex justify-between items-start mb-5">
                  <div className="w-12 h-12 bg-[#E8F3F0] text-[#167A68] rounded-xl flex items-center justify-center border border-[#BFDAD2]">
                    <GraduationCap className="w-6 h-6" />
                  </div>
                  <span className="px-2.5 py-1 bg-[#F5EFE2] text-[#8E692A] text-xs font-bold rounded-lg border border-[#E3D1AE] uppercase tracking-wider">
                    110-Min ECS
                  </span>
                </div>

                <h3 className="font-display-serif text-xl font-bold text-[#172B3A] mb-2 group-hover:text-[#167A68] transition-colors">
                  Exam Engine
                </h3>
                <p className="text-[#64727D] text-sm leading-relaxed mb-5">
                  Full 110-minute timed ICAP ECS simulator: Core (25m Grammar &amp; Vocabulary), Reading Parts 1–4 (35m), and Writing Parts 1–4 (50m).
                </p>
              </div>
              <div className="text-[#167A68] font-bold text-sm">Launch Simulator &rarr;</div>
            </a>

            <a
              href="/writing-lab.html"
              className="bg-white hover:border-[#167A68] rounded-3xl p-7 flex flex-col justify-between h-full group border border-[#DDE4DF] shadow-2xs transition-colors"
            >
              <div>
                <div className="flex justify-between items-start mb-5">
                  <div className="w-12 h-12 bg-[#EDF1EE] text-[#172B3A] rounded-xl flex items-center justify-center border border-[#DDE4DF]">
                    <PenTool className="w-6 h-6" />
                  </div>
                  <span className="px-2.5 py-1 bg-[#EDF1EE] text-[#172B3A] text-xs font-bold rounded-lg border border-[#DDE4DF] uppercase tracking-wider">
                    Diagnostic
                  </span>
                </div>

                <h3 className="font-display-serif text-xl font-bold text-[#172B3A] mb-2 group-hover:text-[#167A68] transition-colors">
                  Writing Lab
                </h3>
                <p className="text-[#64727D] text-sm leading-relaxed mb-5">
                  Draft business emails, audit memos, formal applications, and management letters with ICAP rubric checklists and optional AI grading.
                </p>
              </div>
              <div className="text-[#167A68] font-bold text-sm">Open Writing Lab &rarr;</div>
            </a>

            <a
              href="/practice-centre.html"
              className="bg-white hover:border-[#167A68] rounded-3xl p-7 flex flex-col justify-between h-full group border border-[#DDE4DF] shadow-2xs transition-colors"
            >
              <div>
                <div className="flex justify-between items-start mb-5">
                  <div className="w-12 h-12 bg-[#E8F3F0] text-[#167A68] rounded-xl flex items-center justify-center border border-[#BFDAD2]">
                    <Layers className="w-6 h-6" />
                  </div>
                  <span className="px-2.5 py-1 bg-[#E8F3F0] text-[#105B50] text-xs font-bold rounded-lg border border-[#BFDAD2] uppercase tracking-wider">
                    7 Workspaces
                  </span>
                </div>

                <h3 className="font-display-serif text-xl font-bold text-[#172B3A] mb-2 group-hover:text-[#167A68] transition-colors">
                  ECS Practice Centre
                </h3>
                <p className="text-[#64727D] text-sm leading-relaxed mb-5">
                  Drill 13 grammar topics, 4 vocabulary formats, Reading Parts 1–4, Writing Parts 1–4, Mistake Notebook, Spaced Revision, and Quick Drills.
                </p>
              </div>
              <div className="text-[#167A68] font-bold text-sm">Open Practice Centre &rarr;</div>
            </a>

            <a
              href="/free-resources.html"
              className="bg-white hover:border-[#167A68] rounded-3xl p-7 flex flex-col justify-between h-full group border border-[#DDE4DF] shadow-2xs transition-colors"
            >
              <div>
                <div className="flex justify-between items-start mb-5">
                  <div className="w-12 h-12 bg-[#F5EFE2] text-[#8E692A] rounded-xl flex items-center justify-center border border-[#E3D1AE]">
                    <Download className="w-6 h-6" />
                  </div>
                  <span className="px-2.5 py-1 bg-[#F5EFE2] text-[#8E692A] text-xs font-bold rounded-lg border border-[#E3D1AE] uppercase tracking-wider">
                    Curated Media
                  </span>
                </div>

                <h3 className="font-display-serif text-xl font-bold text-[#172B3A] mb-2 group-hover:text-[#167A68] transition-colors">
                  Free Resources
                </h3>
                <p className="text-[#64727D] text-sm leading-relaxed mb-5">
                  Curated video lessons, BBC masterclasses, and British Council workplace listening portals selected for CA communication clarity.
                </p>
              </div>
              <div className="text-[#167A68] font-bold text-sm">View Resources &rarr;</div>
            </a>

            <a
              href="/dashboard.html"
              className="bg-white hover:border-[#167A68] rounded-3xl p-7 flex flex-col justify-between h-full group border border-[#DDE4DF] shadow-2xs transition-colors"
            >
              <div>
                <div className="flex justify-between items-start mb-5">
                  <div className="w-12 h-12 bg-[#EDF1EE] text-[#172B3A] rounded-xl flex items-center justify-center border border-[#DDE4DF]">
                    <LayoutDashboard className="w-6 h-6" />
                  </div>
                  <span className="px-2.5 py-1 bg-[#EDF1EE] text-[#172B3A] text-xs font-bold rounded-lg border border-[#DDE4DF] uppercase tracking-wider">
                    Analytics
                  </span>
                </div>

                <h3 className="font-display-serif text-xl font-bold text-[#172B3A] mb-2 group-hover:text-[#167A68] transition-colors">
                  Student Dashboard
                </h3>
                <p className="text-[#64727D] text-sm leading-relaxed mb-5">
                  Review your daily study streak, topic heatmap, assessment history, saved revision bank, and JSON progress backups.
                </p>
              </div>
              <div className="text-[#167A68] font-bold text-sm">View Analytics &rarr;</div>
            </a>
          </div>
        </section>

        {/* 5. ICAP CA PREPARATION ROADMAP */}
        <section id="roadmap-section" className="scroll-mt-24">
          <div className="bg-white rounded-3xl p-8 md:p-12 border border-[#DDE4DF] shadow-xs">
            <div className="text-center space-y-2.5 mb-10">
              <span className="text-xs font-bold uppercase tracking-widest text-[#105B50] bg-[#E8F3F0] px-3.5 py-1.5 rounded-lg border border-[#BFDAD2]">
                Step-By-Step Journey
              </span>
              <h2 className="font-display-serif text-3xl sm:text-4xl font-black text-[#172B3A]">
                ICAP CA English Study Roadmap
              </h2>
              <p className="text-[#64727D] text-sm sm:text-base max-w-2xl mx-auto">
                Follow a structured progression from grammar foundations to timed mock exam simulation.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
              <div className="bg-[#F5F6F2] border border-[#DDE4DF] rounded-2xl p-5">
                <div className="w-9 h-9 rounded-xl bg-[#167A68] text-white font-black flex items-center justify-center text-sm mb-3.5">
                  1
                </div>
                <h3 className="font-bold text-[#172B3A] text-base mb-1.5">Zero Foundation</h3>
                <p className="text-[#64727D] text-xs leading-relaxed">
                  Bridge daily Roman Urdu thoughts into accurate office English and build essential accounting vocabulary.
                </p>
              </div>

              <div className="bg-[#F5F6F2] border border-[#DDE4DF] rounded-2xl p-5">
                <div className="w-9 h-9 rounded-xl bg-[#167A68] text-white font-black flex items-center justify-center text-sm mb-3.5">
                  2
                </div>
                <h3 className="font-bold text-[#172B3A] text-base mb-1.5">ECS Practice Centre</h3>
                <p className="text-[#64727D] text-xs leading-relaxed">
                  Drill 13 ICAP grammar topics, 4 vocabulary formats, Reading Parts 1–4, and review errors with SM-2 Spaced Revision.
                </p>
              </div>

              <div className="bg-[#F5F6F2] border border-[#DDE4DF] rounded-2xl p-5">
                <div className="w-9 h-9 rounded-xl bg-[#172B3A] text-white font-black flex items-center justify-center text-sm mb-3.5">
                  3
                </div>
                <h3 className="font-bold text-[#172B3A] text-base mb-1.5">Writing Lab Practice</h3>
                <p className="text-[#64727D] text-xs leading-relaxed">
                  Draft audit memos, forum answers, and formal emails while checking register, structure, and word-count targets.
                </p>
              </div>

              <div className="bg-[#F5F6F2] border border-[#DDE4DF] rounded-2xl p-5">
                <div className="w-9 h-9 rounded-xl bg-[#B58A43] text-white font-black flex items-center justify-center text-sm mb-3.5">
                  4
                </div>
                <h3 className="font-bold text-[#172B3A] text-base mb-1.5">110-Minute Mock Exam</h3>
                <p className="text-[#64727D] text-xs leading-relaxed">
                  Complete full timed exams across Core (25m), Reading (35m), and Writing (50m) with mistake-notebook review.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 6. OFFICIAL ICAP ASSESSMENT BENCHMARK */}
        <section>
          <div className="bg-white rounded-3xl p-8 md:p-12 border border-[#DDE4DF] shadow-xs">
            <div className="flex flex-col md:flex-row items-start md:items-center gap-6 mb-10 pb-8 border-b border-[#DDE4DF]">
              <div className="p-4 bg-[#E8F3F0] text-[#167A68] rounded-2xl border border-[#BFDAD2] shrink-0">
                <BookOpen className="w-10 h-10" />
              </div>
              <div className="space-y-2 text-left">
                <span className="inline-block px-3 py-1 bg-[#E8F3F0] text-[#105B50] text-xs font-bold uppercase tracking-wider rounded-lg border border-[#BFDAD2]">
                  ICAP ECS Assessment Structure
                </span>
                <h2 className="font-display-serif text-2xl sm:text-3xl font-bold text-[#172B3A]">
                  Built Around the Official Syllabus
                </h2>
                <p className="text-[#64727D] text-sm sm:text-base leading-relaxed">
                  The ICAP English Communication Skills assessment runs 110 minutes across Core Grammar &amp; Vocabulary (25m), Reading Parts 1–4 (35m), and Writing Parts 1–4 (50m). Engi tracks raw practice accuracy separately from full mock assessments so your dashboard reflects real exam readiness.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-[#F5F6F2] p-6 rounded-2xl border border-[#DDE4DF] space-y-2.5 text-left">
                <div className="w-9 h-9 bg-[#E8F3F0] text-[#167A68] border border-[#BFDAD2] rounded-xl flex items-center justify-center font-bold">
                  1
                </div>
                <h3 className="text-base font-bold text-[#172B3A]">Tailored CA Context</h3>
                <p className="text-[#64727D] text-xs sm:text-sm leading-relaxed">
                  Contextualizes grammar and collocations with accounting, audit, tax, and compliance vocabulary.
                </p>
              </div>

              <div className="bg-[#F5F6F2] p-6 rounded-2xl border border-[#DDE4DF] space-y-2.5 text-left">
                <div className="w-9 h-9 bg-[#F5EFE2] text-[#8E692A] border border-[#E3D1AE] rounded-xl flex items-center justify-center font-bold">
                  2
                </div>
                <h3 className="text-base font-bold text-[#172B3A]">Pakistani Learner Focus</h3>
                <p className="text-[#64727D] text-xs sm:text-sm leading-relaxed">
                  Targets high-frequency regional grammar traps with Roman Urdu explanations and UK audio pronunciation.
                </p>
              </div>

              <div className="bg-[#F5F6F2] p-6 rounded-2xl border border-[#DDE4DF] space-y-2.5 text-left">
                <div className="w-9 h-9 bg-[#EDF1EE] text-[#172B3A] border border-[#DDE4DF] rounded-xl flex items-center justify-center font-bold">
                  3
                </div>
                <h3 className="text-base font-bold text-[#172B3A]">Offline-Ready + Optional AI</h3>
                <p className="text-[#64727D] text-xs sm:text-sm leading-relaxed">
                  Curated question banks, spaced revision, and timed mocks work offline in your browser; add an optional Gemini key for on-demand writing grading.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 7. FREQUENTLY ASKED QUESTIONS */}
        <section id="faq-section" className="max-w-4xl mx-auto space-y-5 scroll-mt-24">
          <div className="text-center space-y-2.5">
            <span className="text-xs font-bold uppercase tracking-widest text-[#105B50] bg-[#E8F3F0] px-3.5 py-1.5 rounded-lg border border-[#BFDAD2]">
              Questions &amp; Answers
            </span>
            <h2 className="font-display-serif text-3xl sm:text-4xl font-black text-[#172B3A]">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="space-y-3">
            <details className="group bg-white border border-[#DDE4DF] rounded-2xl p-5 shadow-2xs [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex justify-between items-center font-bold text-[#172B3A] text-sm sm:text-base cursor-pointer">
                <span>What is Engi and how does it support ICAP ECS candidates?</span>
                <ChevronDown className="w-5 h-5 text-[#167A68] group-open:rotate-180 transition-transform duration-200" />
              </summary>
              <p className="text-[#64727D] text-sm mt-3 leading-relaxed">
                Engi is a dedicated preparation platform for Pakistani Chartered Accountancy students preparing for ICAP English Communication Skills (ECS), covering Core Grammar &amp; Vocabulary, Reading Parts 1–4, Writing Parts 1–4, and Zero Foundation Roman Urdu lessons.
              </p>
            </details>

            <details className="group bg-white border border-[#DDE4DF] rounded-2xl p-5 shadow-2xs [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex justify-between items-center font-bold text-[#172B3A] text-sm sm:text-base cursor-pointer">
                <span>Is Engi free? Do I need a Gemini API Key?</span>
                <ChevronDown className="w-5 h-5 text-[#167A68] group-open:rotate-180 transition-transform duration-200" />
              </summary>
              <p className="text-[#64727D] text-sm mt-3 leading-relaxed">
                Yes, Engi is free and works offline with local browser storage. Curated drills, Zero Foundation lessons, flashcards, Mistake Notebook, Spaced Revision, and 110-minute timed mocks require no API key. You can optionally enter your own Google Gemini API key in Settings to unlock AI writing feedback and extra generated sets.
              </p>
            </details>

            <details className="group bg-white border border-[#DDE4DF] rounded-2xl p-5 shadow-2xs [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex justify-between items-center font-bold text-[#172B3A] text-sm sm:text-base cursor-pointer">
                <span>How does the Zero Foundation module work?</span>
                <ChevronDown className="w-5 h-5 text-[#167A68] group-open:rotate-180 transition-transform duration-200" />
              </summary>
              <p className="text-[#64727D] text-sm mt-3 leading-relaxed">
                Zero Foundation helps beginners translate daily Roman Urdu thoughts into accurate workplace English, teaches high-frequency local error fixes, and pairs flashcards with UK speech pronunciation.
              </p>
            </details>

            <details className="group bg-white border border-[#DDE4DF] rounded-2xl p-5 shadow-2xs [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex justify-between items-center font-bold text-[#172B3A] text-sm sm:text-base cursor-pointer">
                <span>What is the structure of the ICAP ECS assessment?</span>
                <ChevronDown className="w-5 h-5 text-[#167A68] group-open:rotate-180 transition-transform duration-200" />
              </summary>
              <p className="text-[#64727D] text-sm mt-3 leading-relaxed">
                The 110-minute exam includes Core (25 minutes: 25 Grammar 3-option MCQs and 25 Vocabulary questions), Reading (35 minutes across Parts 1–4 including two 6-sentence ordering tasks, 4-speaker opinion matching, and long-passage heading matching), and Writing (50 minutes across word-level replies, short messages, forum responses, and paired informal/formal emails).
              </p>
            </details>
          </div>
        </section>
      </main>

      {/* FLOATING QUICK NAVIGATION DOCK */}
      <aside
        aria-label="Quick Navigation Dock"
        id="quickNavDock"
        className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 bg-white/95 text-[#172B3A] backdrop-blur-md border border-[#DDE4DF] shadow-lg rounded-2xl px-3 py-1.5 flex items-center gap-1 sm:gap-2 text-xs max-w-[95vw] overflow-x-auto [scrollbar-width:none]"
      >
        <span className="text-[10px] font-black uppercase tracking-widest text-[#167A68] pr-2 border-r border-[#DDE4DF] hidden sm:inline">
          Nav
        </span>
        <a
          href="#mini-practice"
          className="px-2.5 py-1.5 rounded-xl hover:bg-[#EDF1EE] font-bold text-[#172B3A] shrink-0"
        >
          Preview
        </a>
        <a
          href="#hubs-section"
          className="px-2.5 py-1.5 rounded-xl hover:bg-[#EDF1EE] font-bold text-[#167A68] shrink-0"
        >
          Workspaces
        </a>
        <a
          href="#roadmap-section"
          className="px-2.5 py-1.5 rounded-xl hover:bg-[#EDF1EE] font-bold text-[#172B3A] shrink-0"
        >
          Roadmap
        </a>
        <a
          href="#faq-section"
          className="px-2.5 py-1.5 rounded-xl hover:bg-[#EDF1EE] font-bold text-[#64727D] shrink-0"
        >
          FAQ
        </a>
        <div className="h-4 w-px bg-[#DDE4DF] shrink-0" />
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Scroll back to top"
          className="p-1.5 rounded-xl bg-[#EDF1EE] hover:bg-[#167A68] text-[#172B3A] hover:text-white transition-colors cursor-pointer shrink-0"
        >
          <ArrowUp className="w-3.5 h-3.5" />
        </button>
      </aside>

      {/* GLOBAL ACADEMIC FOOTER */}
      <footer className="bg-white border-t border-[#DDE4DF] pt-10 pb-20 sm:pb-10 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="text-[#64727D] text-sm text-center md:text-left">
            <p className="font-bold text-[#172B3A]">Developed &amp; Designed by Waleed Tanveer</p>
            <p className="mt-1 text-xs">Engi ICAP CA Learning Initiative</p>
          </div>
          <div className="flex flex-wrap justify-center gap-5 text-sm font-semibold">
            <Link href="/" className="text-[#167A68] font-bold">
              Home
            </Link>
            <a href="/zero-foundation.html" className="text-[#64727D] hover:text-[#167A68] transition-colors">
              Zero Foundation
            </a>
            <a href="/practice-centre.html" className="text-[#64727D] hover:text-[#167A68] transition-colors">
              ECS Practice Centre
            </a>
            <a href="/exam.html" className="text-[#64727D] hover:text-[#167A68] transition-colors">
              Exam Engine
            </a>
            <a href="/writing-lab.html" className="text-[#64727D] hover:text-[#167A68] transition-colors">
              Writing Lab
            </a>
            <a href="/free-resources.html" className="text-[#8E692A] hover:text-[#172B3A] transition-colors">
              Free Resources
            </a>
            <a href="/dashboard.html" className="text-[#64727D] hover:text-[#167A68] transition-colors">
              Student Dashboard
            </a>
          </div>
        </div>
      </footer>

      {/* BANNER LIGHTBOX MODAL */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-[#172B3A]/75 backdrop-blur-xs"
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="relative max-w-5xl w-full max-h-[90vh] flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="Close Lightbox"
              className="absolute -top-11 right-0 p-2 text-white bg-white/15 hover:bg-white/25 rounded-full transition-colors cursor-pointer"
            >
              <X className="w-6 h-6" />
            </button>

            <div className="rounded-3xl overflow-hidden border border-[#DDE4DF] shadow-2xl bg-white max-h-[80vh] flex items-center justify-center p-2">
              <Image
                src="/banner-image.png"
                alt="Engi High Resolution Platform Banner"
                width={1400}
                height={800}
                referrerPolicy="no-referrer"
                className="max-h-[76vh] w-auto object-contain rounded-2xl"
              />
            </div>

            <div className="mt-4 text-center">
              <p className="text-white font-bold text-sm sm:text-base">
                Engi — ICAP English Communication Skills Ecosystem
              </p>
            </div>
          </div>
        </div>
      )}

      {/* SETTINGS / API KEY MODAL */}
      {settingsOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#172B3A]/60 backdrop-blur-xs"
          onClick={() => setSettingsOpen(false)}
        >
          <div
            className="bg-white rounded-3xl border border-[#DDE4DF] shadow-2xl max-w-lg w-full p-6 sm:p-8 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-6 border-b border-[#DDE4DF] pb-4">
              <div>
                <h2 className="text-xl font-bold text-[#172B3A] flex items-center gap-2 font-display-serif">
                  <Settings className="w-5 h-5 text-[#167A68]" />
                  <span>Account &amp; System Settings</span>
                </h2>
                <p className="text-xs text-[#64727D] mt-1">
                  Manage student name, voice preference, and optional Gemini API key
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                aria-label="Close Settings"
                className="text-[#64727D] hover:text-[#172B3A] p-2 rounded-lg hover:bg-[#EDF1EE] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSettings} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#172B3A] uppercase tracking-wider mb-1">
                  Student Full Name
                </label>
                <input
                  type="text"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="e.g. Ali Ahmed"
                  className="w-full px-4 py-3 rounded-xl border border-[#DDE4DF] focus:outline-none focus:ring-2 focus:ring-[#167A68] text-sm font-medium text-[#172B3A] bg-[#F5F6F2]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#172B3A] uppercase tracking-wider mb-2">
                  Voice Reader Gender
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label
                    className={`flex items-center gap-2.5 p-3 rounded-xl border cursor-pointer font-bold text-sm transition-colors ${
                      voiceGender === 'male'
                        ? 'border-[#167A68] bg-[#E8F3F0] text-[#105B50]'
                        : 'border-[#DDE4DF] bg-[#F5F6F2] text-[#172B3A]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="reactVoiceGender"
                      value="male"
                      checked={voiceGender === 'male'}
                      onChange={() => setVoiceGender('male')}
                      className="accent-[#167A68]"
                    />
                    <span>Male Voice</span>
                  </label>
                  <label
                    className={`flex items-center gap-2.5 p-3 rounded-xl border cursor-pointer font-bold text-sm transition-colors ${
                      voiceGender === 'female'
                        ? 'border-[#167A68] bg-[#E8F3F0] text-[#105B50]'
                        : 'border-[#DDE4DF] bg-[#F5F6F2] text-[#172B3A]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="reactVoiceGender"
                      value="female"
                      checked={voiceGender === 'female'}
                      onChange={() => setVoiceGender('female')}
                      className="accent-[#167A68]"
                    />
                    <span>Female Voice</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#172B3A] uppercase tracking-wider mb-1">
                  Google Gemini API Key (Optional)
                </label>
                <div className="relative">
                  <input
                    type={showKey ? 'text' : 'password'}
                    value={geminiKey}
                    onChange={(e) => setGeminiKey(e.target.value)}
                    placeholder="AIzaSy..."
                    className="w-full px-4 py-3 pr-14 rounded-xl border border-[#DDE4DF] focus:outline-none focus:ring-2 focus:ring-[#167A68] text-sm font-mono text-[#172B3A] bg-[#F5F6F2]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey(!showKey)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64727D] hover:text-[#172B3A] text-xs font-semibold px-1 py-1 cursor-pointer"
                  >
                    {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-xs text-[#64727D] mt-2 leading-relaxed">
                  Optional. Curated modules and timed exams work offline without a key. Stored in browser localStorage and sent via Engi&apos;s{' '}
                  <code className="font-mono text-[#172B3A]">/api/gemini</code> route when requesting AI writing feedback.{' '}
                  <a
                    href="https://aistudio.google.com/app/apikey"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#167A68] hover:underline font-semibold inline-flex items-center gap-1"
                  >
                    <span>Get Gemini API Key</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </p>
              </div>

              {saveMessage && (
                <div className="p-3 rounded-xl bg-[#DCFCE7] border border-[#BBF7D0] text-[#15803D] text-xs font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  {saveMessage}
                </div>
              )}

              <div className="pt-2 flex gap-3">
                <button
                  type="submit"
                  className="flex-1 bg-[#167A68] hover:bg-[#105B50] text-white font-bold py-3 px-6 rounded-xl transition-colors shadow-xs text-sm cursor-pointer"
                >
                  Save Settings
                </button>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(false)}
                  className="px-4 py-3 bg-[#EDF1EE] text-[#172B3A] border border-[#DDE4DF] font-semibold rounded-xl text-sm hover:bg-[#DDE4DF] cursor-pointer"
                >
                  Close
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
