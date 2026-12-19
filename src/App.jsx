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
    se
