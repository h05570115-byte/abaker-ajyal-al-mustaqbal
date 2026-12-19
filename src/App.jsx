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
  Lock,
  Unlock,
  Pencil,
  Trash2,
  Image as ImageIcon,
  Save,
  Layers,
  BookOpen,
  Repeat,
} from 'lucide-react';
import {
  supabase,
  isSupabaseConfigured,
  uploadQuestionImage,
} from './supabaseClient.js';
import {
  QUESTION_POINTS,
  DEFAULT_COMPETITION_SETTINGS,
  DEFAULT_STAGES,
  DEFAULT_QUESTIONS,
} from './questions.js';
import { playTone } from './utils/sound';
import LifelinesAndWheel from './components/LifelinesAndWheel';

const ADMIN_PASSCODE = import.meta.env.VITE_ADMIN_PASSCODE || '2026';

function normalizeHierarchy(stageRows, questionRows) {
  const baseStages = DEFAULT_STAGES.map((st) => ({
    ...st,
    subjects: st.subjects.map((sub) => ({ ...sub })),
  }));

  if (Array.isArray(stageRows) && stageRows.length > 0) {
    for (const row of stageRows) {
      const sNum = Number(row.stage_number);
      const targetStage = baseStages.find((s) => s.stage_number === sNum);
      if (targetStage && typeof row.name === 'string' && row.name.trim()) {
        targetStage.name = row.name.trim();
      }
      if (targetStage && Array.isArray(row.subjects)) {
        for (const subRow of row.subjects) {
          const mNum = Number(subRow.subject_number);
          const targetSub = targetStage.subjects.find((m) => m.subject_number === mNum);
          if (targetSub && typeof subRow.name === 'string' && subRow.name.trim()) {
            targetSub.name = subRow.name.trim();
          }
        }
      }
    }
  }

  const normalizedQuestions = (
    Array.isArray(questionRows) && questionRows.length > 0 ? questionRows : DEFAULT_QUESTIONS
  ).map((q, idx) => {
    const stageNum = Math.min(12, Math.max(1, Number(q.stage_number) || 1));
    const subjectNum = Math.min(6, Math.max(1, Number(q.subject_number) || 1));
    const roundNum = Number(q.round_number) === 2 ? 2 : 1;
    const stObj = baseStages[stageNum - 1];
    const subObj = stObj?.subjects[subjectNum - 1];
    const opts = Array.isArray(q.options)
      ? q.options.map((o) => String(o)).filter(Boolean)
      : ['الخيار 1', 'الخيار 2'];
    const safeOpts = opts.length >= 2 ? opts : ['الخيار 1', 'الخيار 2'];
    const safeCorrect = Math.min(
      Math.max(0, Number(q.correct_index) || 0),
      safeOpts.length - 1
    );

    return {
      id: q.id || `q-${stageNum}-${subjectNum}-${roundNum}-${idx + 1}`,
      stage_number: stageNum,
      subject_number: subjectNum,
      round_number: roundNum,
      category: subObj?.name || q.category || `المادة ${subjectNum}`,
      difficulty: q.difficulty || (roundNum === 1 ? 'متوسط' : 'تحدي'),
      points: QUESTION_POINTS,
      question_text: q.question_text || '',
      options: safeOpts,
      correct_index: safeCorrect,
      hint: q.hint || '',
      image_url: q.image_url || '',
    };
  });

  return { stages: baseStages, questions: normalizedQuestions };
}

