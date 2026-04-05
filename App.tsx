import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  User, 
  Eye, 
  ArrowRight, 
  ChevronLeft, 
  ChevronRight, 
  Shuffle, 
  RotateCcw,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Clock,
  Check,
  Trophy,
  Info
} from 'lucide-react';
import { Category, VocabItem } from './types';
import { VOCAB_DATA } from './data/vocabulary';
import { audioManager } from './lib/audio';

const CATEGORIES: Category[] = [
  'Nouns', 'Verbs', 'Adjectives', 'Adverbs', 'Prepositions', 'Conjunctions', 'Pronouns', 'Particles'
];

const normalizeLatin = (str: string) => {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
};

export default function App() {
  const [view, setView] = useState<'home' | 'learn' | 'review-mastered' | 'review-unknown'>('home');
  const [activeCategory, setActiveCategory] = useState<Category>('Nouns');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isRevealed, setIsRevealed] = useState(false);
  const [inputs, setInputs] = useState({ gender: '', genitive: '', conjugation: '', declension: '', feminine: '', neuter: '', pp1: '', pp2: '', pp3: '', pp4: '', english: '', case: '' });
  const [fieldStatus, setFieldStatus] = useState<Record<string, 'correct' | 'error' | null>>({});
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error' | null, message: string }>({ type: null, message: '' });
  const [autoAdvanceTimeout, setAutoAdvanceTimeout] = useState<number | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [masteryLevels, setMasteryLevels] = useState<Record<string, 'unknown' | 'hesitant' | 'mastered'>>(() => {
    const saved = localStorage.getItem('latin-vocab-mastery');
    return saved ? JSON.parse(saved) : {};
  });

  // Save mastery to localStorage
  useEffect(() => {
    localStorage.setItem('latin-vocab-mastery', JSON.stringify(masteryLevels));
  }, [masteryLevels]);

  // Filter data by category and view mode
  const filteredData = useMemo(() => {
    let data = VOCAB_DATA;
    
    if (view === 'review-mastered') {
      data = data.filter(item => masteryLevels[item.id] === 'mastered');
    } else if (view === 'review-unknown') {
      data = data.filter(item => masteryLevels[item.id] === 'unknown');
    } else {
      data = data.filter(item => item.category === activeCategory);
    }
    
    return data;
  }, [activeCategory, view, masteryLevels]);

  const currentItem = filteredData[currentIndex];

  // Reset state when category or card changes
  useEffect(() => {
    setIsRevealed(false);
    setInputs({ gender: '', genitive: '', conjugation: '', declension: '', feminine: '', neuter: '', pp1: '', pp2: '', pp3: '', pp4: '', english: '', case: '' });
    setFieldStatus({});
    setFeedback({ type: null, message: '' });
  }, [currentIndex, activeCategory]);

  const handleNext = () => {
    audioManager.playNavigation();
    if (autoAdvanceTimeout) {
      clearTimeout(autoAdvanceTimeout);
      setAutoAdvanceTimeout(null);
    }
    setIsRevealed(false);
    setInputs({ gender: '', genitive: '', conjugation: '', declension: '', feminine: '', neuter: '', pp1: '', pp2: '', pp3: '', pp4: '', english: '', case: '' });
    setFieldStatus({});
    setFeedback({ type: null, message: '' });
    
    if (currentIndex < filteredData.length - 1) {
      setCurrentIndex(prev => prev + 1);
    } else {
      // Wrap around to start
      setCurrentIndex(0);
    }
  };

  const handlePrev = () => {
    audioManager.playNavigation();
    if (autoAdvanceTimeout) {
      clearTimeout(autoAdvanceTimeout);
      setAutoAdvanceTimeout(null);
    }
    setIsRevealed(false);
    setInputs({ gender: '', genitive: '', conjugation: '', declension: '', feminine: '', neuter: '', pp1: '', pp2: '', pp3: '', pp4: '', english: '', case: '' });
    setFieldStatus({});
    setFeedback({ type: null, message: '' });

    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
    } else {
      // Wrap around to end
      setCurrentIndex(filteredData.length - 1);
    }
  };

  const handleProgressBarClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (filteredData.length === 0) return;
    audioManager.playClick();
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = x / rect.width;
    const newIndex = Math.floor(percentage * filteredData.length);
    const clampedIndex = Math.max(0, Math.min(newIndex, filteredData.length - 1));
    setCurrentIndex(clampedIndex);
  };

  const handleShuffle = () => {
    audioManager.playClick();
    if (autoAdvanceTimeout) {
      clearTimeout(autoAdvanceTimeout);
      setAutoAdvanceTimeout(null);
    }
    setIsRevealed(false);
    setInputs({ gender: '', genitive: '', conjugation: '', declension: '', feminine: '', neuter: '', pp1: '', pp2: '', pp3: '', pp4: '', english: '', case: '' });
    setFieldStatus({});
    setFeedback({ type: null, message: '' });
    // Simple shuffle for demo
    setCurrentIndex(Math.floor(Math.random() * filteredData.length));
  };

  const handleMasteryUpdate = (level: 'unknown' | 'hesitant' | 'mastered') => {
    if (!currentItem) return;
    
    const isUnselecting = masteryLevels[currentItem.id] === level;
    
    if (level === 'mastered' && !isUnselecting) {
      audioManager.playSuccess();
    } else {
      audioManager.playClick();
    }

    setMasteryLevels(prev => {
      const newLevels = { ...prev };
      if (isUnselecting) {
        delete newLevels[currentItem.id];
      } else {
        newLevels[currentItem.id] = level;
      }
      return newLevels;
    });
    
    // Only auto-advance if we are SELECTING 'mastered'
    if (level === 'mastered' && !isUnselecting) {
      setFeedback({ type: 'success', message: 'Mastered! Moving to next...' });
      setTimeout(handleNext, 1000);
    }
  };

  const handleResetMastery = () => {
    audioManager.playClick();
    setMasteryLevels({});
    localStorage.removeItem('latin-vocab-mastery');
    setShowResetConfirm(false);
    setFeedback({ type: 'success', message: 'All mastery progress reset!' });
    setTimeout(() => setFeedback({ type: null, message: '' }), 3000);
  };

  const handleCheckAnswer = () => {
    if (!currentItem) return;

    if (autoAdvanceTimeout) {
      clearTimeout(autoAdvanceTimeout);
      setAutoAdvanceTimeout(null);
    }

    let isCorrect = true;
    const newStatus: Record<string, 'correct' | 'error' | null> = {};

    if (activeCategory === 'Nouns') {
      const correctGender = normalizeLatin(currentItem.properties.gender || '');
      const correctGenitive = normalizeLatin(currentItem.properties.genitive || '');
      const userGender = normalizeLatin(inputs.gender);
      const userGenitive = normalizeLatin(inputs.genitive);

      const isGenderCorrect = 
        userGender === correctGender || 
        (correctGender === 'feminine' && userGender === 'f') ||
        (correctGender === 'masculine' && userGender === 'm');

      if (isGenderCorrect) {
        newStatus.gender = 'correct';
      } else {
        newStatus.gender = 'error';
        isCorrect = false;
      }

      if (userGenitive === correctGenitive) {
        newStatus.genitive = 'correct';
      } else {
        newStatus.genitive = 'error';
        isCorrect = false;
      }
    } else if (activeCategory === 'Verbs') {
      const parts = currentItem.properties.principalParts?.split(',').map(p => normalizeLatin(p)) || [];
      const userParts = [inputs.pp1, inputs.pp2, inputs.pp3, inputs.pp4].map(p => normalizeLatin(p));
      const correctConjugation = normalizeLatin(currentItem.properties.conjugation || '');
      const userConjugation = normalizeLatin(inputs.conjugation);

      const isConjugationCorrect = 
        userConjugation === correctConjugation ||
        (correctConjugation === '1st' && (userConjugation === '1' || userConjugation === 'first')) ||
        (correctConjugation === '2nd' && (userConjugation === '2' || userConjugation === 'second')) ||
        (correctConjugation === '3rd' && (userConjugation === '3' || userConjugation === 'third')) ||
        (correctConjugation === '4th' && (userConjugation === '4' || userConjugation === 'fourth')) ||
        (correctConjugation === 'irregular' && userConjugation === 'irr');

      if (isConjugationCorrect) {
        newStatus.conjugation = 'correct';
      } else {
        newStatus.conjugation = 'error';
        isCorrect = false;
      }

      userParts.forEach((up, i) => {
        const fieldKey = `pp${i + 1}`;
        if (parts[i] && up === parts[i]) {
          newStatus[fieldKey] = 'correct';
        } else {
          newStatus[fieldKey] = 'error';
          isCorrect = false;
        }
      });
    } else if (activeCategory === 'Adjectives') {
      const correctFeminine = normalizeLatin(currentItem.properties.feminine || '');
      const userFeminine = normalizeLatin(inputs.feminine);
      const correctNeuter = normalizeLatin(currentItem.properties.neuter || '');
      const userNeuter = normalizeLatin(inputs.neuter);

      if (userFeminine === correctFeminine) {
        newStatus.feminine = 'correct';
      } else {
        newStatus.feminine = 'error';
        isCorrect = false;
      }

      if (userNeuter === correctNeuter) {
        newStatus.neuter = 'correct';
      } else {
        newStatus.neuter = 'error';
        isCorrect = false;
      }
    } else if (activeCategory === 'Prepositions') {
      const correctCase = normalizeLatin(currentItem.properties.case || '');
      const userCase = normalizeLatin(inputs.case);
      
      const isCaseCorrect = 
        userCase === correctCase ||
        (correctCase === 'accusative' && userCase === 'acc') ||
        (correctCase === 'ablative' && userCase === 'abl');

      if (isCaseCorrect) {
        newStatus.case = 'correct';
      } else {
        newStatus.case = 'error';
        isCorrect = false;
      }
    } else {
      // Generic check for other categories
      if (normalizeLatin(inputs.english) === normalizeLatin(currentItem.english)) {
        newStatus.english = 'correct';
      } else {
        newStatus.english = 'error';
        isCorrect = false;
      }
    }

    setFieldStatus(newStatus);

    if (isCorrect) {
      audioManager.playSuccess();
      setFeedback({ type: 'success', message: 'Correct! Well done.' });
      setIsRevealed(true);
      // Auto-advance after a short delay
      const timeout = window.setTimeout(() => {
        handleNext();
      }, 1500);
      setAutoAdvanceTimeout(timeout);
    } else {
      audioManager.playError();
      setFeedback({ type: 'error', message: 'Not quite. Try again or flip the card.' });
    }
  };

  const handleFlip = () => {
    audioManager.playFlip();
    setIsRevealed(prev => !prev);
  };

  const handleReveal = () => {
    audioManager.playClick();
    if (currentItem) {
      const parts = currentItem.properties.principalParts?.split(',').map(p => p.trim()) || [];
      setInputs({
        gender: currentItem.properties.gender || '',
        genitive: currentItem.properties.genitive || '',
        conjugation: currentItem.properties.conjugation || '',
        declension: currentItem.properties.declension || '',
        feminine: currentItem.properties.feminine || '',
        neuter: currentItem.properties.neuter || '',
        pp1: parts[0] || '',
        pp2: parts[1] || '',
        pp3: parts[2] || '',
        pp4: parts[3] || '',
        english: currentItem.english,
        case: currentItem.properties.case || ''
      });
      setFieldStatus({});
    }
  };

  const getInputClass = (field: string) => {
    const status = fieldStatus[field];
    const base = "w-full bg-surface-container-lowest rounded-full px-8 border-2 transition-all outline-none placeholder:text-on-surface-variant/30";
    if (status === 'correct') return `${base} border-green-500 ring-2 ring-green-100`;
    if (status === 'error') return `${base} border-red-500 ring-2 ring-red-100`;
    return `${base} border-transparent focus:ring-2 focus:ring-primary`;
  };

  const masteredCount = Object.values(masteryLevels).filter(l => l === 'mastered').length;
  const unknownCount = Object.values(masteryLevels).filter(l => l === 'unknown').length;
  const totalCount = VOCAB_DATA.length;

  return (
    <AnimatePresence mode="wait">
      {view === 'home' ? (
        <motion.div
          key="home"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3, ease: "easeInOut" }}
          className="h-screen flex flex-col overflow-hidden bg-surface-container-lowest"
        >
        <main className="flex-1 flex flex-col items-center justify-center px-6 max-w-5xl mx-auto w-full">
          <div className="w-full flex flex-col items-center text-center gap-12">
            <div className="flex flex-col gap-4">
              <h1 className="font-serif italic text-6xl md:text-8xl font-bold text-primary-dim tracking-tight">Latin 7 Vocab</h1>
              <p className="font-sans text-on-surface-variant text-lg mx-auto whitespace-nowrap">
                Master your vocabulary with precision and scholarly discipline.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 w-full items-center">
              {/* Mastered (Left) */}
              <button 
                onClick={() => {
                  audioManager.playClick();
                  setCurrentIndex(0);
                  setView('review-mastered');
                }}
                disabled={masteredCount === 0}
                className="group relative flex flex-col items-center gap-6 p-8 rounded-[2.5rem] bg-surface-container-low border-2 border-outline-variant hover:border-primary hover:bg-surface-container transition-all duration-500 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed order-2 md:order-1"
              >
                <div className="w-16 h-16 rounded-full bg-green-50 flex items-center justify-center text-green-600 group-hover:scale-110 transition-transform duration-500">
                  <Trophy size={32} />
                </div>
                <div className="flex flex-col gap-2">
                  <h2 className="font-serif text-2xl font-bold text-on-surface">Mastered</h2>
                  <p className="text-xs text-on-surface-variant">{masteredCount} items mastered</p>
                </div>
              </button>

              {/* Learn (Middle - Bigger) */}
              <button 
                onClick={() => {
                  audioManager.playClick();
                  setCurrentIndex(0);
                  setView('learn');
                }}
                className="group relative flex flex-col items-center gap-8 p-12 rounded-[3rem] bg-surface-container-low border-2 border-primary/30 shadow-xl md:scale-110 z-10 hover:border-primary hover:bg-surface-container transition-all duration-500 active:scale-[1.05] order-1 md:order-2"
              >
                <div className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center text-primary group-hover:scale-110 transition-transform duration-500">
                  <Eye size={48} />
                </div>
                <div className="flex flex-col gap-3">
                  <h2 className="font-serif text-4xl font-bold text-on-surface">Learn</h2>
                  <p className="text-base text-on-surface-variant">Study by category</p>
                </div>
              </button>

              {/* Don't Know (Right) */}
              <button 
                onClick={() => {
                  audioManager.playClick();
                  setCurrentIndex(0);
                  setView('review-unknown');
                }}
                disabled={unknownCount === 0}
                className="group relative flex flex-col items-center gap-6 p-8 rounded-[2.5rem] bg-surface-container-low border-2 border-outline-variant hover:border-primary hover:bg-surface-container transition-all duration-500 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed order-3"
              >
                <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center text-red-600 group-hover:scale-110 transition-transform duration-500">
                  <HelpCircle size={32} />
                </div>
                <div className="flex flex-col gap-2">
                  <h2 className="font-serif text-2xl font-bold text-on-surface">Don't Know</h2>
                  <p className="text-xs text-on-surface-variant">{unknownCount} items in pile</p>
                </div>
              </button>
            </div>

            <div className="flex flex-col items-center gap-2">
              <div className="w-64 h-3 bg-surface-container rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${(masteredCount / totalCount) * 100}%` }}
                  className="h-full bg-primary rounded-full shadow-[0_0_10px_rgba(var(--primary-rgb),0.5)]"
                />
              </div>
              <span className="text-xs font-sans font-bold text-on-surface-variant uppercase tracking-widest">
                Overall Mastery: {Math.round((masteredCount / totalCount) * 100)}%
              </span>
            </div>
          </div>
        </main>
        </motion.div>
      ) : (
        <motion.div
          key="main"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3, ease: "easeInOut" }}
          className="h-screen flex flex-col overflow-hidden"
        >
      {/* Top Navigation Bar */}
      <header className="fixed top-0 left-0 right-0 z-50 glass h-16 px-6 md:px-12 flex items-center justify-between max-w-[1440px] mx-auto">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => {
              audioManager.playClick();
              setView('home');
            }}
            className="p-2 rounded-full hover:bg-surface-container text-on-surface-variant transition-colors"
            title="Go Home"
          >
            <ChevronLeft size={24} />
          </button>
          <span className="font-serif italic text-2xl font-bold text-primary-dim hidden sm:block">
            {view === 'review-mastered' ? 'Mastery Review' : 
             view === 'review-unknown' ? "Don't Know Pile" :
             'Latin 7 Vocab'}
          </span>
        </div>
        
        {view === 'learn' && (
          <nav className="flex items-center gap-4 md:gap-8 overflow-x-auto no-scrollbar max-w-full px-4 py-2">
            {CATEGORIES.map(cat => (
              <button
                key={cat}
                onClick={() => {
                  audioManager.playClick();
                  setIsRevealed(false);
                  setInputs({ gender: '', genitive: '', conjugation: '', declension: '', feminine: '', neuter: '', pp1: '', pp2: '', pp3: '', pp4: '', english: '', case: '' });
                  setFieldStatus({});
                  setFeedback({ type: null, message: '' });
                  setActiveCategory(cat);
                  setCurrentIndex(0);
                }}
                className={`font-sans text-sm transition-all duration-300 py-1 px-2 relative whitespace-nowrap ${
                  activeCategory === cat 
                    ? 'text-on-surface font-bold' 
                    : 'text-on-surface-variant font-medium hover:text-on-surface'
                }`}
              >
                {cat}
                {activeCategory === cat && (
                  <motion.div 
                    layoutId="activeTab"
                    className="absolute -bottom-1 left-0 right-0 h-0.5 bg-on-surface"
                  />
                )}
              </button>
            ))}
          </nav>
        )}

        <div className="flex items-center gap-4">
          <button 
            onClick={() => {
              audioManager.playClick();
              setShowResetConfirm(true);
            }}
            className="p-2 rounded-full hover:bg-surface-container text-on-surface-variant transition-colors group relative"
            title="Reset All Progress"
          >
            <RotateCcw size={20} className="group-hover:rotate-[-45deg] transition-transform" />
            <span className="absolute top-full right-0 mt-2 hidden group-hover:block bg-on-surface text-surface px-2 py-1 rounded text-[10px] whitespace-nowrap z-50">Reset Progress</span>
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 pt-16 pb-20 max-w-7xl mx-auto w-full overflow-hidden">
        {filteredData.length > 0 ? (
          <div className="w-full max-w-4xl flex flex-col items-center justify-center h-full gap-y-4 md:gap-y-6">
            
            {/* Flashcard */}
            <div className="w-full max-w-4xl perspective-1000 h-[35vh] min-h-[280px] max-h-[420px] mb-4">
            <motion.div 
              key={`${activeCategory}-${currentIndex}`}
              initial={{ rotateY: 0 }}
              animate={{ rotateY: isRevealed ? 180 : 0 }}
              transition={{ duration: 0.6, type: 'spring', stiffness: 260, damping: 20 }}
              onClick={handleFlip}
              className="relative w-full h-full preserve-3d cursor-pointer group"
            >
              {/* Front Face (Latin) */}
              <div className="absolute inset-0 w-full h-full backface-hidden bg-surface-container-lowest rounded-xl p-6 md:p-10 flex flex-col items-center justify-center text-center shadow-soft border border-outline-variant hover:-translate-y-1 transition-transform duration-300">
                {masteryLevels[currentItem?.id || ''] && (
                  <div className={`absolute top-4 right-4 p-2 rounded-full ${
                    masteryLevels[currentItem?.id || ''] === 'mastered' ? 'bg-green-100 text-green-700' :
                    masteryLevels[currentItem?.id || ''] === 'hesitant' ? 'bg-amber-100 text-amber-700' :
                    'bg-red-100 text-red-700'
                  }`}>
                    {masteryLevels[currentItem?.id || ''] === 'mastered' ? <Trophy size={14} /> :
                     masteryLevels[currentItem?.id || ''] === 'hesitant' ? <Clock size={14} /> :
                     <HelpCircle size={14} />}
                  </div>
                )}
                <span className="text-[10px] font-sans uppercase tracking-[0.2em] text-on-surface-variant/60 mb-3">Latin Term</span>
                <h1 className="font-serif text-4xl md:text-6xl leading-tight font-medium text-primary-dim mb-6 tracking-tight">
                  {currentItem?.latin}
                </h1>
                <div className="bg-surface-container px-6 py-2 rounded-full text-on-surface-variant font-medium flex items-center gap-2 group-hover:bg-primary group-hover:text-white transition-colors duration-300">
                  <Eye size={16} />
                  <span className="text-xs">Click to Flip</span>
                </div>
              </div>

              {/* Back Face (English) */}
              <div className="absolute inset-0 w-full h-full backface-hidden bg-surface-container-lowest rounded-xl p-6 md:p-10 flex flex-col items-center justify-center text-center shadow-soft border border-outline-variant rotate-y-180">
                {masteryLevels[currentItem?.id || ''] && (
                  <div className={`absolute top-4 right-4 p-2 rounded-full ${
                    masteryLevels[currentItem?.id || ''] === 'mastered' ? 'bg-green-100 text-green-700' :
                    masteryLevels[currentItem?.id || ''] === 'hesitant' ? 'bg-amber-100 text-amber-700' :
                    'bg-red-100 text-red-700'
                  }`}>
                    {masteryLevels[currentItem?.id || ''] === 'mastered' ? <Trophy size={14} /> :
                     masteryLevels[currentItem?.id || ''] === 'hesitant' ? <Clock size={14} /> :
                     <HelpCircle size={14} />}
                  </div>
                )}
                <span className="text-[10px] font-sans uppercase tracking-[0.2em] text-on-surface-variant/60 mb-3">English Meaning</span>
                <p className="font-serif italic text-3xl md:text-4xl text-primary mb-4">{currentItem?.english}</p>
                {activeCategory === 'Verbs' && currentItem?.properties.principalParts && (
                  <div className="flex flex-col items-center gap-2">
                    <span className="text-[10px] font-sans font-bold uppercase tracking-[0.2em] text-on-surface-variant/40">Principal Parts</span>
                    <p className="text-lg font-sans text-on-surface-variant font-medium">
                      {currentItem.properties.principalParts}
                    </p>
                  </div>
                )}
                {activeCategory === 'Adjectives' && (
                  <div className="flex flex-col items-center gap-2">
                    <span className="text-[10px] font-sans font-bold uppercase tracking-[0.2em] text-on-surface-variant/40">Nominative Forms</span>
                    <p className="text-lg font-sans text-on-surface-variant font-medium italic">
                      {currentItem.latin}, {currentItem.properties.feminine}, {currentItem.properties.neuter}
                    </p>
                  </div>
                )}
                {activeCategory === 'Pronouns' && currentItem?.properties.type && (
                  <div className="flex flex-col items-center gap-2">
                    <span className="text-[10px] font-sans font-bold uppercase tracking-[0.2em] text-on-surface-variant/40">Type</span>
                    <p className="text-lg font-sans text-on-surface-variant font-medium">
                      {currentItem.properties.type}
                    </p>
                  </div>
                )}
                {currentItem?.notes && (
                  <div className="mt-4 p-3 bg-primary/5 rounded-lg border border-primary/10 max-w-[80%]">
                    <div className="flex items-center gap-2 mb-1 justify-center">
                      <Info size={12} className="text-primary" />
                      <span className="text-[10px] font-sans font-bold uppercase tracking-wider text-primary/60">Helpful Note</span>
                    </div>
                    <p className="text-xs text-on-surface-variant leading-relaxed italic">
                      {currentItem.notes}
                    </p>
                  </div>
                )}
                <div className="mt-6 bg-surface-container px-6 py-2 rounded-full text-on-surface-variant/60 text-[10px] font-medium">
                  Click to Flip Back
                </div>
              </div>
            </motion.div>
          </div>

          {/* Inputs Area */}
          <div className="w-full space-y-2">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {activeCategory === 'Nouns' && (
                <>
                  <div className="flex flex-col gap-2">
                    <label className="font-sans font-bold text-[11px] text-on-surface-variant px-4 uppercase tracking-wider">Gender</label>
                    <input 
                      type="text"
                      value={inputs.gender}
                      onChange={(e) => setInputs({ ...inputs, gender: e.target.value })}
                      placeholder="Type here..."
                      className={`${getInputClass('gender')} h-[56px]`}
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="font-sans font-bold text-[11px] text-on-surface-variant px-4 uppercase tracking-wider">Genitive</label>
                    <input 
                      type="text"
                      value={inputs.genitive}
                      onChange={(e) => setInputs({ ...inputs, genitive: e.target.value })}
                      placeholder="Type here..."
                      className={`${getInputClass('genitive')} h-[56px]`}
                    />
                  </div>
                </>
              )}

              {activeCategory === 'Verbs' && (
                <div className="col-span-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                  <div className="flex flex-col gap-2">
                    <label className="font-sans font-bold text-[10px] text-on-surface-variant px-3 uppercase tracking-wider">Conjugation</label>
                    <input 
                      type="text"
                      value={inputs.conjugation}
                      onChange={(e) => setInputs({ ...inputs, conjugation: e.target.value })}
                      placeholder="Type here..."
                      className={`${getInputClass('conjugation')} h-[48px] px-4 text-sm`}
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="font-sans font-bold text-[10px] text-on-surface-variant px-3 uppercase tracking-wider">1st Part</label>
                    <input 
                      type="text"
                      value={inputs.pp1}
                      onChange={(e) => setInputs({ ...inputs, pp1: e.target.value })}
                      placeholder="Type here..."
                      className={`${getInputClass('pp1')} h-[48px] px-4 text-sm`}
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="font-sans font-bold text-[10px] text-on-surface-variant px-3 uppercase tracking-wider">2nd Part</label>
                    <input 
                      type="text"
                      value={inputs.pp2}
                      onChange={(e) => setInputs({ ...inputs, pp2: e.target.value })}
                      placeholder="Type here..."
                      className={`${getInputClass('pp2')} h-[48px] px-4 text-sm`}
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="font-sans font-bold text-[10px] text-on-surface-variant px-3 uppercase tracking-wider">3rd Part</label>
                    <input 
                      type="text"
                      value={inputs.pp3}
                      onChange={(e) => setInputs({ ...inputs, pp3: e.target.value })}
                      placeholder="Type here..."
                      className={`${getInputClass('pp3')} h-[48px] px-4 text-sm`}
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="font-sans font-bold text-[10px] text-on-surface-variant px-3 uppercase tracking-wider">4th Part</label>
                    <input 
                      type="text"
                      value={inputs.pp4}
                      onChange={(e) => setInputs({ ...inputs, pp4: e.target.value })}
                      placeholder="Type here..."
                      className={`${getInputClass('pp4')} h-[48px] px-4 text-sm`}
                    />
                  </div>
                </div>
              )}

              {activeCategory === 'Adjectives' && (
                <div className="col-span-full grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-2">
                    <label className="font-sans font-bold text-[11px] text-on-surface-variant px-4 uppercase tracking-wider">Feminine</label>
                    <input 
                      type="text"
                      value={inputs.feminine}
                      onChange={(e) => setInputs({ ...inputs, feminine: e.target.value })}
                      placeholder="Type here..."
                      className={`${getInputClass('feminine')} h-[56px]`}
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="font-sans font-bold text-[11px] text-on-surface-variant px-4 uppercase tracking-wider">Neuter</label>
                    <input 
                      type="text"
                      value={inputs.neuter}
                      onChange={(e) => setInputs({ ...inputs, neuter: e.target.value })}
                      placeholder="Type here..."
                      className={`${getInputClass('neuter')} h-[56px]`}
                    />
                  </div>
                </div>
              )}

              {(activeCategory !== 'Nouns' && activeCategory !== 'Verbs' && activeCategory !== 'Adjectives' && activeCategory !== 'Particles' && activeCategory !== 'Pronouns' && activeCategory !== 'Conjunctions' && activeCategory !== 'Prepositions' && activeCategory !== 'Adverbs') && (
                <div className="flex flex-col gap-2 col-span-full">
                  <label className="font-sans font-bold text-[11px] text-on-surface-variant px-4 uppercase tracking-wider">English Meaning</label>
                  <input 
                    type="text"
                    value={inputs.english}
                    onChange={(e) => setInputs({ ...inputs, english: e.target.value })}
                    placeholder="Type here..."
                    className={`${getInputClass('english')} h-[56px]`}
                  />
                </div>
              )}
            </div>

            {/* Feedback Message */}
            <AnimatePresence>
              {feedback.type && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-medium ${
                    feedback.type === 'success' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                  }`}
                >
                  {feedback.type === 'success' ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
                  {feedback.message}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Action Buttons */}
            {activeCategory !== 'Particles' && activeCategory !== 'Pronouns' && activeCategory !== 'Conjunctions' && activeCategory !== 'Adverbs' && activeCategory !== 'Prepositions' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full">
                <button 
                  onClick={handleReveal}
                  className="w-full border-2 border-primary text-primary font-sans font-bold text-base h-[56px] rounded-full hover:bg-primary/5 transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                >
                  <Eye size={20} />
                  <span>Reveal Answers</span>
                </button>
                <button 
                  onClick={handleCheckAnswer}
                  className="w-full bg-primary text-white font-sans font-bold text-base h-[56px] rounded-full shadow-lg hover:shadow-xl hover:bg-primary-dim transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                >
                  <span>Check Answer</span>
                  <ArrowRight size={20} />
                </button>
              </div>
            )}

            {/* Mastery Buttons */}
            <div className="w-full flex flex-col gap-2 mt-2">
              <span className="text-[10px] font-sans font-bold uppercase tracking-[0.2em] text-on-surface-variant/40 text-center">Mastery Level</span>
              <div className="grid grid-cols-3 gap-3 w-full">
                <button 
                  onClick={() => handleMasteryUpdate('unknown')}
                  className={`flex flex-col items-center justify-center gap-1 p-4 rounded-2xl border-2 transition-all active:scale-[0.95] ${
                    masteryLevels[currentItem?.id || ''] === 'unknown' 
                      ? 'bg-red-50 border-red-200 text-red-700' 
                      : 'bg-surface-container-lowest border-outline-variant text-on-surface-variant hover:bg-surface-container'
                  }`}
                >
                  <HelpCircle size={22} />
                  <span className="text-[10px] font-bold uppercase tracking-wider">Don't Know</span>
                </button>
                <button 
                  onClick={() => handleMasteryUpdate('hesitant')}
                  className={`flex flex-col items-center justify-center gap-1 p-4 rounded-2xl border-2 transition-all active:scale-[0.95] ${
                    masteryLevels[currentItem?.id || ''] === 'hesitant' 
                      ? 'bg-amber-50 border-amber-200 text-amber-700' 
                      : 'bg-surface-container-lowest border-outline-variant text-on-surface-variant hover:bg-surface-container'
                  }`}
                >
                  <Clock size={22} />
                  <span className="text-[10px] font-bold uppercase tracking-wider">Hesitant</span>
                </button>
                <button 
                  onClick={() => handleMasteryUpdate('mastered')}
                  className={`flex flex-col items-center justify-center gap-1 p-4 rounded-2xl border-2 transition-all active:scale-[0.95] ${
                    masteryLevels[currentItem?.id || ''] === 'mastered' 
                      ? 'bg-green-50 border-green-200 text-green-700' 
                      : 'bg-surface-container-lowest border-outline-variant text-on-surface-variant hover:bg-surface-container'
                  }`}
                >
                  <Trophy size={22} />
                  <span className="text-[10px] font-bold uppercase tracking-wider">Mastered</span>
                </button>
              </div>
            </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-6 text-center">
            <div className="w-20 h-20 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant/20">
              <Eye size={40} />
            </div>
            <div className="flex flex-col gap-2">
              <h2 className="font-serif text-3xl font-bold text-on-surface">No Items Found</h2>
              <p className="text-on-surface-variant max-w-xs">
                {view === 'review-mastered' 
                  ? "You haven't mastered any items yet. Start learning to build your mastery!" 
                  : view === 'review-unknown'
                  ? "Your 'Don't Know' pile is empty. Great job!"
                  : "No items found in this category."}
              </p>
            </div>
            <button 
              onClick={() => {
                audioManager.playClick();
                setView('home');
              }}
              className="mt-4 px-8 py-3 bg-primary text-white font-sans font-bold rounded-full shadow-lg hover:bg-primary-dim transition-all"
            >
              Back to Home
            </button>
          </div>
        )}
      </main>

      {/* Scholarly Floating Action (SFA) */}
      {filteredData.length > 0 && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-full max-w-fit px-4">
          <div className="glass-dark px-4 md:px-6 py-2 md:py-3 rounded-full flex items-center gap-4 md:gap-6">
            <button 
              onClick={handlePrev}
              disabled={currentIndex === 0}
              className="flex flex-col items-center gap-1 group disabled:opacity-30"
            >
              <ChevronLeft size={20} className="text-on-surface-variant group-hover:text-primary transition-colors" />
              <span className="text-[9px] font-sans font-bold text-on-surface-variant tracking-wider">PREV</span>
            </button>
            
            <div className="h-10 w-px bg-outline-variant" />
            
            <button 
              onClick={handleShuffle}
              className="flex flex-col items-center gap-1 group"
            >
              <Shuffle size={20} className="text-on-surface-variant group-hover:text-primary transition-colors" />
              <span className="text-[9px] font-sans font-bold text-on-surface-variant tracking-wider">SHUFFLE</span>
            </button>
            
            <div className="h-10 w-px bg-outline-variant" />
            
            <div className="flex items-center gap-3 md:gap-5">
              <span className="font-sans font-bold text-sm text-primary whitespace-nowrap">
                {currentIndex + 1} / {filteredData.length}
              </span>
              <div 
                onClick={handleProgressBarClick}
                className="hidden sm:block w-32 h-2 bg-surface-container rounded-full overflow-hidden cursor-pointer hover:bg-surface-container-high transition-colors"
                title="Jump to card"
              >
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${((currentIndex + 1) / filteredData.length) * 100}%` }}
                  className="h-full bg-primary rounded-full"
                />
              </div>
            </div>
            
            <div className="h-10 w-px bg-outline-variant" />
            
            <button 
              onClick={handleNext}
              disabled={currentIndex === filteredData.length - 1}
              className="flex flex-col items-center gap-1 group disabled:opacity-30"
            >
              <ChevronRight size={20} className="text-on-surface-variant group-hover:text-primary transition-colors" />
              <span className="text-[9px] font-sans font-bold text-on-surface-variant tracking-wider">NEXT</span>
            </button>
          </div>
        </div>
      )}

      {/* Reset Confirmation Modal */}
      <AnimatePresence>
        {showResetConfirm && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowResetConfirm(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-sm bg-surface-container-lowest rounded-3xl p-8 shadow-2xl border border-outline-variant"
            >
              <div className="flex flex-col items-center text-center gap-4">
                <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center text-red-600 mb-2">
                  <RotateCcw size={32} />
                </div>
                <h2 className="font-serif text-2xl font-bold text-on-surface">Reset Progress?</h2>
                <p className="font-sans text-on-surface-variant text-sm leading-relaxed">
                  This will permanently clear all your mastery progress (Don't Know, Hesitant, and Mastered) for all categories. This cannot be undone.
                </p>
                <div className="flex flex-col w-full gap-3 mt-4">
                  <button 
                    onClick={handleResetMastery}
                    className="w-full bg-red-600 text-white font-sans font-bold h-12 rounded-full hover:bg-red-700 transition-colors active:scale-[0.98]"
                  >
                    Yes, Reset Everything
                  </button>
                  <button 
                    onClick={() => {
                      audioManager.playClick();
                      setShowResetConfirm(false);
                    }}
                    className="w-full bg-surface-container text-on-surface font-sans font-bold h-12 rounded-full hover:bg-surface-container-high transition-colors active:scale-[0.98]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
