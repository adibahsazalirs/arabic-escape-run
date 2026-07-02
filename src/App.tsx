import React, { useState, useEffect } from 'react';
import { ARABIC_WORDS, GAME_MODULES } from './data/arabicWords';
import { ArabicWord, WordCategory, GameStats, ActivePowerUps, MistakeLog, GameModule, GameState } from './types';
import ArabicRunnerGame from './components/ArabicRunnerGame';
import { toggleMute, playClickSound, playVictorySound, startBGM, stopBGM } from './utils/audio';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Trophy, 
  Play, 
  Pause, 
  RotateCcw, 
  Volume2, 
  VolumeX, 
  BookOpen, 
  Edit2, 
  Check, 
  Heart, 
  Clock, 
  Shield, 
  Zap, 
  Coins, 
  HelpCircle, 
  Sparkles, 
  Book, 
  ArrowRight,
  GraduationCap,
  X,
  Award,
  Settings,
  HelpCircle as InfoIcon
} from 'lucide-react';

export default function App() {
  // Game states
  const [gameState, setGameState] = useState<GameState>('menu');
  const [activeModule, setActiveModule] = useState<GameModule>(GAME_MODULES[0]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  
  // Researcher/Student State
  const [researcherName, setResearcherName] = useState(() => {
    return localStorage.getItem('arabic_escape_researcher') || 'خالد المنصور';
  });
  const [isEditingName, setIsEditingName] = useState(false);
  const [tempName, setTempName] = useState('');

  // Stats & powerups synchronized from game canvas
  const [gameStats, setGameStats] = useState<GameStats>({
    score: 0,
    highScore: parseInt(localStorage.getItem('arabic_escape_high_score') || '0', 10),
    streak: 0,
    multiplier: 1,
    hearts: 3,
    coins: 0,
    distance: 0,
    level: 1
  });

  const [activePowerUps, setActivePowerUps] = useState<ActivePowerUps>({
    shield: false,
    boost: false,
    double: false,
    slow: false,
    shieldDuration: 0,
    boostDuration: 0,
    doubleDuration: 0,
    slowDuration: 0
  });

  // Educational Progress logs
  const [recentMistakes, setRecentMistakes] = useState<MistakeLog[]>([]);
  const [sessionMasteredWordIds, setSessionMasteredWordIds] = useState<string[]>([]);
  const [currentChallengeWord, setCurrentChallengeWord] = useState<ArabicWord | null>(null);
  
  // Modals state
  const [isHandbookOpen, setIsHandbookOpen] = useState(false);
  const [handbookCategoryFilter, setHandbookCategoryFilter] = useState<string>('all');
  const [selectedHandbookWord, setSelectedHandbookWord] = useState<ArabicWord | null>(null);

  // New Modern Arabic UI Modals
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isHowToPlayOpen, setIsHowToPlayOpen] = useState(false);
  const [isHighScoresOpen, setIsHighScoresOpen] = useState(false);
  const [isLevelComplete, setIsLevelComplete] = useState(false);

  // Modern Question Window states
  const [showReactQuiz, setShowReactQuiz] = useState(false);
  const [quizWord, setQuizWord] = useState<ArabicWord | null>(null);
  const [selectedQuizChoice, setSelectedQuizChoice] = useState<string | null>(null);
  const [hasAnsweredQuiz, setHasAnsweredQuiz] = useState(false);
  const [quizTimer, setQuizTimer] = useState(15);
  const [quizFeedback, setQuizFeedback] = useState<{ isCorrect: boolean; text: string } | null>(null);
  const [quizAnswerResult, setQuizAnswerResult] = useState<{ answered: boolean; isCorrect: boolean; id: string } | null>(null);

  // Professor Feedback Generator State (Translated to beautiful Arabic)
  const [professorFeedback, setProfessorFeedback] = useState<string>(
    `"أهلاً بك يا باحث المستقبل. اختر درساً من قائمة المجموعة التعليمية لتبدأ مغامرتك وتختبر ذكاءك اللغوي وسرعتك في الاستنباط."`
  );

  // FYP Task 1 static prototype view toggle
  const [isViewingTask1, setIsViewingTask1] = useState(false);

  // Live Canvas Engine status bars
  const [fps, setFps] = useState(60);
  const [frameCount, setFrameCount] = useState(0);

  // Handle live status indicators
  useEffect(() => {
    let animId: number;
    const updateStats = () => {
      setFrameCount(f => f + Math.floor(Math.random() * 2) + 1);
      setFps(f => {
        const jitter = Math.random() > 0.85 ? (Math.random() > 0.5 ? 1 : -1) : 0;
        return Math.max(58, Math.min(61, f + jitter));
      });
      animId = requestAnimationFrame(updateStats);
    };
    animId = requestAnimationFrame(updateStats);
    return () => cancelAnimationFrame(animId);
  }, []);

  // Sync highscore
  useEffect(() => {
    const saved = parseInt(localStorage.getItem('arabic_escape_high_score') || '0', 10);
    if (saved > gameStats.highScore) {
      setGameStats(s => ({ ...s, highScore: saved }));
    }
  }, []);

  // Listen to messages from the Iframe sandbox for seamless integration
  useEffect(() => {
    const handleMessage = (e: MessageEvent) => {
      if (e.data === 'exit_to_parent') {
        setIsViewingTask1(false);
      } else if (e.data && e.data.type === 'sync_name') {
        setResearcherName(e.data.name);
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  // Save researcher name
  const saveResearcherName = () => {
    if (tempName.trim()) {
      setResearcherName(tempName.trim());
      localStorage.setItem('arabic_escape_researcher', tempName.trim());
    }
    setIsEditingName(false);
  };

  // Mute Handler
  const handleToggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    toggleMute(nextMuted);
  };

  // Event callbacks from the Canvas Game Engine
  const handleGameOver = (finalStats: GameStats) => {
    setIsPlaying(false);
    setGameState('gameover');
    setGameStats(finalStats);

    // Dynamic arabic advice when game ends
    if (finalStats.score < 1000) {
      setProfessorFeedback(
        `"البداية صعبة ولكن المحاولة تبني المجد النظري. ابحث عن علامة التنوين ( ٌ ) لتمييز الأسماء فوراً عن الأفعال."`
      );
    } else if (finalStats.score < 5000) {
      setProfessorFeedback(
        `"تنسيقك اللغوي ممتاز وسرعتك النحوية في تزايد مستمر. راجع كتاب المفردات لتسجيل توالٍ أطول المرة القادمة."`
      );
    } else {
      setProfessorFeedback(
        `"إنجاز مبهر للغاية! لقد أظهرت مهارة علمية متميزة. نقترح الانتقال للمرحلة الثالثة لتحدي الحارس في المفاعل المتقدم."`
      );
    }
  };

  const handleStatsUpdate = (stats: GameStats) => {
    setGameStats(stats);
    // Level Complete Check: If score/distance reaches level completion threshold, trigger level completion overlay!
    if (stats.distance >= 1500 && isPlaying && !isPaused && gameState === 'playing') {
      setIsLevelComplete(true);
      setIsPaused(true);
      playVictorySound();
      stopBGM();
    }
  };

  const handlePowerUpsUpdate = (powerups: ActivePowerUps) => {
    setActivePowerUps(powerups);
  };

  const handleMistake = (word: ArabicWord, selected: WordCategory) => {
    // Add to recent mistakes list (keep max 3)
    const newLog: MistakeLog = {
      id: Math.random().toString(),
      arabic: word.arabic,
      english: word.english,
      category: word.category,
      userSelected: selected,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    };
    
    setRecentMistakes(prev => [newLog, ...prev.slice(0, 2)]);

    // Dynamic feedback from professor based on word category of mistake
    if (word.category === 'ism') {
      setProfessorFeedback(
        `"تنبيه نحوي: الكلمة '${word.arabic}' تعتبر اِسماً لأنها تحتوي على '${word.clue}' كدليل نحوي مباشر."`
      );
    } else if (word.category === "fi'l") {
      setProfessorFeedback(
        `"تنبيه نحوي: الكلمة '${word.arabic}' تدل على حدث مقترن بزمن محدد، مما يجعلها فِعلاً نحوياً أصيلاً."`
      );
    } else if (word.category === 'harf') {
      setProfessorFeedback(
        `"تنبيه نحوي: الكلمة '${word.arabic}' هي حَرْفٌ من حروف المعاني؛ فهي لا تقبل علامات الاسم ولا الفعل وتعمل كربط جلي."`
      );
    }
  };

  const handleCorrectAnswer = (word: ArabicWord) => {
    // Mark word as mastered in this session if not already there
    if (!sessionMasteredWordIds.includes(word.id)) {
      setSessionMasteredWordIds(prev => [...prev, word.id]);
    }

    // Standard encouraging professor comments on streaks
    const currentStreak = gameStats.streak + 1;
    if (currentStreak % 8 === 0) {
      setProfessorFeedback(
        `"دقة مذهلة! لقد حققت ${currentStreak} إجابة صحيحة متتالية بنجاح تام. توازن معرفي مثالي!"`
      );
    } else if (currentStreak === 4) {
      setProfessorFeedback(
        `"ممتاز جداً. أربع إجابات متقنة على التوالي. مضاعف التوالي الخاص بالنقاط فعال ونشط الآن."`
      );
    }
  };

  // Triggers when a target word is encountered on the running tracks
  const handleWordEncountered = (word: ArabicWord) => {
    setCurrentChallengeWord(word);
    
    // Pause the game and trigger the Question window popup for Task 7!
    setIsPaused(true);
    setQuizWord(word);
    setSelectedQuizChoice(null);
    setHasAnsweredQuiz(false);
    setQuizTimer(15);
    setQuizFeedback(null);
    setQuizAnswerResult(null);
    setShowReactQuiz(true);
    startBGM('chase');
  };

  // Start the simulation
  const startGame = (module: GameModule) => {
    setActiveModule(module);
    setGameState('playing');
    setIsPlaying(true);
    setIsPaused(false);
    setIsLevelComplete(false);
    setRecentMistakes([]);
    startBGM('normal');
    
    // Welcome message for active module
    if (module.id === 'mod_1') {
      setProfessorFeedback(`"بدأت المرحلة الأولى: الاسم والفعل. ركّز جهودك على استخراج التنوين وصيغ الأفعال الحركية."`);
    } else if (module.id === 'mod_2') {
      setProfessorFeedback(`"بدأت المرحلة الثانية: الاسم والفعل والحرف. انتبه للحروف القصيرة؛ فهي لا تقبل الـ ولا تاء التأنيث."`);
    } else {
      setProfessorFeedback(`"بدأت المرحلة الثالثة: التحدي اللغوي المتقدم. اختبار السرعة القصوى للضمائر والروابط النحوية المركبة."`);
    }
  };

  // Pause / Resume
  const pauseGame = () => {
    setIsPaused(true);
  };

  const resumeGame = () => {
    setIsPaused(false);
  };

  // Exit current run to main menu
  const exitToMenu = () => {
    setIsPlaying(false);
    setIsPaused(false);
    setIsLevelComplete(false);
    setGameState('menu');
    setCurrentChallengeWord(null);
    stopBGM();
    setProfessorFeedback(`"تم إلغاء المحاكاة وحفظ سجل البيانات الدراسي. اختر درساً جديداً لبدء جولة استكشافية."`);
  };

  // Handle choice selection in the interactive popup
  const handleSelectQuizChoice = (choice: string) => {
    if (hasAnsweredQuiz) return;
    setSelectedQuizChoice(choice);
  };

  // Confirm and evaluate the question popup answer
  const handleConfirmQuizAnswer = () => {
    if (!quizWord || !selectedQuizChoice || hasAnsweredQuiz) return;
    
    const isCorrect = selectedQuizChoice === quizWord.category;
    setHasAnsweredQuiz(true);

    if (isCorrect) {
      setQuizFeedback({
        isCorrect: true,
        text: `أحسنت! إجابة صحيحة ومثالية. الكلمة "${quizWord.arabic}" هي اِسْمٌ/فِعْلٌ/حَرْفٌ تبعاً للقاعدة: ${quizWord.clue}`
      });
    } else {
      setQuizFeedback({
        isCorrect: false,
        text: `إجابة خاطئة! الكلمة هي ${quizWord.category === 'ism' ? 'اسم' : quizWord.category === "fi'l" ? 'فعل' : 'حرف'}. الحارس يقترب منك بشكل سريع الآن!`
      });
    }

    setQuizAnswerResult({
      answered: true,
      isCorrect,
      id: Math.random().toString()
    });
  };

  // Handle countdown timeout
  const handleQuizTimeout = () => {
    if (hasAnsweredQuiz || !quizWord) return;
    setHasAnsweredQuiz(true);
    setQuizFeedback({
      isCorrect: false,
      text: `انتهى الوقت المتبقي! لقد تسارعت خطوات الحارس الحكيم واقترب منك!`
    });
    setQuizAnswerResult({
      answered: true,
      isCorrect: false,
      id: Math.random().toString()
    });
  };

  // Countdown timer effect
  useEffect(() => {
    if (!showReactQuiz || hasAnsweredQuiz || isPaused) return;
    
    const interval = setInterval(() => {
      setQuizTimer((t) => {
        if (t <= 1) {
          clearInterval(interval);
          handleQuizTimeout();
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    
    return () => clearInterval(interval);
  }, [showReactQuiz, hasAnsweredQuiz, isPaused]);

  // Progress calculations
  const totalModuleWords = ARABIC_WORDS.filter(w => activeModule.words.includes(w.id));
  const uniqueMasteredInActiveModule = sessionMasteredWordIds.filter(id => 
    activeModule.words.includes(id)
  ).length;

  const vocabularyProgressPercentage = totalModuleWords.length > 0 
    ? Math.round((uniqueMasteredInActiveModule / totalModuleWords.length) * 100) 
    : 0;

  const levelMasteryPercentage = gameStats.streak > 0 
    ? Math.min(100, Math.round((gameStats.streak / 15) * 100))
    : 0;

  return (
    <div className="w-full min-h-screen bg-[#080504] text-amber-50 flex flex-col items-center justify-center p-0 md:p-4 font-sans select-none direction-rtl" dir="rtl">
      {/* Outer framing centered box with exact Geometric Balance dimensions */}
      <div id="game-frame-root" className="w-full max-w-[1024px] h-auto md:h-[768px] bg-[#0c0806] text-amber-100 overflow-hidden flex flex-col relative border-4 md:border-8 border-[#78350f] shadow-[0_0_50px_rgba(245,158,11,0.2)] rounded-2xl">
        
        {/* --- 1. TOP HEADER PANEL --- */}
        <div id="top-header" className="h-16 border-b border-[#d97706]/40 flex items-center justify-between px-4 md:px-10 bg-[#140e0c]/90">
          <div className="flex items-center gap-3 md:gap-4">
            {/* Geometric Rotated Emblem logo with Islamic style */}
            <div className="w-10 h-10 bg-gradient-to-br from-[#d97706] to-[#78350f] rounded-full flex items-center justify-center border-2 border-[#fbbf24] shadow-[0_0_10px_rgba(245,158,11,0.3)]">
              <span className="text-white font-black font-serif text-lg">✦</span>
            </div>
            <div>
              <h1 className="text-sm md:text-lg font-black tracking-normal text-[#fbbf24] font-serif">مغامرة المفعول به والمفعول لأجله</h1>
              <p className="text-[9px] md:text-[10px] text-amber-600 uppercase font-sans font-bold">المشروع التعليمي النهائي المطور • ٢٠٢٦</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4 md:gap-8 text-left">
            <div className="text-right">
              <p className="text-[9px] md:text-[10px] text-amber-600 font-bold uppercase font-sans">الباحث المستكشف</p>
              <div className="flex items-center gap-1.5 justify-end">
                {isEditingName ? (
                  <div className="flex items-center gap-1 bg-[#1c120e] p-1 border border-amber-500/50 rounded-lg">
                    <input 
                      type="text" 
                      className="text-xs bg-transparent outline-none border-none text-white w-28 text-right px-1 font-sans font-semibold"
                      value={tempName}
                      maxLength={20}
                      onChange={(e) => setTempName(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && saveResearcherName()}
                      autoFocus
                    />
                    <button onClick={saveResearcherName} className="text-emerald-400 hover:text-white p-0.5">
                      <Check size={12} />
                    </button>
                  </div>
                ) : (
                  <>
                    <p className="text-xs md:text-sm font-bold tracking-tight text-white font-sans">
                      {researcherName}
                    </p>
                    <button 
                      onClick={() => { setTempName(researcherName); setIsEditingName(true); }}
                      className="text-amber-600 hover:text-[#fbbf24] cursor-pointer p-0.5"
                      title="تعديل اسم المستكشف"
                    >
                      <Edit2 size={11} />
                    </button>
                  </>
                )}
              </div>
            </div>
            
            <div className="hidden md:block w-px h-10 bg-amber-950"></div>

            {/* FYP TASK 1 PROTO VIEW TOGGLE */}
            <div>
              <button 
                onClick={() => setIsViewingTask1(!isViewingTask1)}
                className={`px-4 py-1.5 text-xs font-sans font-bold tracking-wide rounded-xl transition-all cursor-pointer flex items-center gap-1.5 border ${
                  isViewingTask1 
                    ? 'bg-amber-950/90 border-[#fbbf24] text-[#fbbf24] hover:bg-amber-900/80 hover:text-amber-100 animate-pulse' 
                    : 'bg-emerald-950 border-emerald-500/40 text-emerald-400 hover:bg-emerald-900/60 hover:text-emerald-200'
                }`}
                title="التبديل بين واجهة الويب ونموذج المحاكاة الصرفية"
              >
                <span className={`w-2 h-2 rounded-full ${isViewingTask1 ? 'bg-amber-400' : 'bg-emerald-400'}`}></span>
                {isViewingTask1 ? 'العَوْدَة للرَّئيسية' : 'تَشْغيل النَّموذج الأصْلي'}
              </button>
            </div>

            <div className="hidden md:block w-px h-10 bg-amber-950"></div>
            <div className="hidden sm:block text-right">
              <p className="text-[9px] md:text-[10px] text-amber-600 font-bold uppercase font-sans">الدرس الحالي</p>
              <p className="text-xs md:text-sm font-bold text-[#fbbf24] font-serif truncate max-w-[160px]">
                {activeModule.name.replace("Module ", "المرحلة ")}
              </p>
            </div>
          </div>
        </div>

        {/* --- 2. MAIN FLEX STAGE --- */}
        <div id="main-stage" className="flex-1 flex flex-col md:flex-row overflow-hidden">
          
          {/* --- LEFT SIDEBAR (STATS & RULES) --- */}
          <div id="left-sidebar" className="w-full md:w-64 border-l border-amber-950/50 flex flex-col p-4 md:p-6 gap-4 md:gap-6 bg-[#140e0c]/90 overflow-y-auto">
            
            {/* Stats Monitoring Group */}
            <div className="space-y-3">
              <h2 className="text-[10px] font-bold text-amber-600 uppercase tracking-widest font-sans border-b border-amber-950 pb-1 flex items-center gap-1">
                <span>✦</span> لوحة الإحصائيات
              </h2>
              
              {/* Score Display */}
              <div className="bg-[#1c120e] p-3 border-r-4 border-amber-500 rounded-xl shadow-lg">
                <div className="flex justify-between items-center">
                  <p className="text-[9px] text-amber-600 font-sans font-semibold">مجموع النقاط</p>
                  <Trophy size={11} className="text-amber-500" />
                </div>
                <p className="text-2xl font-mono font-black text-[#fbbf24] tracking-tighter">
                  {gameStats.score.toLocaleString('ar-EG', { minimumIntegerDigits: 6, useGrouping: false })}
                </p>
              </div>

              {/* Multiplier / Streak */}
              <div className="bg-[#1c120e] p-3 border-r-4 border-emerald-500 rounded-xl shadow-lg">
                <div className="flex justify-between items-center">
                  <p className="text-[9px] text-emerald-600 font-sans font-semibold">مضاعف التوالي</p>
                  <Sparkles size={11} className="text-emerald-400" />
                </div>
                <div className="flex items-baseline justify-between mt-0.5">
                  <p className="text-xl font-mono font-black text-emerald-400">
                    x{gameStats.multiplier.toFixed(1)}
                  </p>
                  <p className="text-[10px] font-sans text-amber-700 font-bold">
                    التوالي: {gameStats.streak}
                  </p>
                </div>
              </div>

              {/* Heart Lives & Coins */}
              <div className="grid grid-cols-2 gap-2 mt-2">
                <div className="bg-[#1c120e] p-2 border border-amber-950 flex flex-col items-center justify-center rounded-xl shadow-md">
                  <span className="text-[9px] text-amber-600 font-sans font-bold mb-1">❤️ الحياة</span>
                  <div className="flex gap-0.5">
                    {[1, 2, 3].map((h) => (
                      <Heart 
                        key={h} 
                        size={12} 
                        fill={h <= gameStats.hearts ? '#ef4444' : 'none'} 
                        className={h <= gameStats.hearts ? 'text-rose-500 animate-pulse' : 'text-amber-950'} 
                      />
                    ))}
                  </div>
                </div>
                <div className="bg-[#1c120e] p-2 border border-amber-950 flex flex-col items-center justify-center rounded-xl shadow-md">
                  <span className="text-[9px] text-amber-600 font-sans font-bold mb-1">⭐ النقاط</span>
                  <div className="flex items-center gap-1">
                    <Coins size={11} className="text-[#fbbf24]" />
                    <span className="font-mono text-xs font-bold text-white">{gameStats.coins}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Collected Items Power-up Grid */}
            <div className="space-y-3">
              <h2 className="text-[10px] font-bold text-amber-600 uppercase tracking-widest font-sans border-b border-amber-950 pb-1 flex items-center gap-1">
                <span>✦</span> القدرات الخاصة النشطة
              </h2>
              <div className="grid grid-cols-4 gap-2">
                <div 
                  className={`aspect-square border flex flex-col items-center justify-center text-sm rounded-xl transition-all ${
                    activePowerUps.shield 
                      ? 'bg-cyan-950/80 border-cyan-400 text-cyan-300 shadow-[0_0_8px_rgba(34,211,238,0.3)]' 
                      : 'bg-[#1c120e] border-amber-950 opacity-20 text-slate-500'
                  }`}
                  title="درع الحماية نشط"
                >
                  <span className="text-lg">🛡️</span>
                </div>
                <div 
                  className={`aspect-square border flex flex-col items-center justify-center text-sm rounded-xl transition-all ${
                    activePowerUps.boost 
                      ? 'bg-amber-950/80 border-amber-400 text-amber-300 animate-pulse shadow-[0_0_8px_rgba(245,158,11,0.3)]' 
                      : 'bg-[#1c120e] border-amber-950 opacity-20 text-slate-500'
                  }`}
                  title="زيادة السرعة نشط"
                >
                  <span className="text-lg">⚡</span>
                </div>
                <div 
                  className={`aspect-square border flex flex-col items-center justify-center text-sm rounded-xl transition-all ${
                    activePowerUps.double 
                      ? 'bg-pink-950/80 border-pink-400 text-pink-300 shadow-[0_0_8px_rgba(244,114,182,0.3)]' 
                      : 'bg-[#1c120e] border-amber-950 opacity-20 text-slate-500'
                  }`}
                  title="مضاعف النقاط نشط"
                >
                  <span className="text-lg">💎</span>
                </div>
                <div 
                  className={`aspect-square border flex flex-col items-center justify-center text-sm rounded-xl transition-all ${
                    activePowerUps.slow 
                      ? 'bg-teal-950/80 border-teal-400 text-teal-300 shadow-[0_0_8px_rgba(45,212,191,0.3)]' 
                      : 'bg-[#1c120e] border-amber-950 opacity-20 text-slate-500'
                  }`}
                  title="تبطيء الزمن نشط"
                >
                  <span className="text-lg">🕒</span>
                </div>
              </div>
            </div>

            {/* Interactive Buttons block */}
            <div className="space-y-2 mt-1">
              <button
                id="handbook-btn"
                onClick={() => {
                  if (isPlaying) pauseGame();
                  setIsHandbookOpen(true);
                }}
                className="w-full py-2.5 bg-gradient-to-r from-amber-700 to-amber-600 hover:from-amber-600 hover:to-amber-500 text-white font-semibold transition-all text-xs font-sans flex items-center justify-center gap-2 cursor-pointer rounded-xl shadow-lg border border-amber-400/20"
              >
                <BookOpen size={13} />
                كتاب المفردات النحوية
              </button>

              <button
                id="mute-btn"
                onClick={handleToggleMute}
                className="w-full py-2 bg-[#1c120e] hover:bg-amber-950/30 border border-amber-950 text-amber-600 hover:text-[#fbbf24] transition-all text-xs font-sans font-bold flex items-center justify-center gap-2 cursor-pointer rounded-xl"
              >
                {isMuted ? <VolumeX size={13} /> : <Volume2 size={13} />}
                {isMuted ? 'تشغيل الصوت 🔊' : 'كتم الصوت 🔇'}
              </button>
            </div>

            {/* Grammar Guide Info Footer block */}
            <div className="mt-auto p-3.5 border border-amber-950/50 text-[11px] leading-relaxed text-amber-200/70 font-sans rounded-xl bg-[#1c120e]/50">
              <span className="font-bold text-[#fbbf24] block mb-1 font-serif text-xs">قاعدة الدرس النحوي:</span>
              {activeModule.id === 'mod_1' ? (
                <span>الاسم يدل على كائن أو معنى مستقل ويقبل التنوين والـ التعريف، بينما الفعل يدل على حدث مقترن بزمن ويبدأ بحروف المضارعة (أنيت).</span>
              ) : (
                <span>الحروف هي روابط لغوية لا تدل على معنى بمفردها مثل حروف الجر (في، من) وحروف العطف (ثم، و)، ولا تقبل علامات الأسماء أو الأفعال.</span>
              )}
            </div>
          </div>

          {/* --- CENTER AREA (GAME PORT / OVERLAYS) --- */}
          <div id="center-game-pane" className="flex-1 bg-[#090504] flex flex-col relative overflow-hidden min-h-[400px]">
            {/* Visual Islamic tile pattern background */}
            <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: 'radial-gradient(#fbbf24 1px, transparent 1px)', backgroundSize: '24px 24px' }}></div>
            
            {/* Task 1 Static Prototype Full Overlay */}
            {isViewingTask1 && (
              <div className="absolute inset-0 z-30 bg-[#0c0806] flex flex-col">
                <div className="h-10 bg-[#140e0c] border-b border-[#d97706]/30 flex items-center justify-between px-4">
                  <span className="text-[11px] font-sans font-bold text-[#fbbf24] flex items-center gap-1">
                    <span>✦</span> نموذج اللعبة الصرفية المنفصل (Task 1 Proto)
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse"></span>
                    <span className="text-[10px] font-mono text-amber-600">Pure HTML5 Canvas Sandbox</span>
                  </div>
                </div>
                <iframe 
                  src="/ArabicEscapeRun/index.html" 
                  className="flex-1 w-full border-none bg-black"
                  title="Arabic Escape Run - Task 1 Pure HTML5 Prototype"
                />
              </div>
            )}
            
            {/* Active gameplay Canvas engine */}
            <ArabicRunnerGame
              activeModule={activeModule}
              allWords={ARABIC_WORDS}
              isPlaying={isPlaying}
              isPaused={isPaused}
              gameState={gameState}
              onGameOver={handleGameOver}
              onStatsUpdate={handleStatsUpdate}
              onPowerUpsUpdate={handlePowerUpsUpdate}
              onMistake={handleMistake}
              onCorrectAnswer={handleCorrectAnswer}
              onWordEncountered={handleWordEncountered}
              quizAnswerResult={quizAnswerResult}
            />

            {/* --- INTERACTIVE ROAD HUD DURING RUN --- */}
            {isPlaying && !isPaused && gameState === 'playing' && (
              <div className="absolute top-4 left-4 right-4 z-10 flex justify-between items-center pointer-events-none">
                {/* Score floating indicator */}
                <div className="p-3 bg-[#0c0806]/90 border border-amber-600/30 rounded-xl flex items-center gap-4 text-[#fbbf24] shadow-2xl">
                  <div className="flex items-center gap-1">
                    <span className="font-sans font-semibold text-xs text-white">❤️ الحياة:</span>
                    <span className="font-mono text-sm font-bold text-rose-500">{gameStats.hearts}</span>
                  </div>
                  <div className="w-px h-4 bg-amber-950"></div>
                  <div className="flex items-center gap-1">
                    <span className="font-sans font-semibold text-xs text-white">⭐ النقاط:</span>
                    <span className="font-mono text-sm font-bold text-amber-400">{gameStats.score}</span>
                  </div>
                  <div className="w-px h-4 bg-amber-950"></div>
                  <div className="flex items-center gap-1">
                    <span className="font-sans font-semibold text-xs text-white">📍 المسافة:</span>
                    <span className="font-mono text-sm font-bold text-emerald-400">{gameStats.distance}م</span>
                  </div>
                  <div className="w-px h-4 bg-amber-950"></div>
                  <div className="flex items-center gap-1">
                    <span className="font-sans font-semibold text-xs text-white">🏆 المستوى:</span>
                    <span className="font-mono text-sm font-bold text-amber-400">
                      {activeModule.id === 'mod_1' ? 1 : activeModule.id === 'mod_2' ? 2 : 3}
                    </span>
                  </div>
                </div>

                <button
                  onClick={pauseGame}
                  className="p-2.5 bg-[#0c0806]/90 border border-amber-600/30 text-amber-400 hover:bg-amber-600 hover:text-white rounded-xl text-xs flex items-center gap-1.5 shadow-2xl cursor-pointer pointer-events-auto"
                >
                  <Pause size={12} />
                  <span>إيقاف مؤقت</span>
                </button>
              </div>
            )}

            {/* --- MENU OVERLAYS --- */}
            
            {/* A. MAIN MENU & LEVEL SELECT */}
            <AnimatePresence>
              {gameState === 'menu' && (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  id="main-menu-overlay" 
                  className="absolute inset-0 bg-[#0c0806]/95 flex flex-col items-center justify-center p-6 z-20"
                >
                  <motion.div 
                    initial={{ scale: 0.95, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.95, opacity: 0 }}
                    className="max-w-md w-full space-y-6 text-center"
                  >
                    <div className="space-y-3">
                      <span className="px-4 py-1 bg-amber-950 border border-amber-500/30 text-[10px] font-sans font-bold tracking-widest text-[#fbbf24] rounded-full uppercase">
                        مغامرة المفعول به والمفعول لأجله
                      </span>
                      <h2 className="text-4xl font-serif font-bold text-[#fbbf24] tracking-normal leading-tight">العَرَبيَّة RUN</h2>
                      <p className="text-xs text-amber-200/70 leading-relaxed max-w-sm mx-auto font-sans font-medium">
                        لعبة مغامرات تفاعلية لتعليم وتبسيط قواعد النحو العربي والمفاعيل للطلاب بأسلوب ترفيهي مشوق.
                      </p>
                    </div>

                    {/* High Quality Modern Buttons as requested */}
                    <div className="flex flex-col gap-2.5 max-w-sm mx-auto">
                      <motion.button
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => { playClickSound(); startGame(activeModule); }}
                        className="w-full py-3.5 bg-gradient-to-r from-amber-600 to-amber-500 hover:from-[#fbbf24] hover:to-amber-500 text-slate-950 text-sm font-bold font-sans cursor-pointer rounded-xl shadow-[0_5px_15px_rgba(245,158,11,0.3)] transition-all"
                      >
                        ابدأ اللعبة
                      </motion.button>
                      
                      <div className="grid grid-cols-2 gap-2">
                        <motion.button
                          whileHover={{ scale: 1.03 }}
                          whileTap={{ scale: 0.97 }}
                          onClick={() => { playClickSound(); setIsHowToPlayOpen(true); }}
                          className="py-2.5 bg-[#1c120e] hover:bg-amber-950/50 text-amber-400 border border-amber-950 text-xs font-bold font-sans cursor-pointer rounded-xl transition-all"
                        >
                          طريقة اللعب
                        </motion.button>
                        <motion.button
                          whileHover={{ scale: 1.03 }}
                          whileTap={{ scale: 0.97 }}
                          onClick={() => { playClickSound(); setIsSettingsOpen(true); }}
                          className="py-2.5 bg-[#1c120e] hover:bg-amber-950/50 text-amber-400 border border-amber-950 text-xs font-bold font-sans cursor-pointer rounded-xl transition-all"
                        >
                          الإعدادات
                        </motion.button>
                      </div>

                      <motion.button
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => { playClickSound(); setIsHighScoresOpen(true); }}
                        className="w-full py-2.5 bg-[#1c120e] hover:bg-amber-950/50 text-[#fbbf24] border border-amber-950 text-xs font-bold font-sans cursor-pointer rounded-xl transition-all"
                      >
                        أفضل النتائج
                      </motion.button>

                      <motion.button
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => {
                          playClickSound();
                          if (confirm('هل تريد الخروج وإعادة تعيين نقاط الجلسة؟')) {
                            setGameStats(prev => ({ ...prev, score: 0, streak: 0 }));
                            exitToMenu();
                          }
                        }}
                        className="w-full py-2.5 bg-rose-950/20 hover:bg-rose-900/30 text-rose-400 border border-rose-950/40 text-xs font-bold font-sans cursor-pointer rounded-xl transition-all"
                      >
                        خروج
                      </motion.button>
                    </div>

                  {/* Help Tip */}
                  <div className="pt-2 flex items-center justify-center gap-2 text-[10px] font-sans text-amber-700 font-bold">
                    <HelpCircle size={12} />
                    <span>التحكم: لوحة المفاتيح (أزرار A/D للانتقال، ومسطرة القفز لتفادي العقبات)</span>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

            {/* B. PAUSED OVERLAY */}
            <AnimatePresence>
              {isPaused && !showReactQuiz && (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  id="paused-overlay" 
                  className="absolute inset-0 bg-[#0c0806]/90 flex flex-col items-center justify-center p-6 z-20"
                >
                  <motion.div 
                    initial={{ scale: 0.9, y: 20 }}
                    animate={{ scale: 1, y: 0 }}
                    exit={{ scale: 0.9, y: 20 }}
                    className="bg-[#140e0c] border-2 border-amber-600/40 p-8 max-w-xs w-full text-center space-y-5 rounded-2xl shadow-[0_0_35px_rgba(245,158,11,0.25)]"
                  >
                    <h3 className="text-xl font-serif font-bold text-[#fbbf24]">إيقاف مؤقت</h3>
                    <p className="text-xs text-amber-200/70 font-sans">تم حفظ مغامرتك النحوية في المعمل الافتراضي.</p>
                    
                    <div className="space-y-2 pt-2">
                      <motion.button
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => { playClickSound(); resumeGame(); }}
                        className="w-full py-2.5 bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-slate-950 text-xs font-bold font-sans cursor-pointer rounded-xl shadow-lg"
                      >
                        استئناف المغامرة
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => { playClickSound(); startGame(activeModule); }}
                        className="w-full py-2.5 bg-[#1c120e] hover:bg-amber-950/40 text-amber-400 text-xs font-bold font-sans cursor-pointer border border-amber-950 rounded-xl"
                      >
                        إعادة المحاولة
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => { playClickSound(); exitToMenu(); }}
                        className="w-full py-2.5 bg-rose-950/30 hover:bg-rose-950/60 text-rose-300 border border-rose-800/40 text-xs font-bold font-sans cursor-pointer rounded-xl"
                      >
                        العودة إلى القائمة الرئيسية
                      </motion.button>
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* C. GAME OVER / RESULT PANEL */}
            <AnimatePresence>
              {gameState === 'gameover' && (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  id="game-over-overlay" 
                  className="absolute inset-0 bg-[#0c0806]/95 flex flex-col items-center justify-center p-6 z-20 overflow-y-auto"
                >
                  <motion.div 
                    initial={{ scale: 0.9, y: 30 }}
                    animate={{ scale: 1, y: 0 }}
                    exit={{ scale: 0.9, y: 30 }}
                    className="max-w-md w-full space-y-5 text-center"
                  >
                    <div className="space-y-1">
                      <span className="px-3 py-1 bg-rose-950 border border-rose-500/30 text-[9px] font-sans font-bold tracking-widest text-rose-400 rounded-full uppercase">
                        انتهت اللعبة
                      </span>
                      <h2 className="text-3xl font-serif font-black text-[#fbbf24] pt-2">تم الإمساك بك!</h2>
                      <p className="text-xs text-amber-200/70 font-sans font-medium">سجل الباحث التعليمي المستكشف تم حفظه بنجاح.</p>
                    </div>

                    {/* Score details grid */}
                    <div className="grid grid-cols-2 gap-3 max-w-sm mx-auto">
                      <div className="bg-[#1c120e] p-3 border border-amber-950 text-right rounded-xl shadow-lg">
                        <p className="text-[9px] font-sans text-amber-600 font-bold uppercase">مجموع النقاط</p>
                        <p className="text-xl font-mono font-bold text-white tracking-tight">{gameStats.score}</p>
                      </div>
                      <div className="bg-[#1c120e] p-3 border border-amber-950 text-right rounded-xl shadow-lg">
                        <p className="text-[9px] font-sans text-amber-600 font-bold uppercase">المسافة</p>
                        <p className="text-xl font-mono font-bold text-emerald-400 tracking-tight">{gameStats.distance} م</p>
                      </div>
                      <div className="bg-[#1c120e] p-3 border border-amber-950 text-right rounded-xl shadow-lg">
                        <p className="text-[9px] font-sans text-amber-600 font-bold uppercase">النقود المجمعة</p>
                        <p className="text-xl font-mono font-bold text-[#fbbf24] tracking-tight">+{gameStats.coins}</p>
                      </div>
                      <div className="bg-[#1c120e] p-3 border border-amber-950 text-right rounded-xl shadow-lg">
                        <p className="text-[9px] font-sans text-amber-600 font-bold uppercase">الكلمات المتقنة</p>
                        <p className="text-xl font-mono font-bold text-pink-500 tracking-tight">{uniqueMasteredInActiveModule} كلمة</p>
                      </div>
                    </div>

                    {/* Vocabulary progress summary */}
                    <div className="bg-[#1c120e] p-4 border border-amber-950 rounded-xl text-right space-y-2 max-w-sm mx-auto shadow-md">
                      <div className="flex justify-between items-center text-[10px] font-sans font-bold uppercase text-amber-600">
                        <span>نسبة إتقان مفردات المجموعة</span>
                        <span className="text-emerald-400">{vocabularyProgressPercentage}%</span>
                      </div>
                      <div className="h-1.5 w-full bg-[#0c0806] overflow-hidden rounded-full border border-amber-950/20">
                        <div className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400" style={{ width: `${vocabularyProgressPercentage}%` }}></div>
                      </div>
                      <p className="text-[10.5px] text-amber-200/70 font-sans leading-relaxed">
                        لقد نجحت في تصنيف {uniqueMasteredInActiveModule} كلمة من أصل {totalModuleWords.length} كلمة مميزة في هذا المستوى النحوي.
                      </p>
                    </div>

                    {/* Buttons */}
                    <div className="flex flex-col sm:flex-row gap-2.5 max-w-sm mx-auto pt-2">
                      <motion.button
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => { playClickSound(); startGame(activeModule); }}
                        className="flex-1 py-2.5 bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-slate-950 text-xs font-bold font-sans cursor-pointer rounded-xl shadow-md"
                      >
                        إعادة المحاولة
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => { playClickSound(); exitToMenu(); }}
                        className="flex-1 py-2.5 bg-[#1c120e] hover:bg-amber-950/40 text-amber-400 border border-amber-950 text-xs font-bold font-sans cursor-pointer rounded-xl"
                      >
                        تغيير درس المرحلة
                      </motion.button>
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* D. LEVEL COMPLETE OVERLAY */}
            <AnimatePresence>
              {isLevelComplete && (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  id="level-complete-overlay" 
                  className="absolute inset-0 bg-[#0c0806]/95 flex flex-col items-center justify-center p-6 z-25"
                >
                  <motion.div 
                    initial={{ scale: 0.9, y: -20 }}
                    animate={{ scale: 1, y: 0 }}
                    exit={{ scale: 0.9, y: -20 }}
                    className="max-w-md w-full text-center space-y-6"
                  >
                    <div className="space-y-2">
                      <div className="w-16 h-16 bg-gradient-to-br from-emerald-500 to-emerald-600 border-2 border-[#fbbf24] rounded-full flex items-center justify-center mx-auto shadow-[0_0_20px_rgba(16,185,129,0.4)] animate-bounce">
                        <Award size={32} className="text-white" />
                      </div>
                      <h2 className="text-3xl font-serif font-black text-emerald-400 pt-2">أحسنت!</h2>
                      <p className="text-sm text-white font-sans font-bold">لقد أنهيت المرحلة بنجاح وتمكنت من التغلب على الحارس!</p>
                    </div>

                    <div className="bg-[#1c120e] p-4 border border-amber-950 rounded-xl space-y-3 max-w-xs mx-auto shadow-xl">
                      <div className="flex justify-between text-xs text-amber-200/70">
                        <span>النقاط الكلية:</span>
                        <span className="font-mono font-bold text-[#fbbf24]">{gameStats.score}</span>
                      </div>
                      <div className="flex justify-between text-xs text-amber-200/70">
                        <span>المسافة المقطوعة:</span>
                        <span className="font-mono font-bold text-emerald-400">{gameStats.distance} م</span>
                      </div>
                    </div>

                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => {
                        playClickSound();
                        setIsLevelComplete(false);
                        exitToMenu();
                      }}
                      className="px-6 py-3 bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white font-bold text-xs rounded-xl shadow-lg border border-emerald-400/20 cursor-pointer transition-all"
                    >
                      متابعة المغامرة
                    </motion.button>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* E. QUESTION WINDOW POPUP (Modern RTL Arabic overlay with choices, timer and explanation) */}
            <AnimatePresence>
              {showReactQuiz && quizWord && (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  id="react-quiz-backdrop" 
                  className="absolute inset-0 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 z-50 overflow-y-auto"
                >
                  <motion.div 
                    initial={{ scale: 0.9, y: 30 }}
                    animate={{ scale: 1, y: 0 }}
                    exit={{ scale: 0.9, y: 30 }}
                    transition={{ type: 'spring', damping: 25, stiffness: 150 }}
                    className="bg-[#140e0c] border-2 border-[#fbbf24] w-full max-w-lg p-6 rounded-2xl shadow-[0_0_50px_rgba(245,158,11,0.3)] text-right relative flex flex-col justify-between"
                  >
                    {/* Header with Title and Topic */}
                    <div className="border-b border-[#d97706]/20 pb-4 mb-4 flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-gradient-to-br from-amber-600 to-[#78350f] rounded-full flex items-center justify-center border border-[#fbbf24]">
                          <span className="text-white text-xs font-serif">✦</span>
                        </div>
                        <h3 className="text-base font-serif font-black text-[#fbbf24]">تحدي القواعد النحوية: طوّق الكلمة!</h3>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 bg-emerald-950 border border-emerald-900 text-[10px] font-sans font-bold text-emerald-400 rounded-lg">
                          المفاعيل وعلامات الأقسام
                        </span>
                        <span className={`px-2 py-0.5 text-[10px] font-sans font-bold rounded-lg border ${
                          quizWord.difficulty === 'easy' ? 'bg-cyan-950 border-cyan-900 text-cyan-400' :
                          quizWord.difficulty === 'medium' ? 'bg-amber-950 border-amber-900 text-amber-400' :
                          'bg-rose-950 border-rose-900 text-rose-400'
                        }`}>
                          {quizWord.difficulty === 'easy' ? 'مستكشف مبتدئ' :
                           quizWord.difficulty === 'medium' ? 'مستكشف ماهر' :
                           'مستكشف فذ'}
                        </span>
                      </div>
                    </div>

                    {/* Question Statement and huge target word */}
                    <div className="text-center py-4 space-y-2">
                      <p className="text-xs text-amber-200/70 font-sans font-bold">ما هو تصنيف الكلمة التالية في قواعد اللغة العربية؟</p>
                      
                      {/* Amiri Font Callout word card */}
                      <div className="bg-[#1c120e] p-5 border border-amber-950 rounded-2xl inline-block min-w-[200px] shadow-inner relative overflow-hidden">
                        <div className="absolute inset-0 opacity-[0.02]" style={{ backgroundImage: 'radial-gradient(#fbbf24 1px, transparent 1px)', backgroundSize: '12px 12px' }}></div>
                        <span className="font-serif text-5xl text-[#fbbf24] block tracking-wide font-black select-all">{quizWord.arabic}</span>
                        <p className="text-xs text-emerald-400 font-sans mt-2 font-bold">"{quizWord.transliteration}"</p>
                        <p className="text-xs text-white/50 font-sans font-semibold mt-1">الترجمة: {quizWord.english}</p>
                      </div>
                    </div>

                    {/* Four Choices Grid */}
                    <div className="grid grid-cols-2 gap-2.5 mt-3">
                      {[
                        { key: 'ism', label: 'أ) اِسْمٌ (اسم ملموس أو معنى)' },
                        { key: 'fil', label: 'ب) فِعْلٌ (حدث مقترن بزمن)' },
                        { key: 'harf', label: 'ج) حَرْفٌ (رابط لغوي لا يظهر معناه إلا بغيره)' },
                        { key: 'other', label: 'د) مَفْعُولٌ بِهِ / مَفْعُولٌ لِأَجْلِهِ (مكمل منصوب)' }
                      ].map((choice) => {
                        const isSelected = selectedQuizChoice === choice.key;
                        return (
                          <button
                            key={choice.key}
                            onClick={() => handleSelectQuizChoice(choice.key)}
                            disabled={hasAnsweredQuiz}
                            className={`p-3 text-right text-xs font-sans font-semibold border rounded-xl transition-all flex items-center justify-between cursor-pointer ${
                              isSelected
                                ? 'bg-amber-950/80 border-[#fbbf24] text-[#fbbf24] shadow-[0_0_12px_rgba(245,158,11,0.2)]'
                                : 'bg-[#1c120e] border-amber-950 text-amber-100/80 hover:bg-amber-950/20 hover:border-amber-900'
                            } ${hasAnsweredQuiz ? 'opacity-50 cursor-not-allowed' : ''}`}
                          >
                            <span>{choice.label}</span>
                            {isSelected && <span className="text-[#fbbf24] font-serif text-sm">✦</span>}
                          </button>
                        );
                      })}
                    </div>

                    {/* Countdown Timer Bar */}
                    {!hasAnsweredQuiz && (
                      <div className="mt-4 flex items-center gap-3 bg-[#1c120e] p-2.5 border border-amber-950 rounded-xl">
                        <Clock size={14} className="text-[#fbbf24] animate-pulse" />
                        <span className="text-[11px] font-sans font-bold text-amber-200/80 shrink-0">الوقت المتبقي لردع الحارس:</span>
                        <div className="flex-1 h-2 bg-[#0c0806] rounded-full overflow-hidden border border-amber-950/20">
                          <div 
                            className={`h-full transition-all duration-1000 ${
                              quizTimer > 5 ? 'bg-gradient-to-r from-amber-600 to-amber-500' : 'bg-rose-600 animate-pulse'
                            }`}
                            style={{ width: `${(quizTimer / 15) * 100}%` }}
                          />
                        </div>
                        <span className="font-mono text-xs font-bold text-white shrink-0">{quizTimer}ث</span>
                      </div>
                    )}

                    {/* Feedback and Explanation panel after answering */}
                    {hasAnsweredQuiz && quizFeedback && (
                      <motion.div 
                        initial={{ opacity: 0, y: 10 }}
                        animate={quizFeedback.isCorrect ? { opacity: 1, y: 0, scale: [1, 1.02, 1] } : { opacity: 1, y: 0, x: [-8, 8, -6, 6, 0] }}
                        transition={{ duration: 0.4 }}
                        className={`mt-4 p-4 border rounded-xl space-y-2 text-right shadow-lg ${
                          quizFeedback.isCorrect
                            ? 'bg-emerald-950/40 border-emerald-500/50 text-emerald-200'
                            : 'bg-rose-950/40 border-rose-500/50 text-rose-200'
                        }`}
                      >
                        <h4 className="text-sm font-serif font-black flex items-center gap-1.5">
                          {quizFeedback.isCorrect ? (
                            <>
                              <span className="text-emerald-400">✅ أحسنت</span>
                            </>
                          ) : (
                            <>
                              <span className="text-rose-400">❌ إجابة خاطئة</span>
                            </>
                          )}
                        </h4>
                        <p className="text-xs leading-relaxed font-sans font-medium">{quizFeedback.text}</p>
                        
                        {/* Clue and Grammar lesson box */}
                        <div className="bg-[#1c120e] p-3 border border-amber-950 rounded-xl space-y-1">
                          <p className="text-[10px] text-amber-600 font-bold uppercase">الدليل الصرفي المعتمد:</p>
                          <p className="text-xs text-amber-200 font-sans font-semibold">{quizWord.clue}</p>
                          <p className="text-[10px] text-amber-700/80 font-sans mt-1.5 leading-relaxed">{quizWord.explanation}</p>
                        </div>
                      </motion.div>
                    )}

                    {/* Action buttons (Confirm and Resume) */}
                    <div className="mt-5 border-t border-[#d97706]/10 pt-4 flex justify-end gap-2.5">
                      {!hasAnsweredQuiz ? (
                        <motion.button
                          whileHover={{ scale: 1.03 }}
                          whileTap={{ scale: 0.97 }}
                          onClick={() => { playClickSound(); handleConfirmQuizAnswer(); }}
                          disabled={!selectedQuizChoice}
                          className={`px-5 py-2.5 font-sans font-bold text-xs rounded-xl transition-all cursor-pointer ${
                            selectedQuizChoice
                              ? 'bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-slate-950 shadow-md'
                              : 'bg-amber-950/20 text-amber-700 border border-amber-950 cursor-not-allowed'
                          }`}
                        >
                          زر التأكيد النحوي
                        </motion.button>
                      ) : (
                        <motion.button
                          whileHover={{ scale: 1.03 }}
                          whileTap={{ scale: 0.97 }}
                          onClick={() => {
                            playClickSound();
                            setShowReactQuiz(false);
                            resumeGame();
                            startBGM('normal');
                          }}
                          className="px-5 py-2.5 bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white font-bold text-xs rounded-xl shadow-lg border border-emerald-400/20 cursor-pointer transition-all"
                        >
                          متابعة المغامرة ◀
                        </motion.button>
                      )}
                    </div>

                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* On-screen Controls Info Panel inside game block */}
            <div className="h-16 flex items-center justify-center gap-4 md:gap-12 bg-[#140e0c]/90 border-t border-[#d97706]/20 px-4 mt-auto">
              <div className="flex items-center gap-1.5 text-[9px] md:text-[10px] font-bold text-amber-600 font-sans">
                <span className="px-1.5 py-0.5 bg-[#1c120e] border border-amber-950 rounded-lg">A / ←</span>
                <span>الانتقال لليسار</span>
              </div>
              <div className="flex items-center gap-1.5 text-[9px] md:text-[10px] font-bold text-amber-600 font-sans">
                <span className="px-1.5 py-0.5 bg-[#1c120e] border border-amber-950 rounded-lg">D / →</span>
                <span>الانتقال لليمين</span>
              </div>
              <div className="flex items-center gap-1.5 text-[9px] md:text-[10px] font-bold text-amber-600 font-sans">
                <span className="px-1.5 py-0.5 bg-[#1c120e] border border-amber-950 rounded-lg">مسطرة / ↑</span>
                <span>القفز فوق الصخور</span>
              </div>
            </div>
          </div>

          {/* --- RIGHT SIDEBAR (PROGRESS & MISTAKES) --- */}
          <div id="right-sidebar" className="w-full md:w-64 border-r border-amber-950/50 flex flex-col p-4 md:p-6 gap-4 md:gap-6 bg-[#140e0c]/90 overflow-y-auto">
            
            <h2 className="text-[10px] font-bold text-amber-600 uppercase tracking-widest font-sans border-b border-amber-950 pb-1 flex items-center gap-1">
              <span>✦</span> مؤشر التقدم التعليمي
            </h2>
            
            <div className="space-y-4">
              {/* Level Mastery percentage */}
              <div className="space-y-2">
                <div className="flex justify-between text-[10px] font-bold uppercase font-sans">
                  <span>🏆 إتقان المستوى</span>
                  <span className="text-emerald-500">{levelMasteryPercentage}%</span>
                </div>
                <div className="h-1.5 w-full bg-[#1c120e] overflow-hidden rounded-full border border-amber-950/20">
                  <div className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 transition-all duration-300" style={{ width: `${levelMasteryPercentage}%` }}></div>
                </div>
                <p className="text-[9px] text-amber-700 leading-none font-sans font-bold">الهدف: تحقيق ١٥ إجابة متتالية صحيحة (الحالي: {gameStats.streak})</p>
              </div>

              {/* Unique vocabulary progress */}
              <div className="space-y-2">
                <div className="flex justify-between text-[10px] font-bold uppercase text-[#fbbf24] font-sans">
                  <span>📍 تقدم الكلمات المكتشفة</span>
                  <span>{uniqueMasteredInActiveModule}/{totalModuleWords.length} مفردة</span>
                </div>
                <div className="h-1.5 w-full bg-[#1c120e] overflow-hidden rounded-full border border-amber-950/20">
                  <div className="h-full bg-gradient-to-r from-[#fbbf24] to-amber-500 transition-all duration-300" style={{ width: `${vocabularyProgressPercentage}%` }}></div>
                </div>
              </div>

              {/* Recent Mistakes panel */}
              <div className="border border-amber-950 p-3.5 space-y-3 rounded-xl bg-[#1c120e]/40 shadow-inner">
                <p className="text-[10px] font-bold text-rose-500 uppercase tracking-widest font-sans flex items-center gap-1">
                  <span>✦</span> سجل الأخطاء النحوية
                </p>
                
                {recentMistakes.length === 0 ? (
                  <p className="text-[10.5px] text-amber-700/80 italic font-sans py-2 font-semibold">لا توجد أخطاء نحوية مسجلة حتى الآن.</p>
                ) : (
                  <div className="space-y-2.5">
                    {recentMistakes.map((log) => (
                      <div key={log.id} className="text-xs flex items-start justify-between gap-2 border-b border-amber-950/30 pb-2 last:border-0 last:pb-0 text-right">
                        <div className="space-y-0.5">
                          <p className="font-serif text-white text-sm tracking-wide font-bold">{log.arabic}</p>
                          <p className="text-[9px] text-amber-600 font-bold font-sans">الترجمة: {log.english}</p>
                        </div>
                        <div className="text-left shrink-0">
                          <span className="text-[9px] px-1.5 py-0.5 bg-red-950 border border-red-900 text-rose-400 font-sans rounded-lg font-bold block uppercase">
                            × {log.userSelected === 'ism' ? 'اسم' : log.userSelected === "fi'l" ? 'فعل' : 'حرف'}
                          </span>
                          <span className="text-[9px] font-sans text-emerald-400 font-bold block mt-0.5">الصواب: {log.category === 'ism' ? 'اسم' : log.category === "fi'l" ? 'فعل' : 'حرف'}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Professor Feedback Advisor */}
            <div className="mt-auto">
              <div className="p-3.5 bg-gradient-to-br from-amber-950/20 to-amber-900/10 border border-amber-950/50 flex flex-col items-center rounded-xl shadow-lg relative overflow-hidden">
                <div className="absolute inset-0 opacity-[0.01]" style={{ backgroundImage: 'radial-gradient(#fbbf24 1px, transparent 1px)', backgroundSize: '12px 12px' }}></div>
                <div className="flex items-center gap-1 text-[#fbbf24] font-bold uppercase mb-2">
                  <GraduationCap size={13} />
                  <p className="text-[10px] tracking-wider font-sans">توجيهات الحارس الحكيم</p>
                </div>
                <p className="text-[11.5px] leading-relaxed text-center text-amber-200/90 italic font-serif font-semibold px-1">
                  {professorFeedback}
                </p>
              </div>
            </div>
          </div>

        </div>

        {/* --- 3. BOTTOM FOOTER BAR --- */}
        <div id="bottom-bar" className="h-10 bg-[#140e0c]/90 border-t border-amber-950/50 flex items-center justify-between px-6 text-[10px] font-sans text-amber-700 font-bold">
          <div className="flex items-center gap-2">
            <span className="text-emerald-500 font-bold">المستندات مستقرة</span>
            <span>[v2.4.0-FYP-RTL]</span>
          </div>
          <div className="flex items-center gap-5">
            <span className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              بيئة المحاكاة اللغوية نشطة
            </span>
            <span className="hidden sm:inline">الإطار: {frameCount.toLocaleString()}</span>
            <span>الأداء: {fps} إطار/ثانية</span>
          </div>
        </div>

      </div>

      {/* --- 4. VOCABULARY HANDBOOK MODAL OVERLAY --- */}
      <AnimatePresence>
        {isHandbookOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            id="handbook-modal" 
            className="fixed inset-0 bg-black/90 flex items-center justify-center p-4 z-40 text-right"
          >
            <motion.div 
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              className="bg-[#140e0c] border-2 border-[#fbbf24] max-w-2xl w-full h-[600px] flex flex-col text-amber-100 shadow-2xl rounded-2xl"
            >
              
              {/* Modal Header */}
              <div className="p-4 md:p-6 border-b border-amber-950/50 flex justify-between items-center bg-[#0c0806]/50">
                <div className="flex items-center gap-2.5">
                  <BookOpen className="text-[#fbbf24]" size={18} />
                  <div>
                    <h3 className="text-base font-serif font-bold text-[#fbbf24]">كتاب المفردات والدليل اللغوي المصور</h3>
                    <p className="text-[10px] text-amber-600 uppercase font-sans font-bold">المرجع الأكاديمي لشرح علامات الأسماء، الأفعال، والحروف</p>
                  </div>
                </div>
                <button 
                  onClick={() => {
                    setIsHandbookOpen(false);
                    if (isPlaying && isPaused) resumeGame();
                  }}
                  className="w-8 h-8 bg-[#1c120e] hover:bg-rose-950 border border-amber-950 text-amber-600 hover:text-rose-400 flex items-center justify-center cursor-pointer transition-all rounded-lg"
                >
                  <X size={14} />
                </button>
              </div>

              {/* Filter Tabs */}
              <div className="px-6 py-2.5 border-b border-amber-950/40 bg-[#1c120e]/30 flex flex-wrap gap-2">
                <button
                  onClick={() => { setHandbookCategoryFilter('all'); setSelectedHandbookWord(null); }}
                  className={`px-3 py-1.5 text-[11px] font-sans font-bold rounded-lg cursor-pointer transition-all ${
                    handbookCategoryFilter === 'all' 
                      ? 'bg-gradient-to-r from-amber-600 to-amber-500 text-slate-950' 
                      : 'bg-[#1c120e] border border-amber-950 text-amber-500 hover:text-[#fbbf24]'
                  }`}
                >
                  جميع التصنيفات ({ARABIC_WORDS.length})
                </button>
                <button
                  onClick={() => { setHandbookCategoryFilter('ism'); setSelectedHandbookWord(null); }}
                  className={`px-3 py-1.5 text-[11px] font-sans font-bold rounded-lg cursor-pointer transition-all ${
                    handbookCategoryFilter === 'ism' 
                      ? 'bg-emerald-950 border border-emerald-500 text-emerald-300' 
                      : 'bg-[#1c120e] border border-amber-950 text-amber-500 hover:text-[#fbbf24]'
                  }`}
                >
                  الأسْمَاء (أدلة التنوين والـ التعريف)
                </button>
                <button
                  onClick={() => { setHandbookCategoryFilter("fi'l"); setSelectedHandbookWord(null); }}
                  className={`px-3 py-1.5 text-[11px] font-sans font-bold rounded-lg cursor-pointer transition-all ${
                    handbookCategoryFilter === "fi'l" 
                      ? 'bg-amber-950 border border-amber-500 text-amber-300' 
                      : 'bg-[#1c120e] border border-amber-950 text-amber-500 hover:text-[#fbbf24]'
                  }`}
                >
                  الأفْعَال (أدلة المضارعة والأمر)
                </button>
                <button
                  onClick={() => { setHandbookCategoryFilter('harf'); setSelectedHandbookWord(null); }}
                  className={`px-3 py-1.5 text-[11px] font-sans font-bold rounded-lg cursor-pointer transition-all ${
                    handbookCategoryFilter === 'harf' 
                      ? 'bg-blue-950 border border-blue-500 text-blue-300' 
                      : 'bg-[#1c120e] border border-amber-950 text-amber-500 hover:text-[#fbbf24]'
                  }`}
                >
                  الحُرُوف (حروف الجر والعطف والربط)
                </button>
              </div>

              {/* Split Grid for Handbook content */}
              <div className="flex-1 flex overflow-hidden">
                
                {/* Word List left-pane */}
                <div className="w-1/2 border-l border-amber-950/50 overflow-y-auto p-4 space-y-2 bg-[#0c0806]/20">
                  {ARABIC_WORDS
                    .filter(w => handbookCategoryFilter === 'all' || w.category === handbookCategoryFilter)
                    .map((word) => (
                      <div
                        key={word.id}
                        onClick={() => setSelectedHandbookWord(word)}
                        className={`p-2.5 border transition-all cursor-pointer rounded-xl flex items-center justify-between gap-3 ${
                          selectedHandbookWord?.id === word.id
                            ? 'bg-[#1c120e] border-[#fbbf24] shadow-md'
                            : 'bg-[#1c120e]/40 border-amber-950 hover:border-amber-900 hover:bg-[#1c120e]/60'
                        }`}
                      >
                        <div className="space-y-0.5 text-right">
                          <span className="font-serif text-[#fbbf24] font-bold text-lg tracking-wide select-all">{word.arabic}</span>
                          <p className="text-[10px] text-amber-600/80 truncate max-w-[150px]">"{word.transliteration}"</p>
                        </div>
                        <div className="text-left shrink-0">
                          <span className={`text-[8px] px-2 py-0.5 font-sans rounded-lg font-bold uppercase ${
                            word.category === 'ism' ? 'bg-emerald-950 border border-emerald-900 text-emerald-400' :
                            word.category === "fi'l" ? 'bg-amber-950 border border-amber-900 text-amber-400' :
                            'bg-blue-950 border border-blue-900 text-blue-400'
                          }`}>
                            {word.category === 'ism' ? 'اسم' : word.category === "fi'l" ? 'فعل' : 'حرف'}
                          </span>
                          <p className="text-[10.5px] font-sans text-white/50 mt-1 font-medium">{word.english}</p>
                        </div>
                      </div>
                    ))}
                </div>

                {/* Word Detailed explanation right-pane */}
                <div className="w-1/2 p-6 overflow-y-auto bg-[#0c0806]/40 flex flex-col justify-between text-right">
                  {selectedHandbookWord ? (
                    <div className="space-y-5">
                      <div className="text-center pb-4 border-b border-amber-950">
                        <span className="font-serif text-5xl text-[#fbbf24] block tracking-wide font-black mt-2">{selectedHandbookWord.arabic}</span>
                        <p className="text-xs text-emerald-400 font-sans italic mt-2">"{selectedHandbookWord.transliteration}"</p>
                        <h4 className="text-base font-bold text-white mt-1">{selectedHandbookWord.english}</h4>
                      </div>

                      <div className="space-y-3">
                        <div>
                          <span className="text-[10px] font-bold text-amber-600 uppercase tracking-widest font-sans ml-2 block mb-1">التصنيف النحوي المعتمد:</span>
                          <span className={`px-2.5 py-0.5 text-xs font-sans rounded-lg font-bold inline-block ${
                            selectedHandbookWord.category === 'ism' ? 'bg-emerald-900 text-emerald-300' :
                            selectedHandbookWord.category === "fi'l" ? 'bg-amber-900 text-amber-300' :
                            'bg-blue-900 text-blue-300'
                          }`}>
                            {selectedHandbookWord.category === 'ism' ? "اِسْمٌ (Noun)" :
                             selectedHandbookWord.category === "fi'l" ? "فِعْلٌ (Verb)" :
                             "حَرْفٌ (Particle)"}
                          </span>
                        </div>

                        <div className="space-y-1">
                          <span className="text-[10px] font-bold text-amber-600 uppercase tracking-widest font-sans block">الدليل النحوي المميز:</span>
                          <p className="text-xs font-bold text-[#fbbf24] bg-[#1c120e] p-2.5 border border-amber-950 rounded-xl">
                            {selectedHandbookWord.clue}
                          </p>
                        </div>

                        <div className="space-y-1">
                          <span className="text-[10px] font-bold text-amber-600 uppercase tracking-widest font-sans block">التفصيل الصرفي الأكاديمي:</span>
                          <p className="text-xs text-amber-100/80 leading-relaxed font-sans bg-[#1c120e]/30 p-3.5 border border-amber-950/40 rounded-xl">
                            {selectedHandbookWord.explanation}
                          </p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3">
                      <Book className="text-amber-700 animate-bounce" size={40} />
                      <div>
                        <p className="text-xs font-bold font-sans uppercase text-[#fbbf24]">اختر بطاقة كلمة للتفصيل النحوي</p>
                        <p className="text-[11px] text-amber-600/80 leading-relaxed mt-1 max-w-xs">
                          اضغط على أي كلمة من القائمة الجانبية في اليمين لعرض التفاصيل الصرفية، علامات النحو، الترجمة والدليل اللغوي المصاحب.
                        </p>
                      </div>
                    </div>
                  )}

                  {selectedHandbookWord && (
                    <div className="pt-4 border-t border-amber-950">
                      <p className="text-[9px] font-mono text-amber-700">محلل القواعد العربية المدمج v1.0</p>
                    </div>
                  )}
                </div>

              </div>

              {/* Modal Footer */}
              <div className="p-4 border-t border-amber-950/50 bg-[#0c0806]/60 flex justify-between items-center text-[10.5px] font-sans text-amber-600 font-bold">
                <span>تم التصنيف والمطابقة وفقاً لأصول المدارس النحوية الكلاسيكية.</span>
                <button 
                  onClick={() => {
                    setIsHandbookOpen(false);
                    if (isPlaying && isPaused) resumeGame();
                  }}
                  className="px-4 py-1.5 bg-[#1c120e] hover:bg-amber-950 border border-amber-950 text-[#fbbf24] hover:text-white transition-all rounded-xl cursor-pointer"
                >
                  إغلاق الدليل ✕
                </button>
              </div>

            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- 5. SETTINGS MODAL --- */}
      <AnimatePresence>
        {isSettingsOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/90 flex items-center justify-center p-4 z-50 text-right"
          >
            <motion.div 
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              className="bg-[#140e0c] border-2 border-[#fbbf24] max-w-sm w-full p-6 rounded-2xl shadow-2xl space-y-5"
            >
              <h2 className="text-xl font-serif font-black text-[#fbbf24] border-b border-amber-950 pb-2">إعدادات المغامرة النحوية</h2>
              
              <div className="space-y-1">
                <label className="text-xs font-bold text-amber-600">اسم الباحث المستكشف:</label>
                <input 
                  type="text" 
                  value={researcherName}
                  maxLength={20}
                  onChange={(e) => {
                    setResearcherName(e.target.value);
                    localStorage.setItem('arabic_escape_researcher', e.target.value);
                  }}
                  className="w-full bg-[#1c120e] border border-amber-950 rounded-xl p-3 text-sm text-white focus:border-[#fbbf24] focus:outline-none transition-all text-right font-sans font-semibold"
                />
              </div>

              <div className="flex justify-between items-center bg-[#1c120e] p-3 rounded-xl border border-amber-950">
                <span className="text-xs font-bold text-amber-100">المؤثرات الصوتية والموسيقى:</span>
                <button 
                  onClick={handleToggleMute}
                  className={`px-4 py-1.5 rounded-xl text-xs font-sans font-bold transition-all cursor-pointer ${
                    !isMuted 
                      ? 'bg-emerald-950 border border-emerald-500 text-emerald-400' 
                      : 'bg-rose-950 border border-rose-500 text-rose-400'
                  }`}
                >
                  {isMuted ? 'مغلق ❌' : 'مفتوح ✅'}
                </button>
              </div>

              <button 
                onClick={() => setIsSettingsOpen(false)}
                className="w-full py-2.5 bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-slate-950 text-xs font-bold font-sans cursor-pointer rounded-xl shadow-md transition-all"
              >
                حفظ وإغلاق
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- 6. HOW TO PLAY MODAL --- */}
      <AnimatePresence>
        {isHowToPlayOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/90 flex items-center justify-center p-4 z-50 text-right"
          >
            <motion.div 
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              className="bg-[#140e0c] border-2 border-[#fbbf24] max-w-lg w-full p-6 rounded-2xl shadow-2xl space-y-4"
            >
              <h2 className="text-xl font-serif font-black text-[#fbbf24] border-b border-amber-950 pb-2 flex items-center gap-2">
                <InfoIcon size={18} className="text-[#fbbf24]" />
                طريقة اللعب وقواعد المفاعيل
              </h2>
              
              <div className="max-h-[300px] overflow-y-auto space-y-4 pr-1 pl-1 text-right text-amber-100/90 font-sans leading-relaxed text-sm">
                <div className="space-y-1">
                  <h3 className="text-xs font-bold text-[#fbbf24] flex items-center gap-1">
                    <span>🎮</span> أدوات التحكم بلوحة المفاتيح:
                  </h3>
                  <p className="text-xs text-amber-200/70">
                    • تحرك لليسار: زر <strong>A</strong> أو <strong>السهم الأيسر</strong>
                  </p>
                  <p className="text-xs text-amber-200/70">
                    • تحرك لليمين: زر <strong>D</strong> أو <strong>السهم الأيمن</strong>
                  </p>
                  <p className="text-xs text-amber-200/70">
                    • القفز فوق الصخور: زر <strong>المسافة (Space)</strong> أو <strong>السهم لأعلى</strong>
                  </p>
                </div>

                <div className="space-y-1 border-t border-amber-950/50 pt-3">
                  <h3 className="text-xs font-bold text-[#fbbf24] flex items-center gap-1">
                    <span>🕌</span> القواعد النحوية وقسم المفاعيل:
                  </h3>
                  <p className="text-xs leading-relaxed text-amber-200/80">
                    أثناء الجري في معبد اللغة، سيعترضك الحارس الحكيم بكلمات مبعثرة. عليك توجيه اللاعب ليمر من البوابة التي تطابق نوع المفاعل أو الكلمة المعروضة:
                  </p>
                  <div className="bg-[#1c120e] p-3 rounded-xl border border-amber-950 space-y-2 mt-2">
                    <p className="text-xs">
                      <strong>١. المفعول به:</strong> هو الاسم المنصوب الذي يدل على من وقع عليه فعل الفاعل (مثل: قرأَ الطالبُ <strong className="text-emerald-400">الكتابَ</strong>).
                    </p>
                    <p className="text-xs">
                      <strong>٢. المفعول لأجله:</strong> هو الاسم المنصوب الذي يبين سبب حدوث الفعل ويجيب عن سؤال "لماذا" (مثل: نذاكرُ <strong className="text-emerald-400">رغبةً</strong> في النجاح).
                    </p>
                  </div>
                </div>
              </div>

              <button 
                onClick={() => setIsHowToPlayOpen(false)}
                className="w-full py-2.5 bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-slate-950 text-xs font-bold font-sans cursor-pointer rounded-xl shadow-md transition-all"
              >
                فهمت القواعد وبدء الجري!
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- 7. HIGH SCORES MODAL --- */}
      <AnimatePresence>
        {isHighScoresOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/90 flex items-center justify-center p-4 z-50 text-right"
          >
            <motion.div 
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              className="bg-[#140e0c] border-2 border-[#fbbf24] max-w-sm w-full p-6 rounded-2xl shadow-2xl space-y-5"
            >
              <h2 className="text-xl font-serif font-black text-[#fbbf24] border-b border-amber-950 pb-2 flex items-center gap-2">
                <Trophy size={18} className="text-[#fbbf24]" />
                لوحة الشرف والنتائج الكبرى
              </h2>
              
              <div className="bg-[#1c120e] p-4 border border-amber-950 rounded-2xl flex flex-col items-center justify-center text-center shadow-inner space-y-2">
                <span className="text-xs font-sans text-amber-600 font-bold">أفضل مجموع نقاط مسجل تاريخياً</span>
                <span className="font-mono text-3xl font-black text-[#fbbf24] drop-shadow-[0_0_10px_rgba(251,191,36,0.5)]">
                  {gameStats.highScore.toLocaleString()}
                </span>
              </div>

              <div className="bg-[#1c120e] p-3.5 rounded-xl border border-amber-950 space-y-2 text-xs">
                <div className="flex justify-between items-center text-amber-200/70">
                  <span>المستكشف الحالي:</span>
                  <span className="font-sans font-bold text-white">{researcherName}</span>
                </div>
                <div className="flex justify-between items-center text-amber-200/70">
                  <span>الكلمات المتقنة في الجلسة:</span>
                  <span className="font-mono font-bold text-emerald-400">{sessionMasteredWordIds.length} مفردة</span>
                </div>
              </div>

              <button 
                onClick={() => setIsHighScoresOpen(false)}
                className="w-full py-2.5 bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-slate-950 text-xs font-bold font-sans cursor-pointer rounded-xl shadow-md transition-all"
              >
                العودة للشاشة الرئيسية
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}

// Simple custom XIcon since Lucide might have different names for Close/X in different versions
function XIcon({ size = 14 }: { size?: number }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18"></line>
      <line x1="6" y1="6" x2="18" y2="18"></line>
    </svg>
  );
}
