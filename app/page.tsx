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
  Sun,
  Moon,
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
  Flame,
  Target
} from 'lucide-react';
import {
  migrateNextStorageIfNeeded,
  saveHomepageItemToUnifiedBank,
  syncGeminiApiKeyStorage,
  getSyncedGeminiApiKey
} from '@/lib/engi-storage';

function getThemeSnapshot(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'light';
  const savedTheme = localStorage.getItem('engi_theme') as 'light' | 'dark';
  if (savedTheme === 'dark' || (!savedTheme && document.documentElement.classList.contains('dark'))) {
    return 'dark';
  }
  return 'light';
}

function subscribeTheme(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener('engi_theme_change', callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener('engi_theme_change', callback);
  };
}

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

function useMounted() {
  return React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
}

// Practice items for mini interactive simulator
const practiceItems = {
  urdu: [
    {
      id: 'u1',
      thought: "Aapka is audit report key barey mein kia khayal hai?",
      english: "What is your opinion regarding this audit report?",
      formal: "Could you kindly share your assessment of this draft audit report?",
      context: "Senior Manager Consultation",
      examinerTip: "Avoid 'What is your idea about this?'. Use 'opinion regarding' or 'assessment of' in ICAP writing.",
      difficulty: "Basic"
    },
    {
      id: 'u2',
      thought: "Main is financial statement se poori tarah muttafiq hoon.",
      english: "I agree with these financial statements.",
      formal: "I concur with the conclusions presented in the financial statements.",
      context: "Audit Team Debrief",
      examinerTip: "Never write 'I am agree'. 'Agree' is an active verb, not an adjective.",
      difficulty: "Essential"
    },
    {
      id: 'u3',
      thought: "Hum kal client meeting schedule kar lein ge.",
      english: "We will schedule the client meeting tomorrow.",
      formal: "We propose convening with the client tomorrow at your earliest convenience.",
      context: "Client Engagement",
      examinerTip: "Use 'schedule' or 'convene' instead of casual 'set kar lein ge'.",
      difficulty: "Intermediate"
    },
    {
      id: 'u4',
      thought: "Is voucher mein calculation ki ghalti nazar aa rahi hai.",
      english: "There appears to be a calculation discrepancy in this voucher.",
      formal: "An arithmetic discrepancy has been identified in voucher sequence #402.",
      context: "Audit Observation Memo",
      examinerTip: "Use 'discrepancy' or 'variance' rather than basic 'mistake' in working papers.",
      difficulty: "Advanced"
    },
    {
      id: 'u5',
      thought: "Management ne documentation dene mein der kardi.",
      english: "Management delayed providing the requested documentation.",
      formal: "There was a delay by management in submitting the supporting audit documentation.",
      context: "Audit Scope Limitation",
      examinerTip: "State facts neutrally without accusatory phrasing in ICAP working papers.",
      difficulty: "Intermediate"
    }
  ],
  grammar: [
    {
      id: 'g1',
      incorrect: "I am agree with the auditor recommendation.",
      correct: "I agree with the auditor's recommendation.",
      rule: "'Agree' is a verb, not an adjective. Never say 'I am agree'.",
      whyCommon: "Literal translation of Urdu 'Main raazi hoon' causes students to add 'am'.",
      icapImpact: "Deducts 1–2 marks under Grammatical Accuracy in Aptis & Functional English.",
      difficulty: "High Frequency Error"
    },
    {
      id: 'g2',
      incorrect: "We will revert back to you regarding the tax inquiry.",
      correct: "We will revert to you / reply to you regarding the tax inquiry.",
      rule: "'Revert' already means 'return to a state or topic'. Using 'back' is redundant.",
      whyCommon: "Common Pakistani corporate habit across email correspondence.",
      icapImpact: "Flagged by ICAP examiners for tautology / redundancy.",
      difficulty: "Corporate Habit"
    },
    {
      id: 'g3',
      incorrect: "We discussed about the reconciliation issue yesterday.",
      correct: "We discussed the reconciliation issue yesterday.",
      rule: "'Discuss' is a transitive verb that directly takes the object without 'about'.",
      whyCommon: "Confused with 'talk about'. Say 'talk about' OR 'discuss'.",
      icapImpact: "Common preposition error tested in multiple-choice grammar questions.",
      difficulty: "Aptis Module 1"
    },
    {
      id: 'g4',
      incorrect: "The balance sheet has been completed by myself.",
      correct: "I completed the balance sheet / The balance sheet was completed by me.",
      rule: "Reflexive pronouns (myself) cannot stand alone without an antecedent.",
      whyCommon: "Misguided attempt to sound overly polite in Pakistani accounting firms.",
      icapImpact: "Subject-Pronoun violation penalized in Business Writing.",
      difficulty: "Formal Memo"
    },
    {
      id: 'g5',
      incorrect: "He did not gave the bank confirmation certificate.",
      correct: "He did not give the bank confirmation certificate.",
      rule: "After auxiliary 'did / did not', always use the base form (V1) of the verb.",
      whyCommon: "Double past tense error frequent in spoken audit inquiries.",
      icapImpact: "Fundamental tense rule heavily penalized across all modules.",
      difficulty: "Grammar Core"
    }
  ],
  vocab: [
    {
      id: 'v1',
      word: "Accrual Accounting",
      urdu: "Wajib-ul-ada hisab kitab (Deni/Leni buniyaad)",
      definition: "Recording revenue and expenses when they are incurred, regardless of when cash is exchanged.",
      example: "The firm adopts accrual accounting to ensure revenue matches monthly operational expenses.",
      examUse: "Core concept in ICAP CAF-01 Financial Accounting & Reporting.",
      difficulty: "Fundamental"
    },
    {
      id: 'v2',
      word: "Material Misstatement",
      urdu: "Numaya Ghalat Bayani / Ahem ghalti",
      definition: "An untruth or omission in financial statements significant enough to alter user decision-making.",
      example: "Auditors perform risk assessment to identify assertions susceptible to material misstatement.",
      examUse: "Crucial benchmark across ICAP CAF-08 Audit & Assurance.",
      difficulty: "Core Audit"
    },
    {
      id: 'v3',
      word: "Bank Reconciliation",
      urdu: "Bank aur Cash Book ka Mautabqat / Hisab Barabar",
      definition: "The systematic comparison of company cash book balances with bank statements to resolve discrepancies.",
      example: "Monthly bank reconciliation statements prevent unrecorded charges and timing differences.",
      examUse: "Tested in both practical working papers and Aptis writing scenarios.",
      difficulty: "Standard"
    },
    {
      id: 'v4',
      word: "Going Concern Assumption",
      urdu: "Idaray ki musalsal jari rehne ki umeed",
      definition: "The fundamental accounting assumption that an entity will continue operating for the foreseeable future.",
      example: "Management must provide evidence of going concern status during financial distress.",
      examUse: "Tested heavily in ISA 570 audit scenarios.",
      difficulty: "Advanced"
    },
    {
      id: 'v5',
      word: "Depreciation vs. Amortization",
      urdu: "Tangible aur Intangible asason ki qeemat mein kami",
      definition: "Depreciation allocates the cost of tangible assets; amortization allocates the cost of intangible assets.",
      example: "Plant equipment is depreciated over 10 years, whereas patent software is amortized over 5 years.",
      examUse: "Frequent comparison required in CAF-01 conceptual questions.",
      difficulty: "Essential"
    }
  ],
  quiz: [
    {
      id: 'q1',
      question: "Which of the following sentences is grammatically correct for an audit memo?",
      scenario: "Reporting a reconciliation issue to the engagement partner",
      options: [
        "I am agree with the manager's observation.",
        "We discussed about the discrepancy during the meeting.",
        "I agree with the manager's observation regarding the discrepancy.",
        "The reconciliation report was prepared by myself."
      ],
      correctIndex: 2,
      explanation: "'Agree' is a verb (never 'I am agree'), 'discussed' does not take 'about', and 'myself' cannot replace 'me/I'. Option 3 is pristine."
    },
    {
      id: 'q2',
      question: "What is the accurate professional term for 'Hisab barabar karna'?",
      scenario: "Aligning the general ledger with supplier statements",
      options: [
        "Financial Settlement",
        "Reconciliation",
        "Voucher Balance",
        "Double Counter"
      ],
      correctIndex: 1,
      explanation: "'Reconciliation' is the standardized international accounting term for verifying that two sets of records agree."
    },
    {
      id: 'q3',
      question: "Select the sentence with the correct past tense auxiliary structure:",
      scenario: "Communicating with a client regarding pending invoices",
      options: [
        "The client did not sent the payment confirmation.",
        "The client did not send the payment confirmation.",
        "The client does not sent the payment confirmation yesterday.",
        "The client had not send the payment confirmation."
      ],
      correctIndex: 1,
      explanation: "After 'did not', the main verb must always be in base form (V1: 'send', not 'sent')."
    },
    {
      id: 'q4',
      question: "Which expression avoids redundant phrasing in corporate correspondence?",
      scenario: "Replying to an official inquiry from the Federal Board of Revenue (FBR)",
      options: [
        "We will revert back to your notice by Friday.",
        "We will revert to your notice by Friday.",
        "We will reply you back on Friday.",
        "We will revert back again on Friday."
      ],
      correctIndex: 1,
      explanation: "'Revert' already includes the meaning of returning/replying. Adding 'back' is a tautological error."
    }
  ]
};