export default function App() {
  const [settings, setSettings] = useState(DEFAULT_COMPETITION_SETTINGS);
  const [stages, setStages] = useState(DEFAULT_STAGES);
  const [questions, setQuestions] = useState(DEFAULT_QUESTIONS);

  const [selectedStageNum, setSelectedStageNum] = useState(1);
  const [selectedSubjectNum, setSelectedSubjectNum] = useState(1);
  const [selectedRoundNum, setSelectedRoundNum] = useState(1);
  const [currentIndex, setCurrentIndex] = useState(0);

  const [selectedOption, setSelectedOption] = useState(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [timeLeft, setTimeLeft] = useState(DEFAULT_COMPETITION_SETTINGS.question_duration_sec);

  const [realtimeStatus, setRealtimeStatus] = useState(
    isSupabaseConfigured
      ? 'جاري الاتصال بـ Supabase...'
      : 'الوضع المحلي (أضف VITE_SUPABASE_PUBLISHABLE_KEY في متغيرات البيئة)'
  );

  const [isAdmin, setIsAdmin] = useState(false);
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [adminPassInput, setAdminPassInput] = useState('');
  const [adminError, setAdminError] = useState('');

  const [settingsDraft, setSettingsDraft] = useState({
    title: DEFAULT_COMPETITION_SETTINGS.title,
    subtitle: DEFAULT_COMPETITION_SETTINGS.subtitle,
    announcement: DEFAULT_COMPETITION_SETTINGS.announcement,
    accepting_answers: DEFAULT_COMPETITION_SETTINGS.accepting_answers,
    question_duration_sec: DEFAULT_COMPETITION_SETTINGS.question_duration_sec,
  });

  const [stageNameDraft, setStageNameDraft] = useState(DEFAULT_STAGES[0].name);
  const [subjectNameDraft, setSubjectNameDraft] = useState(DEFAULT_STAGES[0].subjects[0].name);

  const [showQuestionForm, setShowQuestionForm] = useState(false);
  const [editingQuestionId, setEditingQuestionId] = useState(null);
  const [questionForm, setQuestionForm] = useState({
    stage_number: 1,
    subject_number: 1,
    round_number: 1,
    difficulty: 'متوسط',
    question_text: '',
    options: ['', '', '', ''],
    correct_index: 0,
    hint: '',
    image_url: '',
  });
  const [uploadingImage, setUploadingImage] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');

  const currentStage = useMemo(
    () => stages.find((s) => s.stage_number === selectedStageNum) || stages[0],
    [stages, selectedStageNum]
  );

  const currentSubject = useMemo(
    () =>
      currentStage?.subjects.find((m) => m.subject_number === selectedSubjectNum) ||
      currentStage?.subjects[0],
    [currentStage, selectedSubjectNum]
  );

  useEffect(() => {
    if (currentStage) {
      setStageNameDraft(currentStage.name);
    }
    if (currentSubject) {
      setSubjectNameDraft(currentSubject.name);
    }
  }, [currentStage, currentSubject]);

  useEffect(() => {
    setSettingsDraft({
      title: settings.title || DEFAULT_COMPETITION_SETTINGS.title,
      subtitle: settings.subtitle || DEFAULT_COMPETITION_SETTINGS.subtitle,
      announcement: settings.announcement || '',
      accepting_answers: Boolean(settings.accepting_answers),
      question_duration_sec: Number(settings.question_duration_sec) || 25,
    });
  }, [settings]);

  const roundQuestions = useMemo(() => {
    return questions.filter(
      (q) =>
        q.stage_number === selectedStageNum &&
        q.subject_number === selectedSubjectNum &&
        q.round_number === selectedRoundNum
    );
  }, [questions, selectedStageNum, selectedSubjectNum, selectedRoundNum]);

  useEffect(() => {
    if (currentIndex >= roundQuestions.length) {
      setCurrentIndex(0);
    }
  }, [roundQuestions.length, currentIndex]);

  const activeQuestion = roundQuestions[currentIndex] || null;
  const hasAnswered = selectedOption !== null;

  async function refreshFromSupabase(mountedRef = { current: true }) {
    if (!supabase) return;

    const [{ data: settingsRows }, { data: stageRows }, { data: questionRows }] =
      await Promise.all([
        supabase.from('competition_settings').select('*').limit(1),
        supabase.from('competition_stages').select('*').order('stage_number', { ascending: true }),
        supabase.from('competition_questions').select('*').order('created_at', { ascending: true }),
      ]);

    if (!mountedRef.current) return;

    if (settingsRows && settingsRows.length > 0) {
      const remoteSettings = { ...DEFAULT_COMPETITION_SETTINGS, ...settingsRows[0] };
      setSettings(remoteSettings);
      if (typeof remoteSettings.question_duration_sec === 'number') {
        setTimeLeft(remoteSettings.question_duration_sec);
      }
      if (typeof remoteSettings.active_stage_index === 'number') {
        setSelectedStageNum(Math.min(12, Math.max(1, remoteSettings.active_stage_index + 1)));
      }
      if (typeof remoteSettings.active_subject_index === 'number') {
        setSelectedSubjectNum(Math.min(6, Math.max(1, remoteSettings.active_subject_index + 1)));
      }
      if (remoteSettings.active_round_number === 1 || remoteSettings.active_round_number === 2) {
        setSelectedRoundNum(remoteSettings.active_round_number);
      }
      if (typeof remoteSettings.active_question_index === 'number') {
        setCurrentIndex(Math.max(0, remoteSettings.active_question_index));
      }
    }

    const { stages: mergedStages, questions: mergedQuestions } = normalizeHierarchy(
      stageRows,
      questionRows
    );
    setStages(mergedStages);
    setQuestions(mergedQuestions);
  }

  useEffect(() => {
    const mountedRef = { current: true };
    if (!supabase) {
      return () => {
        mountedRef.current = false;
      };
    }

    refreshFromSupabase(mountedRef);

    const channel = supabase
      .channel('abaker-ajyal-full-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'competition_settings' },
        (payload) => {
          if (!mountedRef.current || !payload.new) return;
          const updated = { ...DEFAULT_COMPETITION_SETTINGS, ...payload.new };
          setSettings(updated);
          if (typeof updated.question_duration_sec === 'number') {
            setTimeLeft(updated.question_duration_sec);
          }
          if (typeof updated.active_stage_index === 'number') {
            setSelectedStageNum(Math.min(12, Math.max(1, updated.active_stage_index + 1)));
          }
          if (typeof updated.active_subject_index === 'number') {
            setSelectedSubjectNum(Math.min(6, Math.max(1, updated.active_subject_index + 1)));
          }
          if (updated.active_round_number === 1 || updated.active_round_number === 2) {
            setSelectedRoundNum(updated.active_round_number);
          }
          if (typeof updated.active_question_index === 'number') {
            setCurrentIndex(Math.max(0, updated.active_question_index));
            setSelectedOption(null);
            setShowHint(false);
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'competition_stages' },
        () => {
          refreshFromSupabase(mountedRef);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'competition_questions' },
        () => {
          refreshFromSupabase(mountedRef);
        }
      )
      .subscribe((status) => {
        if (!mountedRef.current) return;
        if (status === 'SUBSCRIBED') {
          setRealtimeStatus('متصل لحظياً بـ Supabase Realtime');
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          setRealtimeStatus('تعذر الاتصال اللحظي — تحقق من إعدادات Realtime');
        }
      });

    return () => {
      mountedRef.current = false;
      supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    if (!settings.is_live || !settings.accepting_answers || hasAnswered || !activeQuestion) {
      return;
    }
    if (timeLeft <= 0) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [settings.is_live, settings.accepting_answers, hasAnswered, timeLeft, activeQuestion]);

  const progressPercent = useMemo(() => {
    if (!roundQuestions.length) return 0;
    return Math.round(((currentIndex + 1) / roundQuestions.length) * 100);
  }, [currentIndex, roundQuestions.length]);

  function handleSelectOption(idx) {
    if (!activeQuestion || hasAnswered || !settings.accepting_answers || timeLeft <= 0) {
      return;
    }
    setSelectedOption(idx);
    if (idx === activeQuestion.correct_index) {
      playTone('correct');
      setScore((prev) => prev + QUESTION_POINTS);
      setStreak((prev) => prev + 1);
    } else {
      playTone('wrong');
      setStreak(0);
    }
  }

  function handleNextQuestion() {
    if (!roundQuestions.length) return;
    playTone('click');
    const nextIdx = (currentIndex + 1) % roundQuestions.length;
    setCurrentIndex(nextIdx);
    setSelectedOption(null);
    setShowHint(false);
    setTimeLeft(settings.question_duration_sec || 25);
  }

  function handleResetGame() {
    playTone('click');
    setCurrentIndex(0);
    setSelectedOption(null);
    setScore(0);
    setStreak(0);
    setShowHint(false);
    setTimeLeft(settings.question_duration_sec || 25);
    setSaveMessage('');
  }

  function handleAdminUnlockSubmit(e) {
    e.preventDefault();
    if (adminPassInput.trim() === ADMIN_PASSCODE) {
      setIsAdmin(true);
      setShowAdminModal(false);
      setAdminPassInput('');
      setAdminError('');
      setSaveMessage('تم تفعيل وضع الإدارة للمديرة.');
    } else {
      setAdminError('رمز الإدارة غير صحيح.');
    }
  }

  async function handleSaveSettings(e) {
    e.preventDefault();
    if (!isAdmin) return;
    const nextSettings = {
      ...settings,
      title: settingsDraft.title.trim() || DEFAULT_COMPETITION_SETTINGS.title,
      subtitle: settingsDraft.subtitle.trim() || DEFAULT_COMPETITION_SETTINGS.subtitle,
      announcement: settingsDraft.announcement.trim(),
      accepting_answers: Boolean(settingsDraft.accepting_answers),
      question_duration_sec: Math.max(5, Number(settingsDraft.question_duration_sec) || 25),
      updated_at: new Date().toISOString(),
    };
    setSettings(nextSettings);
    setTimeLeft(nextSettings.question_duration_sec);

    if (supabase) {
      const { error } = await supabase
        .from('competition_settings')
        .upsert(nextSettings, { onConflict: 'id' });
      if (error) {
        setSaveMessage(`تم التحديث محلياً؛ تعذر الحفظ في Supabase: ${error.message}`);
        return;
      }
    }
    setSaveMessage('تم حفظ إعدادات المسابقة ومزامنتها لحظياً.');
  }

  async function persistStageAndSubjects(updatedStageObj) {
    setStages((prev) =>
      prev.map((st) => (st.stage_number === updatedStageObj.stage_number ? updatedStageObj : st))
    );
    setQuestions((prev) =>
      prev.map((q) => {
        if (q.stage_number !== updatedStageObj.stage_number) return q;
        const matchedSub = updatedStageObj.subjects.find(
          (m) => m.subject_number === q.subject_number
        );
        return matchedSub ? { ...q, category: matchedSub.name } : q;
      })
    );

    if (supabase) {
      const { error } = await supabase.from('competition_stages').upsert(
        {
          id: updatedStageObj.id,
          stage_number: updatedStageObj.stage_number,
          name: updatedStageObj.name,
          subjects: updatedStageObj.subjects,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'stage_number' }
      );
      if (error) {
        setSaveMessage(`تعذر حفظ الاسم في Supabase: ${error.message}`);
        return;
      }
    }
    setSaveMessage('تم حفظ التسمية الجديدة ومزامنتها مع قاعدة البيانات.');
  }

  async function handleSaveStageName(e) {
    e.preventDefault();
    if (!isAdmin || !currentStage || !stageNameDraft.trim()) return;
    const updatedStage = {
      ...currentStage,
      name: stageNameDraft.trim(),
    };
    await persistStageAndSubjects(updatedStage);
  }

  async function handleSaveSubjectName(e) {
    e.preventDefault();
    if (!isAdmin || !currentStage || !currentSubject || !subjectNameDraft.trim()) return;
    const updatedSubjects = currentStage.subjects.map((sub) =>
      sub.subject_number === currentSubject.subject_number
        ? { ...sub, name: subjectNameDraft.trim() }
        : sub
    );
    const updatedStage = {
      ...currentStage,
      subjects: updatedSubjects,
    };
    await persistStageAndSubjects(updatedStage);
  }

  function openNewQuestionModal() {
    if (!isAdmin) return;
    setEditingQuestionId(null);
    setQuestionForm({
      stage_number: selectedStageNum,
      subject_number: selectedSubjectNum,
      round_number: selectedRoundNum,
      difficulty: selectedRoundNum === 1 ? 'متوسط' : 'تحدي',
      question_text: '',
      options: ['', '', '', ''],
      correct_index: 0,
      hint: '',
      image_url: '',
    });
    setShowQuestionForm(true);
    setSaveMessage('');
  }

  function openEditQuestionModal(q) {
    if (!isAdmin || !q) return;
    const paddedOptions = [0, 1, 2, 3].map((i) => q.options[i] || '');
    setEditingQuestionId(q.id);
    setQuestionForm({
      stage_number: q.stage_number,
      subject_number: q.subject_number,
      round_number: q.round_number,
      difficulty: q.difficulty || 'متوسط',
      question_text: q.question_text || '',
      options: paddedOptions,
      correct_index: q.correct_index || 0,
      hint: q.hint || '',
      image_url: q.image_url || '',
    });
    setShowQuestionForm(true);
    setSaveMessage('');
  }

  async function handleQuestionImageChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (supabase) {
      setUploadingImage(true);
      const { publicUrl, error } = await uploadQuestionImage(file);
      setUploadingImage(false);
      if (error || !publicUrl) {
        setSaveMessage(
          `تعذر رفع الصورة إلى Supabase Storage: ${error?.message || 'تأكد من إنشاء bucket باسم question-images'}`
        );
        return;
      }
      setQuestionForm((prev) => ({ ...prev, image_url: publicUrl }));
      setSaveMessage('تم رفع صورة السؤال بنجاح.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setQuestionForm((prev) => ({ ...prev, image_url: reader.result }));
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleSaveQuestion(e) {
    e.preventDefault();
    if (!isAdmin) return;

    const cleanedOptions = questionForm.options.map((o) => o.trim()).filter(Boolean);
    if (!questionForm.question_text.trim() || cleanedOptions.length < 2) {
      setSaveMessage('يرجى كتابة نص السؤال وخيارين على الأقل.');
      return;
    }

    const sNum = Number(questionForm.stage_number) || 1;
    const mNum = Number(questionForm.subject_number) || 1;
    const rNum = Number(questionForm.round_number) === 2 ? 2 : 1;
    const stObj = stages.find((s) => s.stage_number === sNum);
    const subObj = stObj?.subjects.find((m) => m.subject_number === mNum);

    const payloadItem = {
      id: editingQuestionId || `q-s${sNum}-m${mNum}-r${rNum}-${Date.now()}`,
      stage_number: sNum,
      subject_number: mNum,
      round_number: rNum,
      category: subObj?.name || `المادة ${mNum}`,
      difficulty: questionForm.difficulty || 'متوسط',
      points: QUESTION_POINTS,
      question_text: questionForm.question_text.trim(),
      options: cleanedOptions,
      correct_index: Math.min(
        Math.max(0, Number(questionForm.correct_index) || 0),
        cleanedOptions.length - 1
      ),
      hint: questionForm.hint.trim(),
      image_url: questionForm.image_url.trim(),
    };

    if (editingQuestionId) {
      setQuestions((prev) => prev.map((item) => (item.id === editingQuestionId ? payloadItem : item)));
      if (supabase) {
        const { error } = await supabase
          .from('competition_questions')
          .update(payloadItem)
          .eq('id', editingQuestionId);
        if (error) {
          setSaveMessage(`تم التعديل محلياً؛ تعذر الحفظ في Supabase: ${error.message}`);
        } else {
          setSaveMessage('تم تحديث السؤال في Supabase وسيظهر للمتسابقين لحظياً.');
        }
      } else {
        setSaveMessage('تم تحديث السؤال.');
      }
    } else {
      setQuestions((prev) => [...prev, payloadItem]);
      if (supabase) {
        const { error } = await supabase.from('competition_questions').insert([payloadItem]);
        if (error) {
          setSaveMessage(`تمت الإضافة محلياً؛ تعذر الحفظ في Supabase: ${error.message}`);
        } else {
          setSaveMessage('تمت إضافة السؤال إلى Supabase وسيظهر للجميع لحظياً.');
        }
      } else {
        setSaveMessage('تمت إضافة السؤال محلياً.');
      }
    }

    setShowQuestionForm(false);
    setEditingQuestionId(null);
  }

  async function handleDeleteQuestion(qId) {
    if (!isAdmin || !qId) return;
    setQuestions((prev) => prev.filter((item) => item.id !== qId));
    if (supabase) {
      const { error } = await supabase.from('competition_questions').delete().eq('id', qId);
      if (error) {
        setSaveMessage(`تعذر الحذف من Supabase: ${error.message}`);
        return;
      }
    }
    setSaveMessage('تم حذف السؤال.');
  }

  return (
    <div dir="rtl" className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-6">
      <div className="max-w-5xl mx-auto space-y-5">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-slate-900 border border-slate-800 p-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl md:text-2xl font-extrabold text-white">
                {settings.title || DEFAULT_COMPETITION_SETTINGS.title}
              </h1>
              <p className="text-xs md:text-sm text-slate-400">
                {settings.subtitle || DEFAULT_COMPETITION_SETTINGS.subtitle}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-950 text-emerald-300 border border-emerald-700/50">
              {supabase ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
              {realtimeStatus}
            </span>

            {isAdmin ? (
              <>
                <button
                  type="button"
                  onClick={openNewQuestionModal}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-bold bg-emerald-600 hover:bg-emerald-500 text-white"
                >
                  <PlusCircle className="w-4 h-4" />
                  إضافة سؤال
                </button>
                <button
                  type="button"
                  onClick={() => setIsAdmin(false)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40"
                >
                  <Lock className="w-4 h-4" />
                  وضع المديرة نشط (خروج)
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setShowAdminModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-bold bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700"
              >
                <Unlock className="w-4 h-4" />
                دخول المديرة
              </button>
            )}

            <button
              type="button"
              onClick={handleResetGame}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
            >
              <RotateCcw className="w-4 h-4" />
              إعادة ضبط
            </button>
          </div>
        </header>

        {settings.announcement && (
          <div className="flex items-center gap-2 rounded-xl bg-amber-500/15 border border-amber-400/30 px-4 py-2.5 text-sm text-amber-200">
            <Radio className="w-4 h-4 shrink-0" />
            <span>{settings.announcement}</span>
          </div>
        )}

        {saveMessage && (
          <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-900 border border-sky-500/40 px-4 py-2.5 text-sm text-sky-200">
            <span>{saveMessage}</span>
            <button type="button" onClick={() => setSaveMessage('')} className="text-xs underline text-slate-300">
              إخفاء
            </button>
          </div>
        )}

        <section className="grid grid-cols-1 md:grid-cols-3 gap-3 rounded-2xl bg-slate-900 border border-slate-800 p-4">
          <label className="space-y-1 text-xs text-slate-300">
            <span className="flex items-center gap-1 font-bold">
              <Layers className="w-3.5 h-3.5 text-amber-400" />
              المرحلة
            </span>
            <select
              value={selectedStageNum}
              onChange={(e) => {
                setSelectedStageNum(Number(e.target.value));
                setCurrentIndex(0);
                setSelectedOption(null);
              }}
              className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
            >
              {stages.map((st) => (
                <option key={st.stage_number} value={st.stage_number}>
                  {st.name}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1 text-xs text-slate-300">
            <span className="flex items-center gap-1 font-bold">
              <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
              المادة
            </span>
            <select
              value={selectedSubjectNum}
              onChange={(e) => {
                setSelectedSubjectNum(Number(e.target.value));
                setCurrentIndex(0);
                setSelectedOption(null);
              }}
              className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
            >
              {(currentStage?.subjects || []).map((sub) => (
                <option key={sub.subject_number} value={sub.subject_number}>
                  {sub.name}
                </option>
              ))}
            </select>
          </label>

          <div className="space-y-1 text-xs text-slate-300">
            <span className="flex items-center gap-1 font-bold">
              <Repeat className="w-3.5 h-3.5 text-sky-400" />
              الجولة
            </span>
            <div className="grid grid-cols-2 gap-2">
              {[1, 2].map((rNum) => (
                <button
                  key={rNum}
                  type="button"
                  onClick={() => {
                    setSelectedRoundNum(rNum);
                    setCurrentIndex(0);
                    setSelectedOption(null);
                  }}
                  className={`rounded-xl py-2 text-sm font-bold border ${
                    selectedRoundNum === rNum
                      ? 'bg-amber-500 text-slate-950 border-amber-400'
                      : 'bg-slate-950 text-slate-300 border-slate-700'
                  }`}
                >
                  الجولة {rNum}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-3 flex items-center gap-3">
            <Trophy className="w-5 h-5 text-amber-400" />
            <div>
              <div className="text-xs text-slate-400">النقاط</div>
              <div className="text-lg font-extrabold">{score}</div>
            </div>
          </div>
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-3 flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <div>
              <div className="text-xs text-slate-400">السلسلة</div>
              <div className="text-lg font-extrabold">{streak}</div>
            </div>
          </div>
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-3 flex items-center gap-3">
            <Timer className="w-5 h-5 text-sky-400" />
            <div>
              <div className="text-xs text-slate-400">الوقت المتبقي</div>
              <div className="text-lg font-extrabold">{timeLeft} ث</div>
            </div>
          </div>
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-3">
            <div className="flex justify-between text-xs text-slate-400 mb-1">
              <span>التقدم</span>
              <span>{progressPercent}%</span>
            </div>
            <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
              <div className="h-full bg-amber-400 transition-all" style={{ width: `${progressPercent}%` }} />
            </div>
          </div>
        </section>

        <main className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
          {activeQuestion ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs">
                  <span className="px-2.5 py-1 rounded-lg bg-slate-800 text-amber-300 font-bold">
                    {activeQuestion.category}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300">
                    {activeQuestion.difficulty}
                  </span>
                </div>

                {isAdmin && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditQuestionModal(activeQuestion)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-sky-600/20 text-sky-300 border border-sky-500/40"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      تعديل
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteQuestion(activeQuestion.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-rose-600/20 text-rose-300 border border-rose-500/40"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      حذف
                    </button>
                  </div>
                )}
              </div>

              <h2 className="text-lg md:text-xl font-bold leading-relaxed text-white">
                {activeQuestion.question_text}
              </h2>

              {activeQuestion.image_url && (
                <img
                  src={activeQuestion.image_url}
                  alt="صورة السؤال"
                  className="max-h-72 rounded-xl border border-slate-700 object-contain bg-slate-950"
                />
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {activeQuestion.options.map((opt, idx) => {
                  const isSelected = selectedOption === idx;
                  const isCorrect = idx === activeQuestion.correct_index;
                  let btnStyle = 'bg-slate-950 border-slate-700 hover:border-amber-400 text-slate-100';

                  if (hasAnswered) {
                    if (isCorrect) btnStyle = 'bg-emerald-950 border-emerald-500 text-emerald-200';
                    else if (isSelected) btnStyle = 'bg-rose-950 border-rose-500 text-rose-200';
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={hasAnswered || !settings.accepting_answers || timeLeft <= 0}
                      onClick={() => handleSelectOption(idx)}
                      className={`flex items-center justify-between gap-2 rounded-xl border p-3.5 text-right text-sm font-semibold transition ${btnStyle}`}
                    >
                      <span>{opt}</span>
                      {hasAnswered && isCorrect && <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />}
                      {hasAnswered && isSelected && !isCorrect && <XCircle className="w-5 h-5 text-rose-400 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              <LifelinesAndWheel
                question={activeQuestion}
                onAddTime={(seconds) => setTimeLeft((prev) => prev + seconds)}
              />

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    playTone('lifeline');
                    setShowHint((prev) => !prev);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-amber-300"
                >
                  <Lightbulb className="w-4 h-4" />
                  {showHint ? 'إخفاء التلميح السريع' : 'تلميح سريع'}
                </button>

                <button
                  type="button"
                  onClick={handleNextQuestion}
                  className="px-4 py-2 rounded-xl text-sm font-bold bg-amber-500 hover:bg-amber-400 text-slate-950"
                >
                  السؤال التالي
                </button>
              </div>

              {showHint && (
                <div className="rounded-xl bg-slate-950 border border-amber-500/30 p-3 text-sm text-amber-200">
                  {activeQuestion.hint || 'لا يوجد تلميح مسجل لهذا السؤال.'}
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-10 text-slate-400">لا توجد أسئلة في هذه الجولة حالياً.</div>
          )}
        </main>

        {isAdmin && (
          <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <form
              onSubmit={handleSaveSettings}
              className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3"
            >
              <h3 className="font-bold text-amber-300 flex items-center gap-2">
                <Save className="w-4 h-4" />
                إعدادات المسابقة (للمديرة فقط)
              </h3>
              <input
                type="text"
                value={settingsDraft.title}
                onChange={(e) => setSettingsDraft((p) => ({ ...p, title: e.target.value }))}
                placeholder="عنوان المسابقة"
                className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={settingsDraft.subtitle}
                onChange={(e) => setSettingsDraft((p) => ({ ...p, subtitle: e.target.value }))}
                placeholder="الوصف الفرعي"
                className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={settingsDraft.announcement}
                onChange={(e) => setSettingsDraft((p) => ({ ...p, announcement: e.target.value }))}
                placeholder="شريط الإعلان"
                className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm"
              />
              <div className="flex items-center justify-between gap-3">
                <label className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={settingsDraft.accepting_answers}
                    onChange={(e) =>
                      setSettingsDraft((p) => ({ ...p, accepting_answers: e.target.checked }))
                    }
                  />
                  استقبال الإجابات
                </label>
                <input
                  type="number"
                  min={5}
                  value={settingsDraft.question_duration_sec}
                  onChange={(e) =>
                    setSettingsDraft((p) => ({ ...p, question_duration_sec: e.target.value }))
                  }
                  className="w-24 rounded-xl bg-slate-950 border border-slate-700 px-3 py-1.5 text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold py-2 text-sm"
              >
                حفظ الإعدادات
              </button>
            </form>

            <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-4">
              <form onSubmit={handleSaveStageName} className="space-y-2">
                <h3 className="font-bold text-emerald-300 text-sm">تعديل اسم المرحلة الحالية</h3>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={stageNameDraft}
                    onChange={(e) => setStageNameDraft(e.target.value)}
                    className="flex-1 rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-sm font-bold"
                  >
                    حفظ
                  </button>
                </div>
              </form>

              <form onSubmit={handleSaveSubjectName} className="space-y-2">
                <h3 className="font-bold text-sky-300 text-sm">تعديل اسم المادة الحالية</h3>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={subjectNameDraft}
                    onChange={(e) => setSubjectNameDraft(e.target.value)}
                    className="flex-1 rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-sky-600 hover:bg-sky-500 px-4 py-2 text-sm font-bold"
                  >
                    حفظ
                  </button>
                </div>
              </form>
            </div>
          </section>
        )}

        {showAdminModal && (
          <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
            <form
              onSubmit={handleAdminUnlockSubmit}
              className="w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-700 p-5 space-y-3"
            >
              <h3 className="font-bold text-lg text-amber-300">دخول وضع المديرة</h3>
              <input
                type="password"
                value={adminPassInput}
                onChange={(e) => setAdminPassInput(e.target.value)}
                placeholder="أدخلي رمز الإدارة"
                className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm"
              />
              {adminError && <p className="text-xs text-rose-400">{adminError}</p>}
              <div className="flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setShowAdminModal(false);
                    setAdminError('');
                  }}
                  className="px-3 py-2 rounded-xl bg-slate-800 text-sm"
                >
                  إلغاء
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold text-sm">
                  دخول
                </button>
              </div>
            </form>
          </div>
        )}

        {showQuestionForm && (
          <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 overflow-y-auto">
            <form
              onSubmit={handleSaveQuestion}
              className="w-full max-w-xl rounded-2xl bg-slate-900 border border-slate-700 p-5 space-y-3 my-auto"
            >
              <h3 className="font-bold text-lg text-emerald-300">
                {editingQuestionId ? 'تعديل سؤال' : 'إضافة سؤال جديد'}
              </h3>

              <div className="grid grid-cols-3 gap-2">
                <select
                  value={questionForm.stage_number}
                  onChange={(e) => setQuestionForm((p) => ({ ...p, stage_number: Number(e.target.value) }))}
                  className="rounded-xl bg-slate-950 border border-slate-700 px-2 py-2 text-xs"
                >
                  {stages.map((st) => (
                    <option key={st.stage_number} value={st.stage_number}>
                      {st.name}
                    </option>
                  ))}
                </select>
                <select
                  value={questionForm.subject_number}
                  onChange={(e) => setQuestionForm((p) => ({ ...p, subject_number: Number(e.target.value) }))}
                  className="rounded-xl bg-slate-950 border border-slate-700 px-2 py-2 text-xs"
                >
                  {(stages[questionForm.stage_number - 1]?.subjects || []).map((sub) => (
                    <option key={sub.subject_number} value={sub.subject_number}>
                      {sub.name}
                    </option>
                  ))}
                </select>
                <select
                  value={questionForm.round_number}
                  onChange={(e) => setQuestionForm((p) => ({ ...p, round_number: Number(e.target.value) }))}
                  className="rounded-xl bg-slate-950 border border-slate-700 px-2 py-2 text-xs"
                >
                  <option value={1}>الجولة 1</option>
                  <option value={2}>الجولة 2</option>
                </select>
              </div>

              <textarea
                rows={3}
                value={questionForm.question_text}
                onChange={(e) => setQuestionForm((p) => ({ ...p, question_text: e.target.value }))}
                placeholder="نص السؤال"
                className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm"
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {questionForm.options.map((opt, idx) => (
                  <input
                    key={idx}
                    type="text"
                    value={opt}
                    onChange={(e) => {
                      const nextOpts = [...questionForm.options];
                      nextOpts[idx] = e.target.value;
                      setQuestionForm((p) => ({ ...p, options: nextOpts }));
                    }}
                    placeholder={`الخيار ${idx + 1}`}
                    className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm"
                  />
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <select
                  value={questionForm.correct_index}
                  onChange={(e) => setQuestionForm((p) => ({ ...p, correct_index: Number(e.target.value) }))}
                  className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm"
                >
                  <option value={0}>الإجابة الصحيحة: الخيار 1</option>
                  <option value={1}>الإجابة الصحيحة: الخيار 2</option>
                  <option value={2}>الإجابة الصحيحة: الخيار 3</option>
                  <option value={3}>الإجابة الصحيحة: الخيار 4</option>
                </select>
                <input
                  type="text"
                  value={questionForm.hint}
                  onChange={(e) => setQuestionForm((p) => ({ ...p, hint: e.target.value }))}
                  placeholder="تلميح السؤال (اختياري)"
                  className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm"
                />
              </div>

              <div className="space-y-2">
                <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <ImageIcon className="w-4 h-4 text-amber-400" />
                  {uploadingImage ? 'جاري رفع الصورة...' : 'رفع صورة للسؤال'}
                  <input type="file" accept="image/*" onChange={handleQuestionImageChange} className="hidden" />
                </label>
                <input
                  type="text"
                  value={questionForm.image_url}
                  onChange={(e) => setQuestionForm((p) => ({ ...p, image_url: e.target.value }))}
                  placeholder="أو رابط صورة مباشر"
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex gap-2 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowQuestionForm(false);
                    setEditingQuestionId(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-sm"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm"
                >
                  حفظ السؤال
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
