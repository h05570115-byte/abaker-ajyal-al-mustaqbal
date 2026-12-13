import React, { useEffect, useMemo, useState } from 'react';
import {
  Sparkles,
  Trophy,
  Timer,
  Radio,
  CheckCircle2,
  XCircle,
  Lightbulb,
  RotateCcw,
  PlusCircle,
  ShieldCheck,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from './lib/supabaseClient';
import { DEFAULT_COMPETITION_SETTINGS, DEFAULT_QUESTIONS } from './data/questions';

export default function App() {
  const [settings, setSettings] = useState(DEFAULT_COMPETITION_SETTINGS);
  const [questions, setQuestions] = useState(DEFAULT_QUESTIONS);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [timeLeft, setTimeLeft] = useState(DEFAULT_COMPETITION_SETTINGS.question_duration_sec);
  const [realtimeStatus, setRealtimeStatus] = useState(
    isSupabaseConfigured ? 'جاري الاتصال بـ Supabase...' : 'الوضع المحلي (بدون مفاتيح Supabase)'
  );
  const [showAddModal, setShowAddModal] = useState(false);
  const [newQuestion, setNewQuestion] = useState({
    category: 'العلوم والفضاء',
    difficulty: 'متوسط',
    points: 100,
    question_text: '',
    options: ['', '', '', ''],
    correct_index: 0,
    hint: '',
  });
  const [saveMessage, setSaveMessage] = useState('');

  const activeQuestion = questions[currentIndex] || questions[0];

  // جلب الإعدادات والأسئلة من Supabase والاشتراك في التحديثات اللحظية
  useEffect(() => {
    if (!supabase) return;

    let isMounted = true;

    async function loadInitialData() {
      const { data: settingsRows } = await supabase
        .from('competition_settings')
        .select('*')
        .limit(1);

      if (isMounted && settingsRows && settingsRows.length > 0) {
        const remoteSettings = { ...DEFAULT_COMPETITION_SETTINGS, ...settingsRows[0] };
        setSettings(remoteSettings);
        setTimeLeft(remoteSettings.question_duration_sec || 25);
        if (typeof remoteSettings.active_question_index === 'number') {
          setCurrentIndex(remoteSettings.active_question_index);
        }
      }

      const { data: questionRows } = await supabase
        .from('competition_questions')
        .select('*')
        .order('created_at', { ascending: true });

      if (isMounted && questionRows && questionRows.length > 0) {
        setQuestions(questionRows);
      }
    }

    loadInitialData();

    const channel = supabase
      .channel('competition-realtime-channel')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'competition_settings' },
        (payload) => {
          if (!isMounted || !payload.new) return;
          const updated = { ...DEFAULT_COMPETITION_SETTINGS, ...payload.new };
          setSettings(updated);
          if (typeof updated.question_duration_sec === 'number') {
            setTimeLeft(updated.question_duration_sec);
          }
          if (
            typeof updated.active_question_index === 'number' &&
            updated.active_question_index !== currentIndex
          ) {
            setCurrentIndex(updated.active_question_index);
            setSelectedOption(null);
            setShowHint(false);
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'competition_questions' },
        async () => {
          const { data: refreshed } = await supabase
            .from('competition_questions')
            .select('*')
            .order('created_at', { ascending: true });
          if (isMounted && refreshed && refreshed.length > 0) {
            setQuestions(refreshed);
          }
        }
      )
      .subscribe((status) => {
        if (!isMounted) return;
        if (status === 'SUBSCRIBED') {
          setRealtimeStatus('متصل لحظياً بـ Supabase Realtime');
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          setRealtimeStatus('تعذر الاتصال اللحظي — تحقق من إعدادات Realtime');
        }
      });

    return () => {
      isMounted = false;
      supabase.removeChannel(channel);
    };
  }, []);

  // مؤقت السؤال
  useEffect(() => {
    if (!settings.is_live || !settings.accepting_answers || selectedOption !== null) return;
    if (timeLeft <= 0) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [settings.is_live, settings.accepting_answers, selectedOption, timeLeft]);

  const progressPercent = useMemo(() => {
    if (!questions.length) return 0;
    return Math.round(((currentIndex + 1) / questions.length) * 100);
  }, [currentIndex, questions.length]);

  function handleSelectOption(idx) {
    if (selectedOption !== null || !settings.accepting_answers || timeLeft <= 0) return;
    setSelectedOption(idx);
    if (idx === activeQuestion.correct_index) {
      const bonus = Math.min(50, timeLeft * 2);
      setScore((prev) => prev + (activeQuestion.points || 100) + bonus);
      setStreak((prev) => prev + 1);
    } else {
      setStreak(0);
    }
  }

  function handleNextQuestion() {
    const nextIdx = (currentIndex + 1) % questions.length;
    setCurrentIndex(nextIdx);
    setSelectedOption(null);
    setShowHint(false);
    setTimeLeft(settings.question_duration_sec || 25);
  }

  function handleResetGame() {
    setCurrentIndex(0);
    setSelectedOption(null);
    setScore(0);
    setStreak(0);
    setShowHint(false);
    setTimeLeft(settings.question_duration_sec || 25);
    setSaveMessage('');
  }

  async function handleAddQuestion(e) {
    e.preventDefault();
    const cleanedOptions = newQuestion.options.map((o) => o.trim()).filter(Boolean);
    if (!newQuestion.question_text.trim() || cleanedOptions.length < 2) {
      setSaveMessage('يرجى كتابة نص السؤال وخيارين على الأقل.');
      return;
    }

    const questionItem = {
      id: `q-${Date.now()}`,
      category: newQuestion.category.trim() || 'عام',
      difficulty: newQuestion.difficulty,
      points: Number(newQuestion.points) || 100,
      question_text: newQuestion.question_text.trim(),
      options: cleanedOptions,
      correct_index: Math.min(Number(newQuestion.correct_index) || 0, cleanedOptions.length - 1),
      hint: newQuestion.hint.trim() || 'فكّر بهدوء واختر الإجابة الأدق.',
    };

    if (supabase) {
      const { error } = await supabase.from('competition_questions').insert([questionItem]);
      if (error) {
        setQuestions((prev) => [...prev, questionItem]);
        setSaveMessage('أُضيف السؤال محلياً؛ تأكد من سياسات RLS لجدول competition_questions في Supabase.');
      } else {
        setSaveMessage('تم حفظ السؤال في Supabase وسيظهر للجميع لحظياً!');
      }
    } else {
      setQuestions((prev) => [...prev, questionItem]);
      setSaveMessage('تمت إضافة السؤال إلى الجلسة الحالية.');
    }

    setNewQuestion({
      category: 'العلوم والفضاء',
      difficulty: 'متوسط',
      points: 100,
      question_text: '',
      options: ['', '', '', ''],
      correct_index: 0,
      hint: '',
    });
    setShowAddModal(false);
  }

  return (
    <div className="min-h-screen arena-grid-bg text-slate-100 flex flex-col">
      {/* شريط العنوان والحالة اللحظية */}
      <header className="border-b border-slate-800/80 bg-slate-950/70 backdrop-blur-md sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 flex items-center justify-center shadow-glowGold">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-extrabold tracking-tight text-white">
                {settings.title}
              </h1>
              <p className="text-xs text-slate-400">{settings.subtitle}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full border ${
                isSupabaseConfigured
                  ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                  : 'bg-amber-500/10 text-amber-300 border-amber-500/30'
              }`}
            >
              {isSupabaseConfigured ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
              {realtimeStatus}
            </span>

            <button
              type="button"
              onClick={() => {
                setSaveMessage('');
                setShowAddModal((prev) => !prev);
              }}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold px-3.5 py-2 rounded-xl bg-cyan-400/15 text-cyan-300 border border-cyan-400/40 hover:bg-cyan-400/25 transition"
            >
              <PlusCircle className="w-4 h-4" />
              إضافة سؤال
            </button>

            <button
              type="button"
              onClick={handleResetGame}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold px-3.5 py-2 rounded-xl bg-slate-800/90 text-slate-200 border border-slate-700 hover:bg-slate-700 transition"
            >
              <RotateCcw className="w-4 h-4" />
              إعادة ضبط
            </button>
          </div>
        </div>
      </header>

      {/* شريط الإعلان اللحظي */}
      {settings.announcement && (
        <div className="bg-gradient-to-r from-amber-500/15 via-amber-400/10 to-cyan-500/15 border-b border-amber-400/20">
          <div className="max-w-6xl mx-auto px-4 py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm text-amber-200">
            <div className="flex items-center gap-2 font-semibold">
              <Radio className="w-4 h-4 text-amber-400 shrink-0 animate-pulse" />
              <span>{settings.announcement}</span>
            </div>
            <span className="hidden sm:inline-block text-xs px-2.5 py-0.5 rounded-full bg-slate-900/70 border border-slate-700 text-slate-300">
              {settings.round_label}
            </span>
          </div>
        </div>
      )}

      {/* المحتوى الرئيسي */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6 sm:py-8 space-y-6">
        {saveMessage && (
          <div className="rounded-2xl bg-cyan-500/10 border border-cyan-400/30 px-4 py-3 text-sm text-cyan-200 flex items-center justify-between gap-3">
            <span>{saveMessage}</span>
            <button
              type="button"
              onClick={() => setSaveMessage('')}
              className="text-xs underline text-cyan-300"
            >
              إخفاء
            </button>
          </div>
        )}

        {/* نموذج إضافة سؤال جديد */}
        {showAddModal && (
          <form
            onSubmit={handleAddQuestion}
            className="rounded-3xl bg-[#0e1627] border border-cyan-400/30 p-5 sm:p-6 shadow-glowCyan space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-extrabold text-cyan-300">
                إضافة سؤال جديد إلى المسابقة
              </h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-xs text-slate-400 hover:text-white"
              >
                إغلاق
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-slate-300 mb-1">التصنيف</label>
                <input
                  type="text"
                  value={newQuestion.category}
                  onChange={(e) => setNewQuestion({ ...newQuestion, category: e.target.value })}
                  className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-sm focus:outline-none focus:border-cyan-400"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">المستوى</label>
                <select
                  value={newQuestion.difficulty}
                  onChange={(e) => setNewQuestion({ ...newQuestion, difficulty: e.target.value })}
                  className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-sm focus:outline-none focus:border-cyan-400"
                >
                  <option value="سهل">سهل</option>
                  <option value="متوسط">متوسط</option>
                  <option value="صعب">صعب</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">النقاط</label>
                <input
                  type="number"
                  min={50}
                  step={50}
                  value={newQuestion.points}
                  onChange={(e) => setNewQuestion({ ...newQuestion, points: e.target.value })}
                  className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-sm focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1">نص السؤال</label>
              <input
                type="text"
                required
                placeholder="اكتب سؤال المسابقة هنا..."
                value={newQuestion.question_text}
                onChange={(e) => setNewQuestion({ ...newQuestion, question_text: e.target.value })}
                className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3.5 py-2.5 text-sm focus:outline-none focus:border-cyan-400"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {newQuestion.options.map((opt, idx) => (
                <div key={idx}>
                  <label className="block text-xs text-slate-300 mb-1">الخيار {idx + 1}</label>
                  <input
                    type="text"
                    placeholder={`الخيار ${idx + 1}`}
                    value={opt}
                    onChange={(e) => {
                      const updated = [...newQuestion.options];
                      updated[idx] = e.target.value;
                      setNewQuestion({ ...newQuestion, options: updated });
                    }}
                    className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-sm focus:outline-none focus:border-cyan-400"
                  />
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-300 mb-1">رقم الإجابة الصحيحة</label>
                <select
                  value={newQuestion.correct_index}
                  onChange={(e) => setNewQuestion({ ...newQuestion, correct_index: Number(e.target.value) })}
                  className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-sm focus:outline-none focus:border-cyan-400"
                >
                  <option value={0}>الخيار 1</option>
                  <option value={1}>الخيار 2</option>
                  <option value={2}>الخيار 3</option>
                  <option value={3}>الخيار 4</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">تلميح مساعد (اختياري)</label>
                <input
                  type="text"
                  placeholder="تلميح يظهر عند طلب المساعدة"
                  value={newQuestion.hint}
                  onChange={(e) => setNewQuestion({ ...newQuestion, hint: e.target.value })}
                  className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-sm focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 font-extrabold text-sm hover:brightness-105 transition"
              >
                حفظ السؤال
              </button>
            </div>
          </form>
        )}

        {/* بطاقات المؤشرات العلوية */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="rounded-2xl bg-[#0e1627] border border-slate-800 p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-400">النقاط الحالية</p>
              <p className="text-2xl font-black text-amber-400 mt-1">{score}</p>
            </div>
            <Trophy className="w-7 h-7 text-amber-400/80" />
          </div>

          <div className="rounded-2xl bg-[#0e1627] border border-slate-800 p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-400">الوقت المتبقي</p>
              <p className="text-2xl font-black text-cyan-300 mt-1">{timeLeft} ث</p>
            </div>
            <Timer className="w-7 h-7 text-cyan-300/80" />
          </div>

          <div className="rounded-2xl bg-[#0e1627] border border-slate-800 p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-400">سلسلة الإجابات المتتالية</p>
              <p className="text-2xl font-black text-emerald-300 mt-1">{streak}</p>
            </div>
            <ShieldCheck className="w-7 h-7 text-emerald-300/80" />
          </div>

          <div className="rounded-2xl bg-[#0e1627] border border-slate-800 p-4">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
              <span>تقدم الأسئلة</span>
              <span>
                {currentIndex + 1} / {questions.length}
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-amber-400 to-cyan-400 transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* بطاقة السؤال الرئيسية */}
        <section className="rounded-3xl bg-[#131d33] border border-slate-800/90 p-5 sm:p-8 shadow-2xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-400/15 text-amber-300 border border-amber-400/30">
                {activeQuestion.category}
              </span>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-800 text-slate-200 border border-slate-700">
                المستوى: {activeQuestion.difficulty}
              </span>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-cyan-400/15 text-cyan-300 border border-cyan-400/30">
                +{activeQuestion.points} نقطة
              </span>
            </div>

            <button
              type="button"
              onClick={() => setShowHint((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl bg-amber-500/10 text-amber-300 border border-amber-400/25 hover:bg-amber-500/20 transition"
            >
              <Lightbulb className="w-4 h-4" />
              {showHint ? 'إخفاء التلميح' : 'تلميح ذكي'}
            </button>
          </div>

          <h2 className="text-xl sm:text-2xl font-extrabold leading-relaxed text-white">
            {activeQuestion.question_text}
          </h2>

          {showHint && activeQuestion.hint && (
            <div className="rounded-2xl bg-amber-400/10 border border-amber-400/30 px-4 py-3 text-sm text-amber-200">
              <span className="font-bold">تلميح: </span>
              {activeQuestion.hint}
            </div>
          )}

          {!settings.accepting_answers && (
            <div className="rounded-2xl bg-rose-500/10 border border-rose-500/30 px-4 py-3 text-sm text-rose-200 font-semibold">
              استقبال الإجابات متوقف مؤقتاً من لوحة التحكم (`competition_settings`).
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {activeQuestion.options.map((option, idx) => {
              const isChosen = selectedOption === idx;
              const isCorrect = idx === activeQuestion.correct_index;
              let cardStyle =
                'bg-[#0e1627] border-slate-700/90 hover:border-cyan-400/60 hover:bg-slate-900 text-slate-100';

              if (selectedOption !== null) {
                if (isCorrect) {
                  cardStyle =
                    'bg-emerald-500/20 border-emerald-400 text-emerald-100 ring-1 ring-emerald-400/50';
                } else if (isChosen && !isCorrect) {
                  cardStyle =
                    'bg-rose-500/20 border-rose-400 text-rose-100 ring-1 ring-rose-400/50';
                } else {
                  cardStyle = 'bg-[#0e1627]/60 border-slate-800 text-slate-400 opacity-75';
                }
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={selectedOption !== null || !settings.accepting_answers || timeLeft <= 0}
                  onClick={() => handleSelectOption(idx)}
                  className={`w-full text-right rounded-2xl border p-4 transition flex items-center justify-between gap-3 ${cardStyle}`}
                >
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-xl bg-slate-800/90 border border-slate-700 flex items-center justify-center text-xs font-extrabold text-amber-300 shrink-0">
                      {idx + 1}
                    </span>
                    <span className="font-bold text-sm sm:text-base">{option}</span>
                  </div>

                  {selectedOption !== null && isCorrect && (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                  )}
                  {selectedOption !== null && isChosen && !isCorrect && (
                    <XCircle className="w-5 h-5 text-rose-400 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800">
            <p className="text-xs text-slate-400">
              الجدول المتصل لحظياً: <code className="text-cyan-300">competition_settings</code>
            </p>
            <button
              type="button"
              onClick={handleNextQuestion}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 font-extrabold text-sm hover:brightness-105 transition shadow-glowGold"
            >
              السؤال التالي
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