export default function Page() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const mounted = useMounted();
  const theme = React.useSyncExternalStore(subscribeTheme, getThemeSnapshot, () => 'light');
  
  const savedSettingsRaw = React.useSyncExternalStore(
    subscribeSettings,
    getSettingsSnapshot,
    () => JSON.stringify({ name: '', gender: 'male', key: '' })
  );
  const parsedSettings = JSON.parse(savedSettingsRaw);

  // Mini-practice interactive state
  const [practiceTab, setPracticeTab] = useState<'urdu' | 'grammar' | 'vocab' | 'quiz'>('urdu');
  const [practiceIndex, setPracticeIndex] = useState(0);
  const [isAnswerRevealed, setIsAnswerRevealed] = useState(true);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState(false);
  const [bookmarkNotice, setBookmarkNotice] = useState(false);
  
  // Quiz specific state
  const [quizSelectedOption, setQuizSelectedOption] = useState<number | null>(null);
  const [quizAnswered, setQuizAnswered] = useState(false);
  const [quizScore, setQuizScore] = useState({ correct: 0, total: 0 });

  // Modal Editing Settings State
  const [studentName, setStudentName] = useState(parsedSettings.name);
  const [voiceGender, setVoiceGender] = useState<'male' | 'female'>(parsedSettings.gender as 'male' | 'female');
  const [geminiKey, setGeminiKey] = useState(parsedSettings.key);
  const [showKey, setShowKey] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');

  // Sync modal state when settings modal opens
  const openSettings = () => {
    setStudentName(parsedSettings.name);
    setVoiceGender(parsedSettings.gender);
    setGeminiKey(parsedSettings.key);
    setSettingsOpen(true);
  };

  // Run legacy storage migration, register service worker, and listen for ESC
  useEffect(() => {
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

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('engi_theme', nextTheme);
    if (nextTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    window.dispatchEvent(new Event('engi_theme_change'));
  };

  const handleShuffle = () => {
    const items = practiceItems[practiceTab];
    const newIdx = Math.floor(Math.random() * items.length);
    setPracticeIndex(newIdx === practiceIndex ? (newIdx + 1) % items.length : newIdx);
    setQuizSelectedOption(null);
    setQuizAnswered(false);
    setIsAnswerRevealed(practiceTab === 'quiz' ? false : true);
  };

  const handleNext = () => {
    const items = practiceItems[practiceTab];
    setPracticeIndex((prev) => (prev + 1) % items.length);
    setQuizSelectedOption(null);
    setQuizAnswered(false);
    setIsAnswerRevealed(practiceTab === 'quiz' ? false : true);
  };

  const handlePrev = () => {
    const items = practiceItems[practiceTab];
    setPracticeIndex((prev) => (prev - 1 + items.length) % items.length);
    setQuizSelectedOption(null);
    setQuizAnswered(false);
    setIsAnswerRevealed(practiceTab === 'quiz' ? false : true);
  };

  const handleTabChange = (tab: 'urdu' | 'grammar' | 'vocab' | 'quiz') => {
    setPracticeTab(tab);
    setPracticeIndex(0);
    setQuizSelectedOption(null);
    setQuizAnswered(false);
    setIsAnswerRevealed(tab === 'quiz' ? false : true);
  };

  // Audio Pronunciation TTS
  const playTTS = (text: string) => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.92;
      utterance.pitch = 1.0;
      utterance.lang = 'en-GB'; // British standard for ICAP Aptis
      utterance.onstart = () => setIsPlayingAudio(true);
      utterance.onend = () => setIsPlayingAudio(false);
      utterance.onerror = () => setIsPlayingAudio(false);
      window.speechSynthesis.speak(utterance);
    }
  };

  // Copy to Clipboard helper
  const copyContent = (text: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedNotice(true);
      setTimeout(() => setCopiedNotice(false), 2000);
    }
  };

  // Save to Dashboard / Unified Saved Items Bank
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
      data: extraData || { word: title, note }
    });
    setBookmarkNotice(true);
    setTimeout(() => setBookmarkNotice(false), 2500);
  };

  // Quiz Option Click
  const handleQuizOptionClick = (optionIdx: number, correctIdx: number) => {
    if (quizAnswered) return;
    setQuizSelectedOption(optionIdx);
    setQuizAnswered(true);
    setIsAnswerRevealed(true);
    setQuizScore(prev => ({
      correct: optionIdx === correctIdx ? prev.correct + 1 : prev.correct,
      total: prev.total + 1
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
    <div className="min-h-screen bg-slate-50 dark:bg-[#090d16] text-slate-900 dark:text-slate-100 font-sans selection:bg-indigo-500 selection:text-white flex flex-col antialiased transition-colors duration-300 overflow-x-hidden">
      
      {/* GLOBAL STICKY NAVBAR */}
      <nav className="sticky top-0 z-50 backdrop-blur-xl bg-white/85 dark:bg-[#090d16]/85 border-b border-slate-200 dark:border-slate-800/80 shadow-sm transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-20 items-center gap-4">
            
            {/* Brand Logo */}
            <Link href="/" className="flex-shrink-0 flex items-center gap-3.5 group">
              <div className="relative flex items-center justify-center">
                <div className="absolute inset-0 bg-indigo-600 rounded-2xl blur-md opacity-40 group-hover:opacity-70 transition-opacity"></div>
                <Image 
                  src="/favicon.svg" 
                  alt="Engi Logo" 
                  width={40} 
                  height={40} 
                  priority
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 relative z-10 group-hover:scale-105 transition-transform duration-300" 
                />
              </div>
              <div className="flex flex-col">
                <span className="font-display font-black text-2xl tracking-tight text-slate-900 dark:text-white leading-none">Engi</span>
                <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-widest mt-1">ICAP CA Mastery</span>
              </div>
            </Link>

            {/* Desktop Navigation Links */}
            <div className="hidden lg:flex space-x-1 items-center bg-slate-100/80 dark:bg-slate-900/80 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-800 transition-colors">
              <Link href="/" className="px-3.5 py-2 text-xs font-bold text-white bg-indigo-600 rounded-xl shadow-md transition-all">
                Home
              </Link>
              <a href="/zero-foundation.html" className="relative px-3.5 py-2 text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 rounded-xl transition-all flex items-center gap-1.5 group">
                <Sparkles className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 group-hover:rotate-12 transition-transform" />
                <span>Zero Foundation</span>
              </a>
              <a href="/practice-centre.html" className="px-3.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800/80 rounded-xl transition-all">
                ECS Practice Centre
              </a>
              <a href="/exam.html" className="px-3.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800/80 rounded-xl transition-all">
                Exam Engine
              </a>
              <a href="/writing-lab.html" className="px-3.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800/80 rounded-xl transition-all">
                Writing Lab
              </a>
              <a href="/free-resources.html" className="px-3.5 py-2 text-xs font-bold text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-500/20 rounded-xl transition-all border border-amber-300/80 dark:border-amber-500/40">
                Free Resources
              </a>
              <a href="/dashboard.html" className="px-3.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800/80 rounded-xl transition-all">
                Student Dashboard
              </a>

              {/* Settings Trigger */}
              <button
                onClick={openSettings}
                aria-label="Open Settings Modal"
                title="Account & API Key Settings"
                className="p-2 rounded-xl bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 hover:scale-105 active:scale-95 transition-all cursor-pointer border border-slate-300 dark:border-slate-700 flex items-center justify-center"
              >
                <Settings className="w-4 h-4" />
              </button>

              {/* Theme Toggle Button */}
              {mounted && (
                <button
                  onClick={toggleTheme}
                  aria-label="Toggle Light and Dark Mode"
                  title={theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
                  className="p-2 rounded-xl bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-amber-400 hover:scale-105 active:scale-95 transition-all cursor-pointer border border-slate-300 dark:border-slate-700 flex items-center justify-center"
                >
                  {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-700" />}
                </button>
              )}
            </div>

            {/* Mobile Controls */}
            <div className="lg:hidden flex items-center gap-2">
              <button
                onClick={openSettings}
                aria-label="Settings"
                className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
              >
                <Settings className="h-5 w-5" />
              </button>
              {mounted && (
                <button
                  onClick={toggleTheme}
                  aria-label="Toggle Light and Dark Mode"
                  className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-amber-400"
                >
                  {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
                </button>
              )}
              <button 
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                aria-label="Toggle Navigation Menu"
                className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:text-indigo-600 focus:outline-none"
              >
                {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-white dark:bg-[#0c1220] border-b border-slate-200 dark:border-slate-800 px-4 pt-3 pb-6 space-y-2 animate-in fade-in slide-in-from-top-2 duration-200">
            <Link 
              href="/" 
              onClick={() => setMobileMenuOpen(false)}
              className="block px-4 py-3 rounded-xl font-bold bg-indigo-600 text-white text-base"
            >
              Home
            </Link>
            <a 
              href="/zero-foundation.html" 
              className="block px-4 py-3 rounded-xl font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-base flex items-center justify-between"
            >
              <span className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                Zero Foundation
              </span>
            </a>
            <a 
              href="/practice-centre.html" 
              className="block px-4 py-3 rounded-xl font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70 text-base"
            >
              ECS Practice Centre
            </a>
            <a 
              href="/exam.html" 
              className="block px-4 py-3 rounded-xl font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70 text-base"
            >
              Exam Engine (110 Min)
            </a>
            <a 
              href="/writing-lab.html" 
              className="block px-4 py-3 rounded-xl font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70 text-base"
            >
              Writing Lab
            </a>
            <a 
              href="/free-resources.html" 
              className="block px-4 py-3 rounded-xl font-bold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 text-base"
            >
              Free Resources & Guides
            </a>
            <a 
              href="/dashboard.html" 
              className="block px-4 py-3 rounded-xl font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70 text-base"
            >
              Student Dashboard
            </a>
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                openSettings();
              }}
              className="w-full text-left px-4 py-3 rounded-xl font-semibold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/20 text-base flex items-center gap-2"
            >
              <Settings className="w-4 h-4" />
              <span>Account & API Key Settings</span>
            </button>
          </div>
        )}
      </nav>

      {/* MAIN CONTAINER */}
      <main className="flex-grow max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10 space-y-20">
        
        {/* 1. HERO SECTION */}
        <section className="relative pt-6 pb-12 md:pt-16 md:pb-20 overflow-hidden text-center space-y-8">
          
          {/* Glowing Ambient Background Orbs */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[650px] h-[650px] bg-gradient-to-tr from-indigo-200/50 via-purple-200/40 to-pink-200/30 dark:from-indigo-600/25 dark:via-purple-600/20 dark:to-pink-600/15 rounded-full blur-[130px] pointer-events-none -z-0"></div>

          {/* Live AI Badge */}
          <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-indigo-500/30 text-indigo-700 dark:text-indigo-300 text-xs sm:text-sm font-semibold shadow-md dark:shadow-xl relative z-10">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
            <span>{parsedSettings.name ? `Assalam-o-Alaikum, ${parsedSettings.name} • ` : ''}Engi AI 2.0 • ICAP CA English Communication Ecosystem</span>
          </div>

          {/* Headline */}
          <h1 className="font-display text-4xl sm:text-6xl md:text-7xl font-black tracking-tight text-slate-900 dark:text-white leading-[1.1] max-w-5xl mx-auto relative z-10">
            Master ICAP CA English <br className="hidden sm:block" />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-800 dark:from-indigo-400 dark:via-purple-300 dark:to-pink-400">
              With AI-Powered Precision
            </span>
          </h1>

          {/* Subtitle */}
          <p className="text-base sm:text-xl text-slate-600 dark:text-slate-300 max-w-3xl mx-auto font-medium dark:font-normal leading-relaxed relative z-10">
            Built exclusively for Pakistani Chartered Accountancy students preparing for ICAP English Communication Skills (ECS). Progress from <strong className="text-emerald-600 dark:text-emerald-400 font-semibold">Zero-Foundation Roman Urdu grammar</strong> to the <strong className="text-indigo-600 dark:text-indigo-400 font-semibold">110-minute Exam Simulator</strong> and Writing Lab.
          </p>

          {/* Hero CTAs */}
          <div className="flex flex-wrap items-center justify-center gap-4 pt-4 relative z-10">
            <a 
              href="/zero-foundation.html" 
              className="bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-500 hover:from-emerald-500 hover:to-teal-500 text-white font-display font-bold text-base sm:text-lg px-8 py-4 rounded-2xl shadow-xl shadow-emerald-600/20 hover:shadow-emerald-600/40 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center gap-3"
            >
              <Sparkles className="w-5 h-5 text-white animate-pulse" />
              <span>Start Zero Foundation</span>
              <ArrowRight className="w-5 h-5" />
            </a>

            <a 
              href="/exam.html" 
              className="bg-white dark:bg-slate-900/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-900 dark:text-white font-display font-bold text-base sm:text-lg px-8 py-4 rounded-2xl border border-slate-300 dark:border-indigo-500/30 hover:border-indigo-500/60 shadow-md hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center gap-2"
            >
              <Zap className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              <span>Launch 110-Min Exam</span>
            </a>

            <button
              onClick={openSettings}
              className="bg-white/80 dark:bg-slate-900/80 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 font-display font-bold text-base sm:text-lg px-6 py-4 rounded-2xl border border-indigo-200 dark:border-indigo-500/30 shadow-md hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center gap-2 cursor-pointer"
            >
              <Settings className="w-5 h-5" />
              <span>API &amp; Settings</span>
            </button>
          </div>

          {/* Trust & Feature Badges */}
          <div className="pt-6 flex flex-wrap items-center justify-center gap-6 sm:gap-8 text-xs font-semibold text-slate-600 dark:text-slate-400 relative z-10">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs">
              <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Free &amp; Local-First Storage</span>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs">
              <Languages className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>Roman Urdu Bridge</span>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs">
              <Award className="w-4 h-4 text-purple-600 dark:text-purple-400" />
              <span>Official ICAP ECS Format</span>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs">
              <Volume2 className="w-4 h-4 text-pink-600 dark:text-pink-400" />
              <span>UK Speech Pronunciation</span>
            </div>
          </div>

          {/* Hero Banner Interactive Showcase Card */}
          <div className="pt-8 max-w-5xl mx-auto group relative">
            <div className="absolute -inset-1 bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 rounded-3xl blur-2xl opacity-40 group-hover:opacity-75 transition-opacity duration-500 pointer-events-none -z-10"></div>

            <div className="relative rounded-3xl p-1.5 sm:p-3 bg-gradient-to-b from-indigo-500/20 via-purple-500/10 to-transparent border border-indigo-500/30 shadow-[0_25px_60px_-15px_rgba(99,102,241,0.3)] group-hover:shadow-[0_35px_80px_-15px_rgba(168,85,247,0.4)] transition-all duration-500">
              <div className="bg-slate-900/90 dark:bg-[#0c121e]/95 backdrop-blur-md rounded-2xl overflow-hidden border border-slate-700/50 shadow-2xl">
                
                {/* Browser Window Header */}
                <div className="px-4 py-3 bg-slate-900/95 dark:bg-[#070b12] border-b border-slate-800 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-red-500/80 inline-block"></span>
                    <span className="w-3 h-3 rounded-full bg-amber-500/80 inline-block"></span>
                    <span className="w-3 h-3 rounded-full bg-emerald-500/80 inline-block"></span>
                  </div>
                  
                  <div className="flex items-center gap-2 px-4 py-1 rounded-full bg-slate-800/80 dark:bg-slate-900/90 border border-slate-700/60 text-slate-300 text-xs font-mono max-w-xs w-full justify-center">
                    <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                    <span className="truncate">https://engi-icap.vercel.app</span>
                  </div>

                  <button
                    onClick={() => setLightboxOpen(true)}
                    className="hidden sm:flex items-center gap-1.5 text-[11px] font-bold text-indigo-300 bg-indigo-500/20 px-3 py-1 rounded-lg border border-indigo-500/30 hover:bg-indigo-500/30 transition-all cursor-pointer"
                  >
                    <span>✨ Click to expand</span>
                  </button>
                </div>

                {/* Banner Image with Lightbox Trigger */}
                <div 
                  className="relative cursor-pointer overflow-hidden group/img"
                  onClick={() => setLightboxOpen(true)}
                >
                  <Image 
                    src="/banner-image.png" 
                    alt="Engi Platform Graphic" 
                    width={1200}
                    height={675}
                    priority
                    referrerPolicy="no-referrer"
                    className="w-full h-auto object-cover transform group-hover/img:scale-[1.015] transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent opacity-0 group-hover/img:opacity-100 transition-opacity duration-300 flex items-end justify-center pb-8">
                    <span className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-indigo-600 text-white font-bold text-xs sm:text-sm shadow-2xl border border-white/20">
                      <Eye className="w-4 h-4" />
                      View High-Resolution Platform Banner
                    </span>
                  </div>
                  <div className="absolute top-4 left-4 hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950/80 backdrop-blur-md border border-white/15 text-white text-xs font-bold shadow-xl">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
                    Official Engi Ecosystem Graphic
                  </div>
                </div>

              </div>
            </div>
          </div>
        </section>

        {/* 2. LIVE INTERACTIVE MINI-PRACTICE PREVIEW */}
        <section id="mini-practice" className="scroll-mt-24">
          <div className="bg-white/90 dark:bg-[#0c1322]/90 backdrop-blur-xl rounded-3xl p-6 sm:p-8 md:p-10 border border-indigo-100 dark:border-indigo-500/20 relative overflow-hidden shadow-xl dark:shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition-all">
            
            {/* Ambient Corner Glows */}
            <div className="absolute top-0 right-0 w-72 h-72 bg-gradient-to-bl from-indigo-500/10 via-purple-500/5 to-transparent rounded-full blur-3xl pointer-events-none -z-0"></div>
            <div className="absolute bottom-0 left-0 w-72 h-72 bg-gradient-to-tr from-emerald-500/10 via-teal-500/5 to-transparent rounded-full blur-3xl pointer-events-none -z-0"></div>

            {/* Notification Toasts */}
            {copiedNotice && (
              <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-2xl border border-slate-700 flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2">
                <Check className="w-4 h-4 text-emerald-400" />
                <span>Copied expression to clipboard!</span>
              </div>
            )}

            {bookmarkNotice && (
              <div className="fixed bottom-6 right-6 z-50 bg-indigo-600 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-2xl border border-indigo-400 flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2">
                <BookmarkCheck className="w-4 h-4 text-amber-300" />
                <span>Saved card to your Student Dashboard!</span>
              </div>
            )}

            {/* Header with Title and Mode Switcher */}
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-5 mb-8 border-b border-slate-200 dark:border-slate-800/80 pb-6 relative z-10">
              <div className="space-y-1.5 max-w-xl">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 text-xs font-bold uppercase tracking-wider border border-indigo-200 dark:border-indigo-500/30">
                  <Zap className="w-3.5 h-3.5 text-amber-500 animate-pulse" />
                  <span>Live Skill Simulator • Real-Time Practice</span>
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                  Instant On-Page English Trainer
                </h2>
                <p className="text-slate-600 dark:text-slate-300 text-xs sm:text-sm leading-relaxed">
                  Test your Roman Urdu mental conversions, eliminate common Pakistani errors, master CA terms, or take a 15-second diagnostic quiz.
                </p>
              </div>

              {/* 4-Tab Category Switcher */}
              <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5 p-1.5 bg-slate-100 dark:bg-slate-900/90 rounded-2xl border border-slate-200 dark:border-slate-800 w-full lg:w-auto">
                <button
                  onClick={() => handleTabChange('urdu')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    practiceTab === 'urdu'
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800'
                  }`}
                >
                  <span>🗣️</span>
                  <span>Urdu → English</span>
                </button>
                
                <button
                  onClick={() => handleTabChange('grammar')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    practiceTab === 'grammar'
                      ? 'bg-red-600 text-white shadow-md shadow-red-600/20'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800'
                  }`}
                >
                  <span>💡</span>
                  <span>Error Buster</span>
                </button>

                <button
                  onClick={() => handleTabChange('vocab')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    practiceTab === 'vocab'
                      ? 'bg-amber-600 text-white shadow-md shadow-amber-600/20'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800'
                  }`}
                >
                  <span>📊</span>
                  <span>CA Vocab</span>
                </button>

                <button
                  onClick={() => handleTabChange('quiz')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    practiceTab === 'quiz'
                      ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800'
                  }`}
                >
                  <Target className="w-3.5 h-3.5" />
                  <span>Rapid Quiz</span>
                  {quizScore.total > 0 && (
                    <span className="text-[10px] bg-white/20 px-1.5 py-0.2 rounded-full">
                      {quizScore.correct}/{quizScore.total}
                    </span>
                  )}
                </button>
              </div>
            </div>

            {/* Interactive Control & Navigation Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6 bg-slate-50/80 dark:bg-slate-900/60 p-3 rounded-2xl border border-slate-200 dark:border-slate-800 relative z-10">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-800 px-3 py-1 rounded-xl border border-slate-200 dark:border-slate-700">
                  Item {(practiceIndex % practiceItems[practiceTab].length) + 1} of {practiceItems[practiceTab].length}
                </span>

                {practiceTab !== 'quiz' && (
                  <button
                    onClick={() => setIsAnswerRevealed(!isAnswerRevealed)}
                    className="flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-xl bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                  >
                    {isAnswerRevealed ? <EyeOff className="w-3.5 h-3.5 text-indigo-500" /> : <Eye className="w-3.5 h-3.5 text-indigo-500" />}
                    <span>{isAnswerRevealed ? 'Hide Answer (Test Mode)' : 'Reveal Solution'}</span>
                  </button>
                )}
              </div>

              {/* Navigation Actions */}
              <div className="flex items-center gap-1.5">
                <button
                  onClick={handlePrev}
                  aria-label="Previous Challenge"
                  className="p-1.5 rounded-xl bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 transition-all cursor-pointer shadow-2xs"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <button
                  onClick={handleShuffle}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 text-xs font-bold text-indigo-600 dark:text-indigo-400 border border-slate-200 dark:border-slate-700 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 transition-all cursor-pointer shadow-2xs"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Shuffle</span>
                </button>

                <button
                  onClick={handleNext}
                  aria-label="Next Challenge"
                  className="p-1.5 rounded-xl bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 transition-all cursor-pointer shadow-2xs"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* MAIN INTERACTIVE CARD */}
            <div className="bg-slate-50 dark:bg-[#070b14] border border-slate-200/90 dark:border-slate-800/90 rounded-2xl p-5 sm:p-7 shadow-sm space-y-5 relative z-10 transition-all">
              
              {/* TAB 1: URDU THOUGHT TO SPOKEN & FORMAL ENGLISH */}
              {practiceTab === 'urdu' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap justify-between items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 bg-indigo-100/70 dark:bg-indigo-500/20 px-2.5 py-1 rounded-lg border border-indigo-200 dark:border-indigo-500/30">
                        Mental Conversion • {currentUrdu.difficulty}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                        Context: <strong className="text-slate-700 dark:text-slate-300">{currentUrdu.context}</strong>
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() =>
                          saveToDashboard(currentUrdu.english, currentUrdu.thought, {
                            thought: currentUrdu.thought,
                            english: currentUrdu.english,
                            formal: currentUrdu.formal,
                            tip: currentUrdu.examinerTip
                          })
                        }
                        className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center gap-1 cursor-pointer bg-white dark:bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700"
                        title="Save to Dashboard Study Notes"
                      >
                        <Bookmark className="w-3.5 h-3.5 text-amber-500" />
                        <span>Bookmark</span>
                      </button>
                    </div>
                  </div>

                  {/* Urdu Casual Thought */}
                  <div className="bg-white dark:bg-slate-900/80 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                    <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                      🇵🇰 Casual Urdu Mental Thought:
                    </p>
                    <p className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white mt-1">
                      &ldquo;{currentUrdu.thought}&rdquo;
                    </p>
                  </div>

                  {/* English Translation Section */}
                  {isAnswerRevealed ? (
                    <div className="space-y-3 animate-in fade-in duration-200">
                      {/* Spoken Expression */}
                      <div className="p-4 bg-indigo-50/80 dark:bg-indigo-950/30 rounded-xl border border-indigo-200 dark:border-indigo-500/30 space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300 uppercase tracking-wider flex items-center gap-1.5">
                            <span>💬 Spoken Dialogue (Meetings / Audit Walkthrough):</span>
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => playTTS(currentUrdu.english)}
                              className={`p-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
                                isPlayingAudio
                                  ? 'bg-indigo-600 text-white animate-pulse'
                                  : 'bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-200'
                              }`}
                              title="Listen to native British accent"
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                              <span>Listen</span>
                            </button>
                            <button
                              onClick={() => copyContent(currentUrdu.english)}
                              className="p-1.5 rounded-lg bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-200 text-xs font-bold cursor-pointer"
                              title="Copy phrase"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <p className="text-base sm:text-lg font-black text-indigo-950 dark:text-indigo-100">
                          &ldquo;{currentUrdu.english}&rdquo;
                        </p>
                      </div>

                      {/* Formal Written Option */}
                      <div className="p-3.5 bg-slate-100/90 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row justify-between sm:items-center gap-2">
                        <div>
                          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                            📝 Formal Written Memo / Working Paper Version:
                          </span>
                          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                            &ldquo;{currentUrdu.formal}&rdquo;
                          </p>
                        </div>
                        <button
                          onClick={() => playTTS(currentUrdu.formal)}
                          className="self-start sm:self-auto text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-indigo-600 flex items-center gap-1 bg-white dark:bg-slate-900 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700"
                        >
                          <Volume2 className="w-3 h-3" />
                          <span>TTS</span>
                        </button>
                      </div>

                      {/* Examiner Tip */}
                      <div className="p-3 bg-amber-50/80 dark:bg-amber-950/20 rounded-xl border border-amber-200 dark:border-amber-500/30 flex items-start gap-2.5">
                        <Lightbulb className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                        <p className="text-xs text-amber-900 dark:text-amber-200 leading-relaxed font-medium">
                          <strong>ICAP Examiner Tip:</strong> {currentUrdu.examinerTip}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="p-8 text-center bg-white dark:bg-slate-900/60 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 space-y-3">
                      <p className="text-sm text-slate-600 dark:text-slate-300 font-medium">
                        🤔 How would you formulate this thought into professional English?
                      </p>
                      <button
                        onClick={() => setIsAnswerRevealed(true)}
                        className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-md transition-all cursor-pointer inline-flex items-center gap-2"
                      >
                        <Eye className="w-4 h-4" />
                        <span>Reveal English Solution & Audio</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: GRAMMAR ERROR FIX */}
              {practiceTab === 'grammar' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap justify-between items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-red-700 dark:text-red-300 bg-red-100/70 dark:bg-red-500/20 px-2.5 py-1 rounded-lg border border-red-200 dark:border-red-500/30">
                      Pakistani Grammar Error Fix • {currentGrammar.difficulty}
                    </span>
                    <button
                      onClick={() =>
                        saveToDashboard(currentGrammar.correct, currentGrammar.rule, {
                          incorrect: currentGrammar.incorrect,
                          correct: currentGrammar.correct,
                          rule: currentGrammar.rule
                        })
                      }
                      className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center gap-1 cursor-pointer bg-white dark:bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700"
                    >
                      <Bookmark className="w-3.5 h-3.5 text-amber-500" />
                      <span>Bookmark Rule</span>
                    </button>
                  </div>

                  {/* Incorrect Section */}
                  <div className="p-4 bg-red-50/80 dark:bg-red-950/20 rounded-xl border border-red-200 dark:border-red-500/30 space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-red-600 dark:text-red-400 uppercase tracking-wider">
                      <XCircle className="w-4 h-4 text-red-500" />
                      <span>Common Incorrect Usage (Avoid):</span>
                    </div>
                    <p className="text-base sm:text-lg font-bold text-red-800 dark:text-red-300 line-through">
                      &ldquo;{currentGrammar.incorrect}&rdquo;
                    </p>
                  </div>

                  {/* Correct Section */}
                  {isAnswerRevealed ? (
                    <div className="space-y-3 animate-in fade-in duration-200">
                      <div className="p-4 bg-emerald-50/80 dark:bg-emerald-950/20 rounded-xl border border-emerald-200 dark:border-emerald-500/30 space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 uppercase tracking-wider flex items-center gap-1.5">
                            <CheckCircle className="w-4 h-4 text-emerald-500" />
                            <span>Corrected Professional Expression:</span>
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => playTTS(currentGrammar.correct)}
                              className={`p-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
                                isPlayingAudio
                                  ? 'bg-emerald-600 text-white animate-pulse'
                                  : 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-200'
                              }`}
                              title="Listen to native pronunciation"
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                              <span>Listen</span>
                            </button>
                            <button
                              onClick={() => copyContent(currentGrammar.correct)}
                              className="p-1.5 rounded-lg bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-200 text-xs font-bold cursor-pointer"
                              title="Copy phrase"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <p className="text-base sm:text-lg font-extrabold text-emerald-950 dark:text-emerald-100">
                          &ldquo;{currentGrammar.correct}&rdquo;
                        </p>
                      </div>

                      {/* Rule & Root Cause Explanation */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="p-3 bg-white dark:bg-slate-900/80 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                          <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
                            📌 Grammatical Rule:
                          </span>
                          <p className="text-xs text-slate-700 dark:text-slate-300 font-medium leading-relaxed">
                            {currentGrammar.rule}
                          </p>
                        </div>

                        <div className="p-3 bg-white dark:bg-slate-900/80 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                          <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
                            🇵🇰 Root Cause in Pakistan:
                          </span>
                          <p className="text-xs text-slate-700 dark:text-slate-300 font-medium leading-relaxed">
                            {currentGrammar.whyCommon}
                          </p>
                        </div>
                      </div>

                      {/* Exam Impact */}
                      <div className="p-3 bg-indigo-50/70 dark:bg-indigo-950/20 rounded-xl border border-indigo-200 dark:border-indigo-500/30 flex items-start gap-2.5">
                        <Award className="w-4 h-4 text-indigo-600 dark:text-indigo-400 flex-shrink-0 mt-0.5" />
                        <p className="text-xs text-indigo-900 dark:text-indigo-200 font-medium leading-relaxed">
                          <strong>ICAP Aptis Impact:</strong> {currentGrammar.icapImpact}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="p-8 text-center bg-white dark:bg-slate-900/60 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 space-y-3">
                      <p className="text-sm text-slate-600 dark:text-slate-300 font-medium">
                        Spot what is wrong with the sentence above before checking the rule.
                      </p>
                      <button
                        onClick={() => setIsAnswerRevealed(true)}
                        className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs shadow-md transition-all cursor-pointer inline-flex items-center gap-2"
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
                  <div className="flex flex-wrap justify-between items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300 bg-amber-100/70 dark:bg-amber-500/20 px-2.5 py-1 rounded-lg border border-amber-200 dark:border-amber-500/30">
                      CA Accounting Terminology • {currentVocab.difficulty}
                    </span>
                    <button
                      onClick={() =>
                        saveToDashboard(currentVocab.word, currentVocab.urdu, {
                          word: currentVocab.word,
                          romanUrdu: currentVocab.urdu,
                          definition: currentVocab.definition,
                          example: currentVocab.example,
                          category: 'CA Vocabulary'
                        })
                      }
                      className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center gap-1 cursor-pointer bg-white dark:bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700"
                    >
                      <Bookmark className="w-3.5 h-3.5 text-amber-500" />
                      <span>Bookmark Term</span>
                    </button>
                  </div>

                  {/* Word Header */}
                  <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 bg-white dark:bg-slate-900/80 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                    <div>
                      <h4 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                        {currentVocab.word}
                      </h4>
                      <p className="text-xs text-indigo-600 dark:text-indigo-400 font-bold mt-0.5">
                        🇵🇰 Roman Urdu Meaning: {currentVocab.urdu}
                      </p>
                    </div>

                    <button
                      onClick={() => playTTS(`${currentVocab.word}. ${currentVocab.definition}`)}
                      className={`self-start sm:self-auto px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                        isPlayingAudio
                          ? 'bg-amber-600 text-white animate-pulse'
                          : 'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 hover:bg-amber-200'
                      }`}
                    >
                      <Volume2 className="w-4 h-4" />
                      <span>Pronounce & Read</span>
                    </button>
                  </div>

                  {/* Definition & Practical Example */}
                  <div className="p-4 bg-slate-100/90 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
                    <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                      📖 Professional Accounting Definition:
                    </span>
                    <p className="text-sm font-medium text-slate-800 dark:text-slate-200 leading-relaxed">
                      {currentVocab.definition}
                    </p>
                  </div>

                  {/* Audit Example */}
                  <div className="p-3.5 bg-amber-50/70 dark:bg-amber-950/20 rounded-xl border border-amber-200 dark:border-amber-500/30 space-y-1">
                    <span className="text-[11px] font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider">
                      💼 Practical Audit & Working Paper Example:
                    </span>
                    <p className="text-xs sm:text-sm font-semibold text-amber-950 dark:text-amber-100 italic">
                      &ldquo;{currentVocab.example}&rdquo;
                    </p>
                  </div>

                  {/* ICAP Exam Applicability */}
                  <div className="p-3 bg-indigo-50/70 dark:bg-indigo-950/20 rounded-xl border border-indigo-200 dark:border-indigo-500/30 flex items-start gap-2.5">
                    <Award className="w-4 h-4 text-indigo-600 dark:text-indigo-400 flex-shrink-0 mt-0.5" />
                    <p className="text-xs text-indigo-900 dark:text-indigo-200 font-medium">
                      <strong>ICAP Scope:</strong> {currentVocab.examUse}
                    </p>
                  </div>
                </div>
              )}

              {/* TAB 4: RAPID DIAGNOSTIC QUIZ */}
              {practiceTab === 'quiz' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap justify-between items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 bg-emerald-100/70 dark:bg-emerald-500/20 px-2.5 py-1 rounded-lg border border-emerald-200 dark:border-emerald-500/30 flex items-center gap-1.5">
                        <Flame className="w-3.5 h-3.5 text-amber-500" />
                        <span>Interactive Diagnostic Quiz</span>
                      </span>
                    </div>

                    <div className="flex items-center gap-3 text-xs font-bold">
                      <span className="text-slate-600 dark:text-slate-300">
                        Score: <strong className="text-emerald-600 dark:text-emerald-400 font-extrabold">{quizScore.correct}</strong> / {quizScore.total}
                      </span>
                      {quizScore.total > 0 && (
                        <button
                          onClick={() => setQuizScore({ correct: 0, total: 0 })}
                          className="text-[11px] text-slate-500 hover:text-red-500 cursor-pointer underline"
                        >
                          Reset Score
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Scenario & Question */}
                  <div className="bg-white dark:bg-slate-900/80 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5">
                    <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider flex items-center gap-1">
                      <span>Scenario:</span>
                      <strong className="text-slate-700 dark:text-slate-300">{currentQuiz.scenario}</strong>
                    </span>
                    <h4 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                      {currentQuiz.question}
                    </h4>
                  </div>

                  {/* Multiple Choice Options */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {currentQuiz.options.map((option, idx) => {
                      const isSelected = quizSelectedOption === idx;
                      const isCorrect = idx === currentQuiz.correctIndex;
                      
                      let btnStyle = 'bg-white dark:bg-slate-900/80 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:border-indigo-500/60';
                      
                      if (quizAnswered) {
                        if (isCorrect) {
                          btnStyle = 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-950 dark:text-emerald-200 font-bold shadow-sm';
                        } else if (isSelected && !isCorrect) {
                          btnStyle = 'bg-red-50 dark:bg-red-950/40 border-red-500 text-red-950 dark:text-red-200 font-medium';
                        } else {
                          btnStyle = 'bg-slate-50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-500 opacity-60';
                        }
                      }

                      return (
                        <button
                          key={idx}
                          onClick={() => handleQuizOptionClick(idx, currentQuiz.correctIndex)}
                          disabled={quizAnswered}
                          className={`p-3.5 rounded-xl border text-left text-xs sm:text-sm transition-all flex items-start gap-3 cursor-pointer ${btnStyle}`}
                        >
                          <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold flex-shrink-0 mt-0.5 ${
                            quizAnswered && isCorrect
                              ? 'bg-emerald-600 text-white'
                              : quizAnswered && isSelected && !isCorrect
                              ? 'bg-red-600 text-white'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                          }`}>
                            {String.fromCharCode(65 + idx)}
                          </span>
                          <span className="flex-1 leading-snug">{option}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Feedback Explanation */}
                  {quizAnswered && (
                    <div className="p-4 rounded-xl border animate-in fade-in duration-200 space-y-2 bg-indigo-50/80 dark:bg-indigo-950/20 border-indigo-200 dark:border-indigo-500/30">
                      <div className="flex justify-between items-center">
                        <span className={`text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ${
                          quizSelectedOption === currentQuiz.correctIndex
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-red-600 dark:text-red-400'
                        }`}>
                          {quizSelectedOption === currentQuiz.correctIndex ? (
                            <>
                              <CheckCircle className="w-4 h-4" />
                              <span>Excellent! Correct Answer</span>
                            </>
                          ) : (
                            <>
                              <XCircle className="w-4 h-4" />
                              <span>Incorrect Choice</span>
                            </>
                          )}
                        </span>

                        <button
                          onClick={handleNext}
                          className="px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-xs cursor-pointer flex items-center gap-1"
                        >
                          <span>Next Question</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <p className="text-xs text-indigo-950 dark:text-indigo-200 leading-relaxed font-medium">
                        <strong>Explanation:</strong> {currentQuiz.explanation}
                      </p>
                    </div>
                  )}
                </div>
              )}

            </div>

            {/* Bottom Footer Actions */}
            <div className="flex flex-wrap items-center justify-between pt-5 gap-3 text-xs font-medium text-slate-500 dark:text-slate-400 border-t border-slate-200/80 dark:border-slate-800/80 mt-6 relative z-10">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                <span>Includes real ICAP exam scenarios with audio speech synthesis</span>
              </div>
              <div className="flex items-center gap-4">
                <a 
                  href="/zero-foundation.html" 
                  className="text-emerald-600 dark:text-emerald-400 font-bold hover:underline flex items-center gap-1"
                >
                  <span>100+ Zero Foundation Cards</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
                <a 
                  href="/exam.html" 
                  className="text-indigo-600 dark:text-indigo-400 font-bold hover:underline flex items-center gap-1"
                >
                  <span>Full Exam Engine</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

          </div>
        </section>

        {/* 3. ZERO FOUNDATION SPOTLIGHT BANNER */}
        <section className="relative">
          <div className="bg-gradient-to-r from-emerald-50 via-white to-teal-50 dark:from-emerald-950/40 dark:via-slate-900/80 dark:to-slate-900/90 rounded-3xl p-8 md:p-10 border border-emerald-200 dark:border-emerald-500/30 relative overflow-hidden shadow-lg dark:shadow-2xl">
            <div className="absolute -top-20 -right-20 w-80 h-80 bg-emerald-400/15 rounded-full blur-3xl pointer-events-none"></div>
            <div className="flex flex-col lg:flex-row items-center justify-between gap-8 relative z-10">
              
              <div className="space-y-4 max-w-2xl text-left">
                <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-100 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 text-xs font-bold uppercase tracking-wider rounded-full border border-emerald-300 dark:border-emerald-500/30">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  Newly Integrated • Zero Foundation Space
                </div>
                <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-900 dark:text-white">
                  Struggling with English Basics? Start From Zero!
                </h2>
                <p className="text-slate-600 dark:text-slate-300 text-base leading-relaxed">
                  Specially built for Pakistani CA beginners. Practice 10 daily accounting flashcards with Roman Urdu translations, audio TTS speech, daily audit office spoken phrases, and common error correctors.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                  <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-3 rounded-xl text-left shadow-2xs">
                    <div className="text-emerald-700 dark:text-emerald-400 font-bold text-sm">📚 10 Daily Cards</div>
                    <div className="text-slate-500 dark:text-slate-400 text-xs mt-0.5">CA Accounting Vocabulary</div>
                  </div>
                  <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-3 rounded-xl text-left shadow-2xs">
                    <div className="text-purple-700 dark:text-purple-400 font-bold text-sm">💬 Office Phrases</div>
                    <div className="text-slate-500 dark:text-slate-400 text-xs mt-0.5">Audit firm dialogues</div>
                  </div>
                  <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-3 rounded-xl text-left shadow-2xs">
                    <div className="text-indigo-700 dark:text-indigo-400 font-bold text-sm">✅ Common Fixes</div>
                    <div className="text-slate-500 dark:text-slate-400 text-xs mt-0.5">Urdu-to-English rules</div>
                  </div>
                </div>
              </div>

              <div className="flex-shrink-0 w-full lg:w-auto">
                <a 
                  href="/zero-foundation.html" 
                  className="w-full lg:w-auto bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-base px-8 py-4 rounded-2xl shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-3 transition-all hover:scale-105"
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
          <div className="text-center space-y-3">
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-500/10 px-3.5 py-1.5 rounded-full border border-indigo-200 dark:border-indigo-500/20">
              6 Dedicated Learning Hubs
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
              Explore Engi Workspaces
            </h2>
            <p className="text-slate-600 dark:text-slate-400 text-base max-w-2xl mx-auto">
              Select a specialized tool suite tailored for ICAP CA English and audit proficiency.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            
            {/* Card 1: Zero Foundation */}
            <a 
              href="/zero-foundation.html" 
              className="bg-white dark:bg-slate-900/70 hover:shadow-xl rounded-3xl p-7 flex flex-col justify-between h-full group relative overflow-hidden border border-slate-200 dark:border-emerald-500/30 transition-all duration-300 hover:-translate-y-1"
            >
              <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-emerald-500 to-teal-500"></div>
              <div>
                <div className="flex justify-between items-start mb-5">
                  <div className="w-14 h-14 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-2xl flex items-center justify-center border border-emerald-200 dark:border-emerald-500/20 group-hover:scale-110 transition-transform">
                    <Sparkles className="w-7 h-7" />
                  </div>
                  <span className="px-3 py-1 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-xs font-bold rounded-full border border-emerald-200 dark:border-emerald-500/30 uppercase tracking-wider">
                    Beginner
                  </span>
                </div>

                <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white mb-2 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                  Zero Foundation
                </h3>
                <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed mb-6">
                  Step-by-step space for absolute beginners. 10 dynamic flashcards, spoken office phrases, Roman Urdu grammar rules, and reading story engine.
                </p>
              </div>

              <div className="flex items-center text-emerald-600 dark:text-emerald-400 font-bold text-sm group-hover:translate-x-1.5 transition-transform">
                <span>Start Learning &rarr;</span>
              </div>
            </a>

            {/* Card 2: Exam Engine Simulator */}
            <a 
              href="/exam.html" 
              className="bg-white dark:bg-slate-900/70 hover:shadow-xl rounded-3xl p-7 flex flex-col justify-between h-full group relative overflow-hidden border border-slate-200 dark:border-slate-800 transition-all duration-300 hover:-translate-y-1"
            >
              <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-indigo-500 to-purple-500"></div>
              <div>
                <div className="flex justify-between items-start mb-5">
                  <div className="w-14 h-14 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 rounded-2xl flex items-center justify-center border border-indigo-200 dark:border-indigo-500/20 group-hover:scale-110 transition-transform">
                    <GraduationCap className="w-7 h-7" />
                  </div>
                  <span className="px-3 py-1 bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 text-xs font-bold rounded-full border border-indigo-200 dark:border-indigo-500/30 uppercase tracking-wider">
                    110-Min ECS
                  </span>
                </div>

                <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white mb-2 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                  Exam Engine
                </h3>
                <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed mb-6">
                  Official 110-minute ICAP ECS simulator: Core (25m Grammar &amp; Vocabulary), Reading Parts 1–4 (35m), and Writing Parts 1–4 (50m).
                </p>
              </div>

              <div className="flex items-center text-indigo-600 dark:text-indigo-400 font-bold text-sm group-hover:translate-x-1.5 transition-transform">
                <span>Launch Simulator &rarr;</span>
              </div>
            </a>

            {/* Card 3: AI Writing Lab */}
            <a 
              href="/writing-lab.html" 
              className="bg-white dark:bg-slate-900/70 hover:shadow-xl rounded-3xl p-7 flex flex-col justify-between h-full group relative overflow-hidden border border-slate-200 dark:border-slate-800 transition-all duration-300 hover:-translate-y-1"
            >
              <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-blue-500 to-indigo-500"></div>
              <div>
                <div className="flex justify-between items-start mb-5">
                  <div className="w-14 h-14 bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-2xl flex items-center justify-center border border-blue-200 dark:border-blue-500/20 group-hover:scale-110 transition-transform">
                    <PenTool className="w-7 h-7" />
                  </div>
                  <span className="px-3 py-1 bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 text-xs font-bold rounded-full border border-blue-200 dark:border-blue-500/30 uppercase tracking-wider">
                    Diagnostic
                  </span>
                </div>

                <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white mb-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                  AI Writing Lab
                </h3>
                <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed mb-6">
                  Structured feedback on tone, register, word limits, and grammar for audit reports, formal client emails, and management letters.
                </p>
              </div>

              <div className="flex items-center text-blue-600 dark:text-blue-400 font-bold text-sm group-hover:translate-x-1.5 transition-transform">
                <span>Open Writing Lab &rarr;</span>
              </div>
            </a>

            {/* Card 4: ECS Practice Centre */}
            <a 
              href="/practice-centre.html" 
              className="bg-white dark:bg-slate-900/70 hover:shadow-xl rounded-3xl p-7 flex flex-col justify-between h-full group relative overflow-hidden border border-slate-200 dark:border-slate-800 transition-all duration-300 hover:-translate-y-1"
            >
              <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-purple-500 to-pink-500"></div>
              <div>
                <div className="flex justify-between items-start mb-5">
                  <div className="w-14 h-14 bg-purple-50 dark:bg-purple-500/10 text-purple-600 dark:text-purple-400 rounded-2xl flex items-center justify-center border border-purple-200 dark:border-purple-500/20 group-hover:scale-110 transition-transform">
                    <Layers className="w-7 h-7" />
                  </div>
                  <span className="px-3 py-1 bg-purple-50 dark:bg-purple-500/15 text-purple-700 dark:text-purple-300 text-xs font-bold rounded-full border border-purple-200 dark:border-purple-500/30 uppercase tracking-wider">
                    7 Workspaces
                  </span>
                </div>

                <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white mb-2 group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
                  ECS Practice Centre
                </h3>
                <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed mb-6">
                  Drill 13 grammar topics, 4 vocabulary formats, Reading Parts 1–4, Writing Parts 1–4, Mistake Notebook, Spaced Revision, and Quick Drills.
                </p>
              </div>

              <div className="flex items-center text-purple-600 dark:text-purple-400 font-bold text-sm group-hover:translate-x-1.5 transition-transform">
                <span>Open Practice Centre &rarr;</span>
              </div>
            </a>

            {/* Card 5: Free Resources */}
            <a 
              href="/free-resources.html" 
              className="bg-white dark:bg-slate-900/70 hover:shadow-xl rounded-3xl p-7 flex flex-col justify-between h-full group relative overflow-hidden border border-slate-200 dark:border-amber-500/30 transition-all duration-300 hover:-translate-y-1"
            >
              <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-amber-400 to-orange-500"></div>
              <div>
                <div className="flex justify-between items-start mb-5">
                  <div className="w-14 h-14 bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-2xl flex items-center justify-center border border-amber-200 dark:border-amber-500/20 group-hover:scale-110 transition-transform">
                    <Download className="w-7 h-7" />
                  </div>
                  <span className="px-3 py-1 bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs font-bold rounded-full border border-amber-200 dark:border-amber-500/30 uppercase tracking-wider">
                    Downloads
                  </span>
                </div>

                <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white mb-2 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                  Free Resources
                </h3>
                <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed mb-6">
                  Curated video masterclasses, downloadable study guides, ICAP CA vocabulary cheat sheets, and business email templates.
                </p>
              </div>

              <div className="flex items-center text-amber-600 dark:text-amber-400 font-bold text-sm group-hover:translate-x-1.5 transition-transform">
                <span>View Free Packs &rarr;</span>
              </div>
            </a>

            {/* Card 6: Student Dashboard */}
            <a 
              href="/dashboard.html" 
              className="bg-white dark:bg-slate-900/70 hover:shadow-xl rounded-3xl p-7 flex flex-col justify-between h-full group relative overflow-hidden border border-slate-200 dark:border-pink-500/30 transition-all duration-300 hover:-translate-y-1"
            >
              <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-pink-500 to-indigo-600"></div>
              <div>
                <div className="flex justify-between items-start mb-5">
                  <div className="w-14 h-14 bg-pink-50 dark:bg-pink-500/10 text-pink-600 dark:text-pink-400 rounded-2xl flex items-center justify-center border border-pink-200 dark:border-pink-500/20 group-hover:scale-110 transition-transform">
                    <LayoutDashboard className="w-7 h-7" />
                  </div>
                  <span className="px-3 py-1 bg-pink-50 dark:bg-pink-500/15 text-pink-700 dark:text-pink-300 text-xs font-bold rounded-full border border-pink-200 dark:border-pink-500/30 uppercase tracking-wider">
                    Analytics
                  </span>
                </div>

                <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white mb-2 group-hover:text-pink-600 dark:group-hover:text-pink-400 transition-colors">
                  Student Dashboard
                </h3>
                <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed mb-6">
                  Track your daily study streak, diagnostic heatmap, exam score history, stored vocabulary, and personal growth analytics.
                </p>
              </div>

              <div className="flex items-center text-pink-600 dark:text-pink-400 font-bold text-sm group-hover:translate-x-1.5 transition-transform">
                <span>View Analytics &rarr;</span>
              </div>
            </a>

          </div>
        </section>

        {/* 5. ICAP CA PREPARATION ROADMAP */}
        <section id="roadmap-section" className="scroll-mt-24">
          <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-md rounded-3xl p-8 md:p-12 border border-slate-200 dark:border-slate-800 shadow-lg">
            <div className="text-center space-y-3 mb-12">
              <span className="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-500/10 px-3.5 py-1.5 rounded-full border border-indigo-200 dark:border-indigo-500/20">
                Step-By-Step Journey
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
                ICAP CA English Success Roadmap
              </h2>
              <p className="text-slate-600 dark:text-slate-400 text-sm sm:text-base max-w-2xl mx-auto">
                Follow this 4-step path to build foundational grammar, master business communication, and clear your ICAP assessment.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 relative">
              
              {/* Step 1 */}
              <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 relative shadow-sm">
                <div className="w-10 h-10 rounded-xl bg-emerald-500 text-white font-black flex items-center justify-center text-lg mb-4 shadow-md">
                  1
                </div>
                <h3 className="font-bold text-slate-900 dark:text-white text-base mb-2">Zero Foundation</h3>
                <p className="text-slate-600 dark:text-slate-400 text-xs leading-relaxed">
                  Bridge daily Roman Urdu thoughts into natural spoken English and learn fundamental accounting vocabulary.
                </p>
              </div>

              {/* Step 2 */}
              <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 relative shadow-sm">
                <div className="w-10 h-10 rounded-xl bg-indigo-500 text-white font-black flex items-center justify-center text-lg mb-4 shadow-md">
                  2
                </div>
                <h3 className="font-bold text-slate-900 dark:text-white text-base mb-2">ECS Practice Centre</h3>
                <p className="text-slate-600 dark:text-slate-400 text-xs leading-relaxed">
                  Drill 13 ICAP grammar topics, 4 vocabulary formats, Reading Parts 1–4, and review Mistake Notebook cards with SM-2 Spaced Revision.
                </p>
              </div>

              {/* Step 3 */}
              <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 relative shadow-sm">
                <div className="w-10 h-10 rounded-xl bg-blue-500 text-white font-black flex items-center justify-center text-lg mb-4 shadow-md">
                  3
                </div>
                <h3 className="font-bold text-slate-900 dark:text-white text-base mb-2">Writing Lab Feedback</h3>
                <p className="text-slate-600 dark:text-slate-400 text-xs leading-relaxed">
                  Draft audit memos, short replies, and formal/informal emails to check register, grammar, and ICAP ECS word-count rules.
                </p>
              </div>

              {/* Step 4 */}
              <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 relative shadow-sm">
                <div className="w-10 h-10 rounded-xl bg-purple-500 text-white font-black flex items-center justify-center text-lg mb-4 shadow-md">
                  4
                </div>
                <h3 className="font-bold text-slate-900 dark:text-white text-base mb-2">110-Minute Mock Exam</h3>
                <p className="text-slate-600 dark:text-slate-400 text-xs leading-relaxed">
                  Sit full timed 110-minute mock exams across Core (25m), Reading (35m), and Writing (50m) under ICAP ECS standards.
                </p>
              </div>

            </div>
          </div>
        </section>

        {/* 6. ABOUT THE EXAM BENCHMARK & WHY CA STUDENTS EXCEL */}
        <section className="space-y-8 pt-4">
          <div className="bg-white dark:bg-slate-900/80 rounded-3xl p-8 md:p-12 border border-slate-200 dark:border-slate-800 shadow-md">
            
            <div className="flex flex-col md:flex-row items-center gap-8 mb-12 pb-10 border-b border-slate-200 dark:border-slate-800/80">
              <div className="p-5 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-2xl border border-emerald-200 dark:border-emerald-500/20 shrink-0">
                <BookOpen className="w-12 h-12" />
              </div>
              <div className="space-y-3 text-left">
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-xs font-bold uppercase tracking-wider rounded-full border border-emerald-200 dark:border-emerald-500/20">
                    Official ICAP Assessment Benchmark
                  </span>
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                  About the ICAP CA English Assessment
                </h2>
                <p className="text-slate-600 dark:text-slate-300 text-base leading-relaxed">
                  The official ICAP English Communication Skills (ECS) assessment is a 110-minute exam structured into Core Grammar &amp; Vocabulary (25m), Reading Parts 1–4 (35m), and Writing Parts 1–4 (50m). Engi models each task format directly so CA students build real exam familiarity.
                </p>
              </div>
            </div>

            <div className="text-center space-y-3 mb-8">
              <span className="text-xs font-bold uppercase tracking-widest text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-500/10 px-3.5 py-1.5 rounded-full border border-indigo-200 dark:border-indigo-500/20">
                Designed For Success
              </span>
              <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                Why CA Students Excel With Engi
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="bg-slate-50 dark:bg-slate-900/60 p-6 rounded-2xl border border-slate-200 dark:border-slate-800/80 space-y-3 text-left">
                <div className="w-10 h-10 bg-indigo-100 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 rounded-xl flex items-center justify-center font-bold">1</div>
                <h4 className="text-lg font-bold text-slate-900 dark:text-white">Tailored CA Context</h4>
                <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">
                  Unlike generic English apps, Engi teaches vocabulary like <em>accruals, reconciliation, liabilities, and audit vouchers</em>.
                </p>
              </div>

              <div className="bg-slate-50 dark:bg-slate-900/60 p-6 rounded-2xl border border-slate-200 dark:border-slate-800/80 space-y-3 text-left">
                <div className="w-10 h-10 bg-purple-100 dark:bg-purple-500/10 text-purple-700 dark:text-purple-400 rounded-xl flex items-center justify-center font-bold">2</div>
                <h4 className="text-lg font-bold text-slate-900 dark:text-white">Pakistani Learner Support</h4>
                <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">
                  Includes Roman Urdu translations, audio TTS pronunciation, and common local error patterns like <em>&ldquo;I am agree&rdquo;</em>.
                </p>
              </div>

              <div className="bg-slate-50 dark:bg-slate-900/60 p-6 rounded-2xl border border-slate-200 dark:border-slate-800/80 space-y-3 text-left">
                <div className="w-10 h-10 bg-emerald-100 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 rounded-xl flex items-center justify-center font-bold">3</div>
                <h4 className="text-lg font-bold text-slate-900 dark:text-white">Offline-Ready + Optional AI</h4>
                <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">
                  All curated drills, flashcards, and timed exams run locally in your browser. Add an optional Gemini API key for on-demand Writing Lab feedback and custom sets.
                </p>
              </div>
            </div>

          </div>
        </section>

        {/* 7. STUDENT TESTIMONIALS */}
        <section className="space-y-8">
          <div className="text-center space-y-3">
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-500/10 px-3.5 py-1.5 rounded-full border border-indigo-200 dark:border-indigo-500/20">
              Student Success
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
              Trusted By CA Aspirants Across Pakistan
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
              <div className="flex items-center gap-1 text-amber-400 font-bold">
                ★★★★★
              </div>
              <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed">
                &ldquo;The Zero Foundation module changed everything for me. Translating Roman Urdu office thoughts into formal English helped me clear my CAF English assessment on the first attempt!&rdquo;
              </p>
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                <h4 className="font-bold text-slate-900 dark:text-white text-sm">Hassan Raza</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">CAF Student • Lahore</p>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
              <div className="flex items-center gap-1 text-amber-400 font-bold">
                ★★★★★
              </div>
              <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed">
                &ldquo;The Exam Engine timer and auto-graded writing feedback are exact replicas of the British Council Aptis setup. Highly recommended for every ICAP student.&rdquo;
              </p>
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                <h4 className="font-bold text-slate-900 dark:text-white text-sm">Zainab Fatima</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">CAF Student • Karachi</p>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
              <div className="flex items-center gap-1 text-amber-400 font-bold">
                ★★★★★
              </div>
              <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed">
                &ldquo;Practicing Reading text cohesion and logging tricky rules in the ECS Practice Centre Mistake Notebook helped me fix recurring prepositions before my mock tests.&rdquo;
              </p>
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                <h4 className="font-bold text-slate-900 dark:text-white text-sm">Usman Tariq</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">PRC / CAF • Islamabad</p>
              </div>
            </div>
          </div>
        </section>

        {/* 8. FREQUENTLY ASKED QUESTIONS (ACCORDION) */}
        <section id="faq-section" className="max-w-4xl mx-auto space-y-6 scroll-mt-24">
          <div className="text-center space-y-3">
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-500/10 px-3.5 py-1.5 rounded-full border border-indigo-200 dark:border-indigo-500/20">
              Got Questions?
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="space-y-4">
            <details className="group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex justify-between items-center font-bold text-slate-900 dark:text-white text-base cursor-pointer">
                <span>What is Engi and how does it help ICAP CA students?</span>
                <ChevronDown className="w-5 h-5 text-indigo-600 dark:text-indigo-400 group-open:rotate-180 transition-transform duration-200" />
              </summary>
              <p className="text-slate-600 dark:text-slate-300 text-sm mt-3 leading-relaxed">
                Engi is a focused practice environment built for Pakistani Chartered Accountancy (ICAP) students preparing for the English Communication Skills (ECS) assessment. It covers Core Grammar and Vocabulary, Reading Parts 1–4, Writing Parts 1–4, and Zero Foundation Roman Urdu bridges.
              </p>
            </details>

            <details className="group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex justify-between items-center font-bold text-slate-900 dark:text-white text-base cursor-pointer">
                <span>Is Engi free? Do I need a Gemini API Key?</span>
                <ChevronDown className="w-5 h-5 text-indigo-600 dark:text-indigo-400 group-open:rotate-180 transition-transform duration-200" />
              </summary>
              <p className="text-slate-600 dark:text-slate-300 text-sm mt-3 leading-relaxed">
                Yes, Engi is free and works locally in your browser. All curated ECS drills, Zero Foundation lessons, flashcards, and timed 110-minute exams work offline without any API key. If you want optional AI writing feedback or custom question generation, you can add your own Google Gemini API key in Settings (stored in browser localStorage and routed through Engi&apos;s server proxy at /api/gemini).
              </p>
            </details>

            <details className="group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex justify-between items-center font-bold text-slate-900 dark:text-white text-base cursor-pointer">
                <span>How does the Zero Foundation module work?</span>
                <ChevronDown className="w-5 h-5 text-indigo-600 dark:text-indigo-400 group-open:rotate-180 transition-transform duration-200" />
              </summary>
              <p className="text-slate-600 dark:text-slate-300 text-sm mt-3 leading-relaxed">
                The Zero Foundation space helps beginners translate daily Roman Urdu thoughts (e.g. &ldquo;Aapka kia khayal hai?&rdquo;) into polished office English, fixes local Pakistani grammar mistakes, and provides flashcards with audio TTS pronunciation.
              </p>
            </details>

            <details className="group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex justify-between items-center font-bold text-slate-900 dark:text-white text-base cursor-pointer">
                <span>What is the structure of the ICAP ECS assessment?</span>
                <ChevronDown className="w-5 h-5 text-indigo-600 dark:text-indigo-400 group-open:rotate-180 transition-transform duration-200" />
              </summary>
              <p className="text-slate-600 dark:text-slate-300 text-sm mt-3 leading-relaxed">
                The official 110-minute ICAP ECS exam comprises Core (25 minutes: 25 Grammar 3-option MCQs and 25 Vocabulary items), Reading (35 minutes across Parts 1–4 including sentence comprehension, two 6-sentence ordering tasks, 4-person opinion matching, and long-text heading matching), and Writing (50 minutes across word-level, short-text, three 30–40 word answers, and paired informal/formal emails).
              </p>
            </details>
          </div>
        </section>

      </main>

      {/* FLOATING QUICK NAVIGATION DOCK */}
      <aside 
        aria-label="Quick Navigation Dock" 
        id="quickNavDock"
        className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 bg-slate-900/95 dark:bg-[#090d16]/95 text-white backdrop-blur-2xl border border-indigo-500/40 shadow-2xl shadow-indigo-500/20 rounded-full px-3 py-1.5 sm:px-4 sm:py-2 flex items-center gap-1 sm:gap-2 text-xs transition-all duration-300 max-w-[95vw] overflow-x-auto [scrollbar-width:none]"
      >
        <div className="flex items-center gap-1.5 shrink-0 pr-2 border-r border-slate-800">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
          <span className="text-[10px] font-black uppercase tracking-widest text-indigo-400 hidden sm:inline">Nav</span>
        </div>

        <a 
          href="#mini-practice"
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-full hover:bg-indigo-500/20 transition-all shrink-0 font-bold text-slate-200 hover:text-white"
          title="Jump to Mini Practice"
        >
          <span>⚡</span>
          <span className="hidden md:inline">Practice</span>
        </a>

        <a 
          href="#hubs-section"
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-full hover:bg-indigo-500/20 transition-all shrink-0 font-bold text-indigo-300 hover:text-white"
          title="Jump to Workspaces"
        >
          <span>📚</span>
          <span>Workspaces</span>
        </a>

        <a 
          href="#roadmap-section"
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-full hover:bg-purple-500/20 transition-all shrink-0 font-bold text-purple-300 hover:text-white"
          title="Jump to Roadmap"
        >
          <span>🚀</span>
          <span>Roadmap</span>
        </a>

        <a 
          href="#faq-section"
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-full hover:bg-emerald-500/20 transition-all shrink-0 font-bold text-emerald-300 hover:text-white"
          title="Jump to FAQ"
        >
          <span>❓</span>
          <span>FAQ</span>
        </a>

        <div className="h-3 w-px bg-slate-800 shrink-0"></div>

        <button 
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="p-1.5 rounded-full bg-slate-800/80 hover:bg-indigo-600 transition-all shrink-0 text-slate-300 hover:text-white cursor-pointer shadow-xs"
          title="Scroll Back to Top"
        >
          <ArrowUp className="w-3.5 h-3.5" />
        </button>
      </aside>

      {/* GLOBAL FOOTER */}
      <footer className="bg-slate-900 dark:bg-slate-950 border-t border-slate-800 pt-12 pb-8 mt-auto relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="text-slate-400 text-sm text-center md:text-left">
            <p className="font-medium text-slate-300">Developed & Designed with excellence by Waleed Tanveer</p>
            <p className="mt-1 text-slate-500 text-xs">Engi ICAP CA Learning Initiative</p>
          </div>
          <div className="flex flex-wrap justify-center gap-6 text-sm font-medium">
            <Link href="/" className="text-slate-400 hover:text-white transition-colors">Home</Link>
            <a href="/zero-foundation.html" className="text-emerald-400 hover:text-emerald-300 font-bold transition-colors">Zero Foundation</a>
            <a href="/practice-centre.html" className="text-slate-400 hover:text-white transition-colors">ECS Practice Centre</a>
            <a href="/exam.html" className="text-slate-400 hover:text-white transition-colors">Exam Engine</a>
            <a href="/writing-lab.html" className="text-slate-400 hover:text-white transition-colors">Writing Lab</a>
            <a href="/free-resources.html" className="text-amber-400 hover:text-amber-300 font-bold transition-colors">Free Resources</a>
            <a href="/dashboard.html" className="text-slate-400 hover:text-white transition-colors">Student Dashboard</a>
          </div>
        </div>
      </footer>

      {/* BANNER LIGHTBOX MODAL */}
      {lightboxOpen && (
        <div 
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-slate-950/85 backdrop-blur-xl animate-in fade-in duration-200"
          onClick={() => setLightboxOpen(false)}
        >
          <div 
            className="relative max-w-6xl w-full max-h-[90vh] flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button 
              onClick={() => setLightboxOpen(false)} 
              aria-label="Close Lightbox"
              className="absolute -top-12 right-0 sm:right-2 p-2 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 rounded-full transition-all cursor-pointer shadow-lg"
            >
              <X className="w-6 h-6" />
            </button>

            <div className="rounded-3xl overflow-hidden border border-indigo-500/40 shadow-2xl shadow-indigo-500/20 bg-slate-900/90 max-h-[80vh] flex items-center justify-center p-1">
              <Image 
                src="/banner-image.png" 
                alt="Engi High Resolution Platform Banner"
                width={1400}
                height={800}
                referrerPolicy="no-referrer"
                className="max-h-[78vh] w-auto object-contain rounded-2xl"
              />
            </div>

            <div className="mt-4 text-center">
              <p className="text-white font-bold text-sm sm:text-base">Engi - Master Business English & Exam Communication</p>
              <p className="text-xs text-slate-400 mt-1">ICAP CA English Learning & Audit Communication Ecosystem</p>
            </div>
          </div>
        </div>
      )}

      {/* SETTINGS / API KEY MODAL */}
      {settingsOpen && (
        <div 
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200"
          onClick={() => setSettingsOpen(false)}
        >
          <div 
            className="bg-white dark:bg-[#0c1220] rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-lg w-full p-6 sm:p-8 transform transition-all relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-6 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Settings className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                  Account & System Settings
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Manage student credentials, voice preference, and Gemini API configuration
                </p>
              </div>
              <button 
                onClick={() => setSettingsOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSettings} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Student Full Name
                </label>
                <input 
                  type="text" 
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="e.g. Ali Ahmed" 
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm font-medium text-slate-900 dark:text-white bg-slate-50 dark:bg-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                  Voice Reader Gender
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className={`flex items-center gap-2.5 p-3 rounded-xl border cursor-pointer font-bold text-sm transition-all ${
                    voiceGender === 'male' 
                      ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300' 
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                  }`}>
                    <input 
                      type="radio" 
                      name="reactVoiceGender" 
                      value="male" 
                      checked={voiceGender === 'male'} 
                      onChange={() => setVoiceGender('male')}
                      className="text-indigo-600"
                    />
                    👨 Male Voice
                  </label>
                  <label className={`flex items-center gap-2.5 p-3 rounded-xl border cursor-pointer font-bold text-sm transition-all ${
                    voiceGender === 'female' 
                      ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300' 
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                  }`}>
                    <input 
                      type="radio" 
                      name="reactVoiceGender" 
                      value="female" 
                      checked={voiceGender === 'female'} 
                      onChange={() => setVoiceGender('female')}
                      className="text-indigo-600"
                    />
                    👩 Female Voice
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Google Gemini API Key
                </label>
                <div className="relative">
                  <input 
                    type={showKey ? 'text' : 'password'}
                    value={geminiKey}
                    onChange={(e) => setGeminiKey(e.target.value)}
                    placeholder="AIzaSy..." 
                    className="w-full px-4 py-3 pr-16 rounded-xl border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm font-mono text-slate-900 dark:text-white bg-slate-50 dark:bg-slate-900"
                  />
                  <button 
                    type="button"
                    onClick={() => setShowKey(!showKey)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs font-semibold px-1 py-1"
                  >
                    {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                  Optional. Curated modules and timed exams work offline without a key. Your key is stored only in browser localStorage and sent via Engi&apos;s <code>/api/gemini</code> proxy when running AI writing feedback or generation.{' '}
                  <a 
                    href="https://aistudio.google.com/app/apikey" 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className="text-indigo-600 dark:text-indigo-400 hover:underline font-semibold inline-flex items-center gap-1"
                  >
                    <span>Get Gemini API Key</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </p>
              </div>

              {saveMessage && (
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  {saveMessage}
                </div>
              )}

              <div className="pt-2 flex gap-3">
                <button 
                  type="submit" 
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-6 rounded-xl transition-all shadow-md text-sm cursor-pointer"
                >
                  Save Settings
                </button>
                <button 
                  type="button"
                  onClick={() => setSettingsOpen(false)}
                  className="px-4 py-3 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold rounded-xl text-sm hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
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
