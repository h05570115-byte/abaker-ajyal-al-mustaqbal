import React, 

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

const ADMIN_PASSCODE = import.meta.env.VITE_ADMIN_PASSCODE || '2026';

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

  // الإجابة المختارة من المتسابق فقط؛ لا يتم كشف الإجابة الصحيحة قبل الإجابة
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

  // صلاحيات الإدارة للمديرة فقط؛ المتسابقون للعرض والإجابة فقط
  const [isAdmin, setIsAdmin] = useState(false);
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [adminPassInput, setAdminPassInput] = useState('');
  const [adminError, setAdminError] = useState('');

  // إعدادات المسابقة والأسماء للمديرة فقط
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

  // مؤقت السؤال بدون أي مكافآت زمنية أو نقاط إضافية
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
      // 5 نقاط ثابتة فقط بدون أي نقاط إضافية أو مكافآت وقت
      setScore((prev) => prev + QUESTION_POINTS);
      setStreak((prev) => prev + 1);
    } else {
      setStreak(0);
    }
  }

  function handleNextQuestion() {
    if (!roundQuestions.length) return;
    const nextIdx = (currentIndex + 1) % roundQuestions.length;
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
        setSaveMessage('تمت إضافة السؤال.');
      }
    }

    setSelectedStageNum(sNum);
    setSelectedSubjectNum(mNum);
    setSelectedRoundNum(rNum);
    setSelectedOption(null);
    setShowHint(false);
    setShowQuestionForm(false);
    setEditingQuestionId(null);
  }

  async function handleDeleteQuestion(questionId) {
    if (!isAdmin || !questionId) return;
    setQuestions((prev) => prev.filter((q) => q.id !== questionId));
    setSelectedOption(null);
    setShowHint(false);

    if (supabase) {
      const { error } = await supabase
        .from('competition_questions')
        .delete()
        .eq('id', questionId);
      if (error) {
        setSaveMessage(`حُذف السؤال محلياً؛ تعذر الحذف من Supabase: ${error.message}`);
        return;
      }
    }
    setSaveMessage('تم حذف السؤال بنجاح.');
  }

  return (
    <div className="min-h-screen arena-grid-bg text-slate-100 flex flex-col">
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
              {isSupabaseConfigured ? (
                <Wifi className="w-3.5 h-3.5" />
              ) : (
                <WifiOff className="w-3.5 h-3.5" />
              )}
              {realtimeStatus}
            </span>

            {isAdmin ? (
              <>
                <button
                  type="button"
                  onClick={openNewQuestionModal}
                  className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold px-3.5 py-2 rounded-xl bg-cyan-400/15 text-cyan-300 border border-cyan-400/40 hover:bg-cyan-400/25 transition"
                >
                  <PlusCircle className="w-4 h-4" />
                  إضافة سؤال
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsAdmin(false);
                    setShowQuestionForm(false);
                    setSaveMessage('تم الخروج من وضع الإدارة؛ العرض الآن للمتسابقين.');
                  }}
                  className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold px-3.5 py-2 rounded-xl bg-amber-400/15 text-amber-300 border border-amber-400/40 hover:bg-amber-400/25 transition"
                >
                  <Unlock className="w-4 h-4" />
                  وضع المديرة نشط (خروج)
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setAdminError('');
                  setShowAdminModal(true);
                }}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold px-3.5 py-2 rounded-xl bg-slate-800/90 text-slate-200 border border-slate-700 hover:border-amber-400/50 transition"
              >
                <Lock className="w-4 h-4 text-amber-400" />
                دخول المديرة
              </button>
            )}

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

      {settings.announcement && (
        <div className="bg-gradient-to-r from-amber-500/15 via-amber-400/10 to-cyan-500/15 border-b border-amber-400/20">
          <div className="max-w-6xl mx-auto px-4 py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm text-amber-200">
            <div className="flex items-center gap-2 font-semibold">
              <Radio className="w-4 h-4 text-amber-400 shrink-0 animate-pulse" />
              <span>{settings.announcement}</span>
            </div>
            <span className="hidden sm:inline-block text-xs px-2.5 py-0.5 rounded-full bg-slate-900/70 border border-slate-700 text-slate-300">
              {currentStage?.name} • {currentSubject?.name} •{' '}
              {selectedRoundNum === 1 ? 'الجولة الأولى' : 'الجولة الثانية'}
            </span>
          </div>
        </div>
      )}

      {showAdminModal && !isAdmin && (
        <div className="fixed inset-0 z-40 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleAdminUnlockSubmit}
            className="w-full max-w-md rounded-3xl bg-[#0e1627] border border-amber-400/30 p-6 shadow-glowGold space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-extrabold text-amber-300">
                تسجيل دخول المديرة للإدارة والتعديل
              </h2>
              <button
                type="button"
                onClick={() => setShowAdminModal(false)}
                className="text-xs text-slate-400 hover:text-white"
              >
                إغلاق
              </button>
            </div>
            <p className="text-xs text-slate-400">
              إضافة وتعديل وحذف الأسئلة وتعديل الإعدادات والأسماء متاح للمديرة فقط؛ المتسابقون للعرض والإجابة فقط.
            </p>
            <div>
              <label className="block text-xs text-slate-300 mb-1">رمز الإدارة</label>
              <input
                type="password"
                required
                value={adminPassInput}
                onChange={(e) => setAdminPassInput(e.target.value)}
                placeholder="أدخل رمز الإدارة"
                className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3.5 py-2.5 text-sm focus:outline-none focus:border-amber-400"
              />
            </div>
            {adminError && <p className="text-xs text-rose-400 font-semibold">{adminError}</p>}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAdminModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-200 text-xs font-bold"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 text-xs font-extrabold"
              >
                تفعيل وضع المديرة
              </button>
            </div>
          </form>
        </div>
      )}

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

        {/* لوحة إعدادات المسابقة للمديرة فقط */}
        {isAdmin && (
          <form
            onSubmit={handleSaveSettings}
            className="rounded-3xl bg-[#0e1627] border border-amber-400/30 p-4 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm sm:text-base font-extrabold text-amber-300">
                إعدادات المسابقة (للمديرة فقط)
              </h2>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold hover:brightness-105 transition"
              >
                <Save className="w-3.5 h-3.5" />
                حفظ الإعدادات
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs text-slate-300 mb-1">عنوان المسابقة</label>
                <input
                  type="text"
                  value={settingsDraft.title}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, title: e.target.value })}
                  className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs sm:text-sm focus:outline-none focus:border-amber-400"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">الوصف الفرعي</label>
                <input
                  type="text"
                  value={settingsDraft.subtitle}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, subtitle: e.target.value })}
                  className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs sm:text-sm focus:outline-none focus:border-amber-400"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">شريط الإعلان</label>
                <input
                  type="text"
                  value={settingsDraft.announcement}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, announcement: e.target.value })
                  }
                  className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs sm:text-sm focus:outline-none focus:border-amber-400"
                />
              </div>
              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <label className="block text-xs text-slate-300 mb-1">مدة السؤال (ث)</label>
                  <input
                    type="number"
                    min="5"
                    max="300"
                    value={settingsDraft.question_duration_sec}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        question_duration_sec: Number(e.target.value) || 25,
                      })
                    }
                    className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs sm:text-sm focus:outline-none focus:border-amber-400"
                  />
                </div>
                <label className="inline-flex items-center gap-1.5 text-xs text-slate-200 pb-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settingsDraft.accepting_answers}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, accepting_answers: e.target.checked })
                    }
                    className="rounded border-slate-600"
                  />
                  <span>استقبال الإجابات</span>
                </label>
              </div>
            </div>
          </form>
        )}

        <section className="rounded-3xl bg-[#0e1627] border border-slate-800/90 p-4 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-amber-300 font-extrabold text-sm sm:text-base">
              <Layers className="w-4 h-4" />
              <span>المراحل (12 مرحلة)</span>
            </div>
            <span className="text-xs text-slate-400">
              المرحلة المختارة: <strong className="text-white">{currentStage?.name}</strong>
            </span>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
            {stages.map((st) => {
              const active = st.stage_number === selectedStageNum;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    setSelectedStageNum(st.stage_number);
                    setSelectedSubjectNum(1);
                    setSelectedRoundNum(1);
                    setCurrentIndex(0);
                    setSelectedOption(null);
                    setShowHint(false);
                  }}
                  className={`px-3 py-2 rounded-xl text-xs font-bold border transition truncate ${
                    active
                      ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-glowGold'
                      : 'bg-[#131d33] text-slate-200 border-slate-700/80 hover:border-amber-400/50'
                  }`}
                >
                  {st.name}
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-slate-800 space-y-2.5">
            <div className="flex items-center gap-2 text-cyan-300 font-extrabold text-xs sm:text-sm">
              <BookOpen className="w-4 h-4" />
              <span>مواد {currentStage?.name} (6 مواد)</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              {currentStage?.subjects.map((sub) => {
                const active = sub.subject_number === selectedSubjectNum;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => {
                      setSelectedSubjectNum(sub.subject_number);
                      setSelectedRoundNum(1);
                      setCurrentIndex(0);
                      setSelectedOption(null);
                      setShowHint(false);
                    }}
                    className={`px-3 py-2 rounded-xl text-xs font-bold border transition truncate ${
                      active
                        ? 'bg-cyan-400 text-slate-950 border-cyan-300 shadow-glowCyan'
                        : 'bg-[#131d33] text-slate-200 border-slate-700/80 hover:border-cyan-400/50'
                    }`}
                  >
                    {sub.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-200">
              <Repeat className="w-4 h-4 text-amber-400" />
              <span>الجولات:</span>
              {[1, 2].map((rNum) => {
                const active = selectedRoundNum === rNum;
                return (
                  <button
                    key={rNum}
                    type="button"
                    onClick={() => {
                      setSelectedRoundNum(rNum);
                      setCurrentIndex(0);
                      setSelectedOption(null);
                      setShowHint(false);
                    }}
                    className={`px-4 py-1.5 rounded-xl text-xs font-extrabold border transition ${
                      active
                        ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 border-amber-300'
                        : 'bg-[#131d33] text-slate-300 border-slate-700 hover:border-amber-400/40'
                    }`}
                  >
                    {rNum === 1 ? 'الجولة الأولى' : 'الجولة الثانية'}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {roundQuestions.map((q, idx) => (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => {
                    setCurrentIndex(idx);
                    setSelectedOption(null);
                    setShowHint(false);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                    currentIndex === idx
                      ? 'bg-cyan-400/20 text-cyan-200 border-cyan-400'
                      : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                  }`}
                >
                  سؤال {idx + 1}
                </button>
              ))}
            </div>
          </div>

          {isAdmin && (
            <div className="pt-3 border-t border-slate-800/90 grid grid-cols-1 md:grid-cols-2 gap-3">
              <form onSubmit={handleSaveStageName} className="flex items-center gap-2">
                <input
                  type="text"
                  value={stageNameDraft}
                  onChange={(e) => setStageNameDraft(e.target.value)}
                  placeholder="تعديل اسم المرحلة"
                  className="flex-1 rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs sm:text-sm focus:outline-none focus:border-amber-400"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold hover:brightness-105 transition shrink-0"
                >
                  <Save className="w-3.5 h-3.5" />
                  حفظ اسم المرحلة
                </button>
              </form>

              <form onSubmit={handleSaveSubjectName} className="flex items-center gap-2">
                <input
                  type="text"
                  value={subjectNameDraft}
                  onChange={(e) => setSubjectNameDraft(e.target.value)}
                  placeholder="تعديل اسم المادة"
                  className="flex-1 rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs sm:text-sm focus:outline-none focus:border-cyan-400"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-400 text-slate-950 text-xs font-extrabold hover:brightness-105 transition shrink-0"
                >
                  <Save className="w-3.5 h-3.5" />
                  حفظ اسم المادة
                </button>
              </form>
            </div>
          )}
        </section>

        {isAdmin && showQuestionForm && (
          <form
            onSubmit={handleSaveQuestion}
            className="rounded-3xl bg-[#0e1627] border border-cyan-400/30 p-5 sm:p-6 shadow-glowCyan space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-extrabold text-cyan-300">
                {editingQuestionId
                  ? 'تعديل السؤال الحالي (قيمة السؤال: 5 نقاط)'
                  : 'إضافة سؤال جديد (قيمة السؤال: 5 نقاط)'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setShowQuestionForm(false);
                  setEditingQuestionId(null);
                }}
                className="text-xs text-slate-400 hover:text-white"
              >
                إغلاق
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs text-slate-300 mb-1">المرحلة</label>
                <select
                  value={questionForm.stage_number}
                  onChange={(e) =>
                    setQuestionForm({ ...questionForm, stage_number: Number(e.target.value) })
                  }
                  className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-sm focus:outline-none focus:border-cyan-400"
                >
                  {stages.map((st) => (
                    <option key={st.id} value={st.stage_number}>
                      {st.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1">المادة</label>
                <select
                  value={questionForm.subject_number}
                  onChange={(e) =>
                    setQuestionForm({ ...questionForm, subject_number: Number(e.target.value) })
                  }
                  className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-sm focus:outline-none focus:border-cyan-400"
                >
                  {(
                    stages.find((s) => s.stage_number === Number(questionForm.stage_number))
                      ?.subjects || stages[0].subjects
                  ).map((sub) => (
                    <option key={sub.id} value={sub.subject_number}>
                      {sub.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1">الجولة</label>
                <select
                  value={questionForm.round_number}
                  onChange={(e) =>
                    setQuestionForm({ ...questionForm, round_number: Number(e.target.value) })
                  }
                  className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-sm focus:outline-none focus:border-cyan-400"
                >
                  <option value={1}>الجولة الأولى</option>
                  <option value={2}>الجولة الثانية</option>
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1">النقاط (ثابتة)</label>
                <input
                  type="text"
                  readOnly
                  value={`${QUESTION_POINTS} نقاط`}
                  className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-amber-300 font-bold"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1">نص السؤال</label>
              <input
                type="text"
                required
                placeholder="اكتب سؤال المسابقة هنا..."
                value={questionForm.question_text}
                onChange={(e) => setQuestionForm({ ...questionForm, question_text: e.target.value })}
                className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3.5 py-2.5 text-sm focus:outline-none focus:border-cyan-400"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {questionForm.options.map((opt, idx) => (
                <div key={idx}>
                  <label className="block text-xs text-slate-300 mb-1">الخيار {idx + 1}</label>
                  <input
                    type="text"
                    placeholder={`الخيار ${idx + 1}`}
                    value={opt}
                    onChange={(e) => {
                      const updated = [...questionForm.options];
                      updated[idx] = e.target.value;
                      setQuestionForm({ ...questionForm, options: updated });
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
                  value={questionForm.correct_index}
                  onChange={(e) =>
                    setQuestionForm({ ...questionForm, correct_index: Number(e.target.value) })
                  }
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
                  value={questionForm.hint}
                  onChange={(e) => setQuestionForm({ ...questionForm, hint: e.target.value })}
                  className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-sm focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
              <div>
                <label className="block text-xs text-slate-300 mb-1">
                  رابط صورة السؤال (اختياري)
                </label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={questionForm.image_url}
                  onChange={(e) => setQuestionForm({ ...questionForm, image_url: e.target.value })}
                  className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-sm focus:outline-none focus:border-cyan-400"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">
                  <span className="inline-flex items-center gap-1">
                    <ImageIcon className="w-3.5 h-3.5 text-cyan-300" />
                    <span>{uploadingImage ? 'جاري رفع الصورة...' : 'أو ارفع صورة من جهازك'}</span>
                  </span>
                </label>
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploadingImage}
                  onChange={handleQuestionImageChange}
                  className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-1.5 text-xs text-slate-300 file:mr-2 file:py-1 file:px-3 file:rounded-lg file:border-0 file:bg-cyan-400/20 file:text-cyan-200"
                />
              </div>
            </div>

            {questionForm.image_url && (
              <div className="rounded-2xl overflow-hidden border border-slate-800 bg-slate-950/60 p-2 max-w-xs">
                <img
                  src={questionForm.image_url}
                  alt="معاينة صورة السؤال"
                  className="w-full h-36 object-cover rounded-xl"
                />
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={uploadingImage}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 font-extrabold text-sm hover:brightness-105 transition"
              >
                {editingQuestionId ? 'حفظ تعديلات السؤال' : 'حفظ السؤال'}
              </button>
            </div>
          </form>
        )}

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
              <span>أسئلة الجولة الحالية</span>
              <span>
                {roundQuestions.length ? `${currentIndex + 1} / ${roundQuestions.length}` : '0 / 0'}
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

        <section className="rounded-3xl bg-[#131d33] border border-slate-800/90 p-5 sm:p-8 shadow-2xl space-y-6">
          {activeQuestion ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-400/15 text-amber-300 border border-amber-400/30">
                    {currentStage?.name} • {activeQuestion.category}
                  </span>
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-800 text-slate-200 border border-slate-700">
                    {selectedRoundNum === 1 ? 'الجولة الأولى' : 'الجولة الثانية'}
                  </span>
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-cyan-400/15 text-cyan-300 border border-cyan-400/30">
                    +{QUESTION_POINTS} نقاط
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {isAdmin && (
                    <>
                      <button
                        type="button"
                        onClick={() => openEditQuestionModal(activeQuestion)}
                        className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl bg-cyan-500/10 text-cyan-300 border border-cyan-400/30 hover:bg-cyan-500/20 transition"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        تعديل السؤال
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteQuestion(activeQuestion.id)}
                        className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl bg-rose-500/10 text-rose-300 border border-rose-500/30 hover:bg-rose-500/20 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        حذف السؤال
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={() => setShowHint((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl bg-amber-500/10 text-amber-300 border border-amber-400/25 hover:bg-amber-500/20 transition"
                  >
                    <Lightbulb className="w-4 h-4" />
                    {showHint ? 'إخفاء التلميح' : 'تلميح ذكي'}
                  </button>
                </div>
              </div>

              <h2 className="text-xl sm:text-2xl font-extrabold leading-relaxed text-white">
                {activeQuestion.question_text}
              </h2>

              {activeQuestion.image_url && (
                <div className="rounded-2xl overflow-hidden border border-slate-700/80 bg-[#0e1627] max-w-xl">
                  <img
                    src={activeQuestion.image_url}
                    alt="صورة السؤال"
                    className="w-full max-h-72 object-contain mx-auto"
                  />
                </div>
              )}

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

              {/* لا يتم تمييز أو كشف الإجابة الصحيحة إلا بعد اختيار المتسابق لإجابته */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {activeQuestion.options.map((option, idx) => {
                  const isChosen = selectedOption === idx;
                  const isCorrect = idx === activeQuestion.correct_index;
                  let cardStyle =
                    'bg-[#0e1627] border-slate-700/90 hover:border-cyan-400/60 hover:bg-slate-900 text-slate-100';

                  if (hasAnswered) {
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
                      disabled={hasAnswered || !settings.accepting_answers || timeLeft <= 0}
                      onClick={() => handleSelectOption(idx)}
                      className={`w-full text-right rounded-2xl border p-4 transition flex items-center justify-between gap-3 ${cardStyle}`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-8 h-8 rounded-xl bg-slate-800/90 border border-slate-700 flex items-center justify-center text-xs font-extrabold text-amber-300 shrink-0">
                          {idx + 1}
                        </span>
                        <span className="font-bold text-sm sm:text-base">{option}</span>
                      </div>

                      {hasAnswered && isCorrect && (
                        <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                      )}
                      {hasAnswered && isChosen && !isCorrect && (
                        <XCircle className="w-5 h-5 text-rose-400 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800">
                <p className="text-xs text-slate-400">
                  الجدول المتصل لحظياً: <code className="text-cyan-300">competition_settings</code> •{' '}
                  <code className="text-cyan-300">competition_stages</code> •{' '}
                  <code className="text-cyan-300">competition_questions</code>
                </p>
                <button
                  type="button"
                  onClick={handleNextQuestion}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 font-extrabold text-sm hover:brightness-105 transition shadow-glowGold"
                >
                  السؤال التالي
                </button>
              </div>
            </>
          ) : (
            <div className="text-center py-10 space-y-3">
              <p className="text-base font-bold text-slate-300">
                لا توجد أسئلة مسجلة في هذه الجولة حالياً.
              </p>
              {isAdmin && (
                <button
                  type="button"
                  onClick={openNewQuestionModal}
                  className="px-5 py-2.5 rounded-xl bg-cyan-400 text-slate-950 font-extrabold text-sm"
                >
                  إضافة سؤال لهذه الجولة
                </button>
              )}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
