import React, { useState, useEffect, useRef } from 'react';
import { supabase } from './supabaseClient.js';
import { questions } from './questions.js';
import { 
  Shield, 
  Sparkles, 
  CheckCircle2, 
  ChevronRight, 
  RotateCcw, 
  UserCheck, 
  Award,
  AlertCircle,
  Lock,
  ArrowRight,
  Compass,
  Users,
  BookOpen,
  Star,
  Download,
  Share2,
  Eye,
  LogOut,
  FileText,
  TrendingUp,
  Search,
  Filter,
  Trash2,
  Check
} from 'lucide-react';

// --- دوال مساعدة لألوان السمات ---
const getThemeClasses = (color) => {
  const map = {
    emerald: {
      bgSoft: 'bg-emerald-50',
      text: 'text-emerald-700',
      textBold: 'text-emerald-900',
      border: 'border-emerald-200',
      badge: 'bg-emerald-100 text-emerald-800',
      button: 'bg-emerald-600 hover:bg-emerald-700 text-white',
      bar: 'bg-emerald-500',
      ring: 'ring-emerald-500/20',
      lightBorder: 'border-emerald-100'
    },
    amber: {
      bgSoft: 'bg-amber-50',
      text: 'text-amber-700',
      textBold: 'text-amber-900',
      border: 'border-amber-200',
      badge: 'bg-amber-100 text-amber-800',
      button: 'bg-amber-600 hover:bg-amber-700 text-white',
      bar: 'bg-amber-500',
      ring: 'ring-amber-500/20',
      lightBorder: 'border-amber-100'
    },
    sky: {
      bgSoft: 'bg-sky-50',
      text: 'text-sky-700',
      textBold: 'text-sky-900',
      border: 'border-sky-200',
      badge: 'bg-sky-100 text-sky-800',
      button: 'bg-sky-600 hover:bg-sky-700 text-white',
      bar: 'bg-sky-500',
      ring: 'ring-sky-500/20',
      lightBorder: 'border-sky-100'
    },
    indigo: {
      bgSoft: 'bg-indigo-50',
      text: 'text-indigo-700',
      textBold: 'text-indigo-900',
      border: 'border-indigo-200',
      badge: 'bg-indigo-100 text-indigo-800',
      button: 'bg-indigo-600 hover:bg-indigo-700 text-white',
      bar: 'bg-indigo-500',
      ring: 'ring-indigo-500/20',
      lightBorder: 'border-indigo-100'
    },
    rose: {
      bgSoft: 'bg-rose-50',
      text: 'text-rose-700',
      textBold: 'text-rose-900',
      border: 'border-rose-200',
      badge: 'bg-rose-100 text-rose-800',
      button: 'bg-rose-600 hover:bg-rose-700 text-white',
      bar: 'bg-rose-500',
      ring: 'ring-rose-500/20',
      lightBorder: 'border-rose-100'
    },
    violet: {
      bgSoft: 'bg-violet-50',
      text: 'text-violet-700',
      textBold: 'text-violet-900',
      border: 'border-violet-200',
      badge: 'bg-violet-100 text-violet-800',
      button: 'bg-violet-600 hover:bg-violet-700 text-white',
      bar: 'bg-violet-500',
      ring: 'ring-violet-500/20',
      lightBorder: 'border-violet-100'
    }
  };
  return map[color] || map.emerald;
};

// --- بيانات الأبعاد الستة والمقاييس المعيارية ---
const DIMENSIONS = [
  {
    id: 'faith_values',
    name: 'القيم والاتزان الروحي',
    shortName: 'القيم والروح',
    color: 'emerald',
    description: 'الوضوح القيمي، السلام الداخلي، والانضباط الأخلاقي في القرارات اليومية.',
    iconName: 'Compass'
  },
  {
    id: 'family_bonding',
    name: 'الترابط الأسري والاجتماعي',
    shortName: 'الأسرة والمجتمع',
    color: 'amber',
    description: 'جودة التواصل مع الوالدين والإخوة، والانتماء الإيجابي، والقدرة على بناء علاقات صحية.',
    iconName: 'Users'
  },
  {
    id: 'learning_curiosity',
    name: 'الشغف المعرفي والتعلم الذاتي',
    shortName: 'المعرفة والتعلم',
    color: 'sky',
    description: 'حب الاستكشاف، القراءة والبحث خارج المقرر، وتنمية المهارات بأسلوب ذاتي.',
    iconName: 'BookOpen'
  },
  {
    id: 'self_leadership',
    name: 'القيادة الذاتية وإدارة الوقت',
    shortName: 'القيادة والوقت',
    color: 'indigo',
    description: 'تحمل المسؤولية، تنظيم الأولويات، وتحويل الأفكار إلى خطوات عملية مستمرة.',
    iconName: 'TrendingUp'
  },
  {
    id: 'resilience_emotion',
    name: 'المرونة النفسية والذكاء العاطفي',
    shortName: 'المرونة والعاطفة',
    color: 'rose',
    description: 'فهم المشاعر وإدارتها بهدوء، والتعامل الإيجابي مع الضغوط والتحديات.',
    iconName: 'Shield'
  },
  {
    id: 'future_vision',
    name: 'الرؤية المستقبلية والمبادرة',
    shortName: 'الرؤية والمبادرة',
    color: 'violet',
    description: 'وضوح الطموح، استشراف الفرص، والمبادرة لصنع أثر نافع في محيطك.',
    iconName: 'Sparkles'
  }
];

const AGE_GROUPS = [
  { id: '10-12', label: '10 – 12 سنة', subtitle: 'مرحلة التأسيس والاستكشاف' },
  { id: '13-15', label: '13 – 15 سنة', subtitle: 'مرحلة تشكل الهوية والمهارات' },
  { id: '16-18', label: '16 – 18 سنة', subtitle: 'مرحلة الاستعداد للجامعة والرسالة' }
];

const GENDERS = [
  { id: 'male', label: 'ذكر' },
  { id: 'female', label: 'أنثى' }
];

const ADMIN_ACCESS_CODE = 'AJYAL2026';

// --- دوال التحليل والحساب ---
function analyzeAssessment(answers, ageGroup) {
  const dimensionTotals = {};
  const dimensionCounts = {};

  DIMENSIONS.forEach((dim) => {
    dimensionTotals[dim.id] = 0;
    dimensionCounts[dim.id] = 0;
  });

  questions.forEach((q) => {
    const val = answers[q.id];
    if (typeof val === 'number') {
      dimensionTotals[q.dimension] += val;
      dimensionCounts[q.dimension] += 1;
    }
  });

  const dimensionScores = DIMENSIONS.map((dim) => {
    const count = dimensionCounts[dim.id] || 1;
    const rawTotal = dimensionTotals[dim.id] || 0;
    const maxPossible = count * 4;
    const percentage = Math.round((rawTotal / maxPossible) * 100);
    const average = Number((rawTotal / count).toFixed(2));

    let level = 'ناشئ';
    let levelBadge = 'يحتاج تأسيساً وتوجيهًا لطيفًا';
    if (percentage >= 80) {
      level = 'متقدم ومُلهم';
      levelBadge = 'نقطة قوة بارزة يمكن البناء عليها';
    } else if (percentage >= 60) {
      level = 'متوازن وقابل للنمو';
      levelBadge = 'أساس جيد مع فرص واضحة للتطوير';
    } else if (percentage >= 40) {
      level = 'في طور التشكل';
      levelBadge = 'يستفيد من خطوات عملية منتظمة';
    }

    return {
      ...dim,
      rawTotal,
      maxPossible,
      percentage,
      average,
      level,
      levelBadge
    };
  });

  const overallPercentage = Math.round(
    dimensionScores.reduce((acc, item) => acc + item.percentage, 0) / dimensionScores.length
  );

  const sortedByScore = [...dimensionScores].sort((a, b) => b.percentage - a.percentage);
  const topStrengths = sortedByScore.slice(0, 2);
  const growthAreas = [...dimensionScores].sort((a, b) => a.percentage - b.percentage).slice(0, 2);

  let archetype = {
    title: 'المستكشف المتوازن',
    summary:
      'تُظهر نتائجك حضورًا متقاربًا عبر الجوانب الشخصية والمعرفية، مع استعداد جيد لتطوير أدواتك خطوة بخطوة.',
    advice:
      'اختر عادة أسبوعية واحدة واضحة في أكثر محور يحتاج إلى دعم، واجعلها جزءًا ثابتًا من جدولك.'
  };

  if (overallPercentage >= 80) {
    archetype = {
      title: 'القائد الصاعد صاحب الأثر',
      summary:
        'تمتلك وعيًا ناضجًا بالنسبة لفئتك العمرية، وتجمع بين وضوح القيم، والقدرة على المبادرة، وحسن إدارة الذات.',
      advice:
        'انتقل من التطوير الفردي إلى المشاركة وصناعة الأثر؛ فوجودك يمكن أن يُلهم من حولك في الأسرة أو المدرسة أو الفريق.'
    };
  } else if (topStrengths[0]?.id === 'learning_curiosity' && topStrengths[1]?.id === 'future_vision') {
    archetype = {
      title: 'الباحث الطموح وصانع الأفكار',
      summary:
        'تبرز لديك الرغبة في الفهم واستشراف المستقبل، مما يمنحك قدرة عالية على توليد أفكار جديدة وتعلم ما يهمك.',
      advice:
        'اربط أفكارك وطموحك بخطوات صغيرة قابلة للتنفيذ خلال الأسبوع نفسه حتى لا تبقى مجرد تصورات ذهنية.'
    };
  } else if (topStrengths[0]?.id === 'family_bonding' || topStrengths[0]?.id === 'resilience_emotion') {
    archetype = {
      title: 'القلب المتزن وصانع الانسجام',
      summary:
        'تتميز بوعي وجداني وقدرة على التواصل الإيجابي والاتزان عند المواقف اليومية، وهي ركيزة قوية للنمو القيادي.',
      advice:
        'استثمر هذا الاتزان النفسي والاجتماعي في بناء انضباط ذاتي أعمق وتجربة مبادرات جديدة خارج منطقة الراحة.'
    };
  } else if (topStrengths[0]?.id === 'self_leadership' || topStrengths[0]?.id === 'faith_values') {
    archetype = {
      title: 'صاحب المبدأ والانضباط',
      summary:
        'تظهر لديك مرجعية قيمية واضحة وحرص على الالتزام والمسؤولية، وهو ما يمنح خطواتك ثباتًا وموثوقية.',
      advice:
        'عزّز هذا الثبات بالمرونة عند تغير الظروف، وبالانفتاح على تجارب معرفية واجتماعية تثري رؤيتك.'
    };
  }

  const actionPlan = growthAreas.map((area, idx) => {
    const plansByDim = {
      faith_values: 'خصّص 10 دقائق يوميًا قبل النوم لمراجعة سلوكك اليومي وتحديد قيمة واحدة تركز عليها غدًا.',
      family_bonding: 'ابدأ حوارًا هادئًا ومباشرًا مع أحد والديك أو أفراد أسرتك هذا الأسبوع حول اهتماماتك أو خططك.',
      learning_curiosity: 'اختر موضوعًا واحدًا يثير فضولك خارج الدراسة، واقرأ أو شاهد عنه 20 دقيقة ثلاث مرات أسبوعيًا.',
      self_leadership: 'دوّن 3 مهام أساسية فقط لكل يوم، وأنجز أهمها قبل الانشغال بالمشتتات أو الشاشات.',
      resilience_emotion: 'عند الشعور بالضغط أو الغضب، خذ نفسًا عميقًا وسمِّ شعورك بوضوح قبل اتخاذ أي رد فعل.',
      future_vision: 'اكتب هدفًا عمليًا واحدًا تتمنى تحقيقه خلال 30 يومًا، وقسّمه إلى 4 خطوات أسبوعية بسيطة.'
    };

    return {
      stepNumber: idx + 1,
      dimensionName: area.name,
      percentage: area.percentage,
      action: plansByDim[area.id] || 'ضع هدفًا أسبوعيًا واضحًا وقابلًا للقياس في هذا المحور.'
    };
  });

  return {
    ageGroup,
    overallPercentage,
    dimensionScores,
    topStrengths,
    growthAreas,
    archetype,
    actionPlan
  };
}

// --- مكون أيقونة البعد ---
function DimensionIcon({ name, className = 'w-5 h-5' }) {
  switch (name) {
    case 'Compass':
      return <Compass className={className} />;
    case 'Users':
      return <Users className={className} />;
    case 'BookOpen':
      return <BookOpen className={className} />;
    case 'TrendingUp':
      return <TrendingUp className={className} />;
    case 'Shield':
      return <Shield className={className} />;
    case 'Sparkles':
    default:
      return <Sparkles className={className} />;
  }
}

// --- مكون الرسم البياني الراداري السداسي ---
function RadarChart({ data }) {
  const size = 320;
  const center = size / 2;
  const maxRadius = 112;
  const levels = [0.25, 0.5, 0.75, 1];
  const angleSlice = (Math.PI * 2) / data.length;

  const getPoint = (index, ratio) => {
    const angle = index * angleSlice - Math.PI / 2;
    const r = maxRadius * ratio;
    return {
      x: center + r * Math.cos(angle),
      y: center + r * Math.sin(angle)
    };
  };

  const polygonPoints = data
    .map((item, idx) => {
      const pt = getPoint(idx, item.percentage / 100);
      return `${pt.x},${pt.y}`;
    })
    .join(' ');

  return (
    <div className="flex flex-col items-center justify-center">
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="w-full max-w-[330px] h-auto overflow-visible select-none"
        role="img"
        aria-label="مخطط راداري لأبعاد الشخصية الستة"
      >
        {levels.map((lvl, idx) => {
          const pts = data
            .map((_, i) => {
              const p = getPoint(i, lvl);
              return `${p.x},${p.y}`;
            })
            .join(' ');
          return (
            <polygon
              key={idx}
              points={pts}
              fill={idx === levels.length - 1 ? 'rgba(248, 250, 252, 0.7)' : 'none'}
              stroke="#cbd5e1"
              strokeWidth={idx === levels.length - 1 ? '1.5' : '1'}
              strokeDasharray={idx < levels.length - 1 ? '3 3' : undefined}
            />
          );
        })}

        {data.map((item, idx) => {
          const outer = getPoint(idx, 1);
          return (
            <line
              key={item.id}
              x1={center}
              y1={center}
              x2={outer.x}
              y2={outer.y}
              stroke="#cbd5e1"
              strokeWidth="1"
            />
          );
        })}

        <polygon
          points={polygonPoints}
          fill="rgba(16, 185, 129, 0.22)"
          stroke="#059669"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />

        {data.map((item, idx) => {
          const pt = getPoint(idx, item.percentage / 100);
          return (
            <g key={item.id}>
              <circle
                cx={pt.x}
                cy={pt.y}
                r="4.5"
                fill="#059669"
                stroke="#ffffff"
                strokeWidth="2"
              />
            </g>
          );
        })}

        {data.map((item, idx) => {
          const labelPt = getPoint(idx, 1.24);
          let textAnchor = 'middle';
          if (labelPt.x < center - 12) textAnchor = 'end';
          else if (labelPt.x > center + 12) textAnchor = 'start';

          return (
            <text
              key={`label-${item.id}`}
              x={labelPt.x}
              y={labelPt.y}
              textAnchor={textAnchor}
              dominantBaseline="middle"
              className="fill-slate-700 text-[11px] font-bold"
            >
              <tspan x={labelPt.x} dy="-4">
                {item.shortName}
              </tspan>
              <tspan x={labelPt.x} dy="14" className="fill-emerald-700 text-[10.5px] font-extrabold">
                {item.percentage}%
              </tspan>
            </text>
          );
        })}
      </svg>
    </div>
  );
}

// --- التطبيق الرئيسي ---
export default function App() {
  const [view, setView] = useState('welcome');
  const [participant, setParticipant] = useState({
    name: '',
    ageGroup: '13-15',
    gender: 'male',
    schoolOrCity: ''
  });
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [analysis, setAnalysis] = useState(null);
  const [saveStatus, setSaveStatus] = useState({ state: 'idle', message: '' });

  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);
  const [adminCodeInput, setAdminCodeInput] = useState('');
  const [adminError, setAdminError] = useState('');
  const [records, setRecords] = useState([]);
  const [loadingRecords, setLoadingRecords] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [ageFilter, setAgeFilter] = useState('all');

  const questionCardRef = useRef(null);

  const totalQuestions = questions.length;
  const currentQuestion = questions[currentQuestionIndex];
  const answeredCount = Object.keys(answers).length;
  const progressPercent = Math.round((answeredCount / totalQuestions) * 100);

  const choiceOptions = [
    { value: 1, label: 'نادرًا جدًا', hint: 'لا ينطبق عليّ غالبًا' },
    { value: 2, label: 'أحيانًا', hint: 'يحدث في بعض المواقف' },
    { value: 3, label: 'غالبًا', hint: 'ينطبق عليّ في معظم الأوقات' },
    { value: 4, label: 'دائمًا تقريبًا', hint: 'سمة واضحة ومستمرة لديّ' }
  ];

  useEffect(() => {
    if (view === 'admin' && isAdminAuthenticated) {
      fetchRecords();
    }
  }, [view, isAdminAuthenticated]);

  const fetchRecords = async () => {
    setLoadingRecords(true);
    setAdminError('');
    try {
      const { data, error } = await supabase
        .from('assessments')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setRecords(data || []);
    } catch (err) {
      console.error('Error fetching records:', err);
      setAdminError('تعذر جلب السجلات من قاعدة البيانات. تأكد من إعداد جدول assessments وصلاحيات الوصول في Supabase.');
    } finally {
      setLoadingRecords(false);
    }
  };

  const handleStartAssessment = (e) => {
    e.preventDefault();
    if (!participant.name.trim()) {
      setSaveStatus({ state: 'error', message: 'يرجى إدخال الاسم أو اللقب للبدء.' });
      return;
    }
    setSaveStatus({ state: 'idle', message: '' });
    setAnswers({});
    setCurrentQuestionIndex(0);
    setAnalysis(null);
    setView('assessment');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectAnswer = (questionId, value) => {
    const updated = { ...answers, [questionId]: value };
    setAnswers(updated);

    if (currentQuestionIndex < totalQuestions - 1) {
      setTimeout(() => {
        setCurrentQuestionIndex((prev) => prev + 1);
      }, 180);
    }
  };

  const handleFinishAssessment = async () => {
    if (answeredCount < totalQuestions) {
      const firstUnanswered = questions.findIndex((q) => typeof answers[q.id] !== 'number');
      if (firstUnanswered !== -1) {
        setCurrentQuestionIndex(firstUnanswered);
      }
      setSaveStatus({
        state: 'error',
        message: `يرجى الإجابة عن جميع الأسئلة (${answeredCount} من ${totalQuestions}) قبل عرض التقرير.`
      });
      return;
    }

    const computed = analyzeAssessment(answers, participant.ageGroup);
    setAnalysis(computed);
    setView('result');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    setSaveStatus({ state: 'saving', message: 'جارٍ حفظ التقرير في قاعدة البيانات...' });
    try {
      const payload = {
        participant_name: participant.name.trim(),
        age_group: participant.ageGroup,
        gender: participant.gender,
        school_or_city: participant.schoolOrCity.trim() || null,
        overall_score: computed.overallPercentage,
        archetype_title: computed.archetype.title,
        dimension_scores: computed.dimensionScores,
        answers: answers
      };

      const { error } = await supabase.from('assessments').insert([payload]);
      if (error) throw error;

      setSaveStatus({
        state: 'saved',
        message: 'تم حفظ نتيجة التقييم بنجاح في السجل.'
      });
    } catch (err) {
      console.error('Error saving assessment:', err);
      setSaveStatus({
        state: 'error',
        message: 'تم إنشاء التقرير بنجاح، ولكن تعذر حفظه في قاعدة البيانات حاليًا.'
      });
    }
  };

  const handleResetAll = () => {
    setParticipant({
      name: '',
      ageGroup: '13-15',
      gender: 'male',
      schoolOrCity: ''
    });
    setAnswers({});
    setCurrentQuestionIndex(0);
    setAnalysis(null);
    setSelectedRecord(null);
    setSaveStatus({ state: 'idle', message: '' });
    setView('welcome');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAdminLogin = (e) => {
    e.preventDefault();
    if (adminCodeInput.trim() === ADMIN_ACCESS_CODE) {
      setIsAdminAuthenticated(true);
      setAdminError('');
      setAdminCodeInput('');
    } else {
      setAdminError('رمز الدخول غير صحيح. تحقق من الرمز المعتمد للمشرفين.');
    }
  };

  const handleDeleteRecord = async (id) => {
    try {
      const { error } = await supabase.from('assessments').delete().eq('id', id);
      if (error) throw error;
      setRecords((prev) => prev.filter((item) => item.id !== id));
      if (selectedRecord?.id === id) {
        setSelectedRecord(null);
      }
    } catch (err) {
      console.error('Delete error:', err);
      alert('تعذر حذف السجل. تحقق من صلاحيات الحذف في Supabase.');
    }
  };

  const handlePrintReport = () => {
    window.print();
  };

  const handleShareSummary = async () => {
    if (!analysis) return;
    const text = `تقرير مقياس أبكر - أجيال المستقبل\nالمشارك: ${participant.name}\nالفئة العمرية: ${participant.ageGroup}\nالمؤشر العام: ${analysis.overallPercentage}%\nالنمط الغالب: ${analysis.archetype.title}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'تقرير مقياس أبكر - أجيال المستقبل',
          text
        });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(text);
        alert('تم نسخ ملخص التقرير إلى الحافظة.');
      }
    } catch {
      // تجاهل إلغاء المشاركة من المستخدم
    }
  };

  const filteredRecords = records.filter((rec) => {
    const matchesSearch =
      !searchQuery.trim() ||
      (rec.participant_name || '').toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
      (rec.school_or_city || '').toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
      (rec.archetype_title || '').toLowerCase().includes(searchQuery.trim().toLowerCase());

    const matchesAge = ageFilter === 'all' || rec.age_group === ageFilter;
    return matchesSearch && matchesAge;
  });

  const adminStats = {
    total: records.length,
    averageScore:
      records.length > 0
        ? Math.round(records.reduce((sum, r) => sum + (Number(r.overall_score) || 0), 0) / records.length)
        : 0,
    highPerformers: records.filter((r) => (Number(r.overall_score) || 0) >= 75).length
  };

  return (
    <div dir="rtl" className="min-h-screen bg-slate-50 text-slate-800 font-sans selection:bg-emerald-200 selection:text-emerald-950">
      {/* شريط علوي */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 print:hidden">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setView('welcome');
              setSelectedRecord(null);
            }}
            className="flex items-center gap-3 text-right group focus:outline-none"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-slate-900 text-base sm:text-lg tracking-tight">
                  مقياس أبكر
                </span>
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  أجيال المستقبل
                </span>
              </div>
              <p className="text-[11px] text-slate-500 hidden md:block">
                منصة تقييم وبناء الشخصية للناشئة والشباب
              </p>
            </div>
          </button>

          <nav className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setView('welcome')}
              className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
                view === 'welcome' || view === 'assessment' || view === 'result'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              المقياس
            </button>

            <button
              type="button"
              onClick={() => {
                setView('admin');
                setSelectedRecord(null);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
                view === 'admin'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-700 bg-slate-100 hover:bg-slate-200'
              }`}
            >
              <Lock className="w-3.5 h-3.5" />
              <span>لوحة المشرف</span>
            </button>
          </nav>
        </div>
      </header>

      {/* المحتوى الرئيسي */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {/* 1) شاشة الترحيب وبيانات المشارك */}
        {view === 'welcome' && (
          <div className="space-y-10">
            <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-950 text-white p-6 sm:p-10 lg:p-12 shadow-xl">
              <div className="max-w-3xl relative z-10 space-y-5">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-emerald-200 text-xs sm:text-sm font-semibold">
                  <Award className="w-4 h-4 text-emerald-300" />
                  <span>إصدار تفاعلي لقياس 6 أبعاد رئيسية في بناء الشخصية</span>
                </div>

                <h1 className="text-2xl sm:text-4xl lg:text-[42px] font-extrabold leading-tight">
                  اكتشف نقاط قوتك ومسارات نموّك مع{' '}
                  <span className="text-emerald-300">مقياس أبكر – أجيال المستقبل</span>
                </h1>

                <p className="text-slate-200 text-sm sm:text-base lg:text-lg leading-relaxed max-w-2xl">
                  أداة تطويرية وتوجيهية تساعد الناشئة والشباب على قراءة ذواتهم بوعي، وتحديد أبرز مكامن التميز لديهم، وبناء خطة عملية بسيطة تعزز حضورهم الدراسي والاجتماعي والمستقبلي.
                </p>

                <div className="flex flex-wrap items-center gap-4 pt-2 text-xs sm:text-sm text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>{totalQuestions} أسئلة مركّزة</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>تقرير فوري ومخطط راداري</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>خطة تطوير عملية مخصصة</span>
                  </span>
                </div>
              </div>
            </section>

            {/* بطاقة تسجيل بيانات المشارك */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <form
                onSubmit={handleStartAssessment}
                className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6"
              >
                <div className="border-b border-slate-100 pb-4">
                  <h2 className="text-xl font-extrabold text-slate-900">بيانات المشارك</h2>
                  <p className="text-sm text-slate-500 mt-1">
                    أدخل بياناتك الأساسية لتخصيص قراءة النتائج وحفظ التقرير ضمن سجل المقياس.
                  </p>
                </div>

                {saveStatus.state === 'error' && (
                  <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-medium">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                    <span>{saveStatus.message}</span>
                  </div>
                )}

                <div className="space-y-2">
                  <label htmlFor="participant-name" className="block text-sm font-bold text-slate-800">
                    الاسم الثلاثي أو اللقب <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="participant-name"
                    type="text"
                    required
                    value={participant.name}
                    onChange={(e) => setParticipant({ ...participant, name: e.target.value })}
                    placeholder="مثال: سارة المنصور أو عمر الحربي"
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-600 transition"
                  />
                </div>

                <div className="space-y-2.5">
                  <span className="block text-sm font-bold text-slate-800">الفئة العمرية</span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {AGE_GROUPS.map((grp) => {
                      const active = participant.ageGroup === grp.id;
                      return (
                        <button
                          key={grp.id}
                          type="button"
                          onClick={() => setParticipant({ ...participant, ageGroup: grp.id })}
                          className={`text-right p-3.5 rounded-xl border transition-all ${
                            active
                              ? 'border-emerald-600 bg-emerald-50/80 ring-2 ring-emerald-500/20'
                              : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          <div className="font-extrabold text-sm text-slate-900">{grp.label}</div>
                          <div className="text-[11px] text-slate-500 mt-0.5">{grp.subtitle}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <span className="block text-sm font-bold text-slate-800">النوع</span>
                    <div className="grid grid-cols-2 gap-2.5">
                      {GENDERS.map((g) => {
                        const active = participant.gender === g.id;
                        return (
                          <button
                            key={g.id}
                            type="button"
                            onClick={() => setParticipant({ ...participant, gender: g.id })}
                            className={`py-2.5 px-3 rounded-xl border text-sm font-bold transition ${
                              active
                                ? 'border-emerald-600 bg-emerald-600 text-white'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {g.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="school-city" className="block text-sm font-bold text-slate-800">
                      المدرسة أو المدينة <span className="text-slate-400 font-normal">(اختياري)</span>
                    </label>
                    <input
                      id="school-city"
                      type="text"
                      value={participant.schoolOrCity}
                      onChange={(e) => setParticipant({ ...participant, schoolOrCity: e.target.value })}
                      placeholder="مثال: الرياض - ثانوية الأبكر"
                      className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-600 transition"
                    />
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="w-full py-3.5 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-extrabold text-base shadow-md shadow-emerald-600/20 flex items-center justify-center gap-2 transition"
                  >
                    <span>ابدأ المقياس الآن</span>
                    <ArrowRight className="w-5 h-5 rotate-180" />
                  </button>
                </div>
              </form>

              {/* الأبعاد الستة */}
              <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-7 space-y-4">
                <div>
                  <h3 className="text-lg font-extrabold text-slate-900">الأبعاد الستة للمقياس</h3>
                  <p className="text-xs sm:text-sm text-slate-500 mt-1">
                    يقيس المقياس جوانب متكاملة تعكس جاهزية الجيل ونموه المتوازن:
                  </p>
                </div>

                <div className="space-y-3">
                  {DIMENSIONS.map((dim) => {
                    const theme = getThemeClasses(dim.color);
                    return (
                      <div
                        key={dim.id}
                        className={`p-3.5 rounded-xl border ${theme.lightBorder} ${theme.bgSoft}/60 flex items-start gap-3`}
                      >
                        <div className={`w-9 h-9 rounded-lg ${theme.badge} flex items-center justify-center shrink-0 mt-0.5`}>
                          <DimensionIcon name={dim.iconName} className="w-4 h-4" />
                        </div>
                        <div>
                          <div className={`font-bold text-sm ${theme.textBold}`}>{dim.name}</div>
                          <p className="text-xs text-slate-600 leading-relaxed mt-0.5">
                            {dim.description}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          </div>
        )}

        {/* 2) شاشة الأسئلة التفاعلية */}
        {view === 'assessment' && currentQuestion && (
          <div className="max-w-3xl mx-auto space-y-6">
            {/* شريط التقدم */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                <div className="font-bold text-slate-800">
                  المشارك: <span className="text-emerald-700">{participant.name}</span>
                  <span className="text-slate-400 mx-2">•</span>
                  <span className="text-slate-600">الفئة: {participant.ageGroup}</span>
                </div>
                <div className="font-extrabold text-emerald-700">
                  السؤال {currentQuestionIndex + 1} من {totalQuestions} ({progressPercent}%)
                </div>
              </div>

              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-l from-emerald-500 to-teal-600 transition-all duration-300 rounded-full"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            {saveStatus.state === 'error' && (
              <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-medium">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{saveStatus.message}</span>
              </div>
            )}

            {/* بطاقة السؤال الحالي */}
            <div
              ref={questionCardRef}
              className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6"
            >
              {(() => {
                const dimObj = DIMENSIONS.find((d) => d.id === currentQuestion.dimension);
                const theme = getThemeClasses(dimObj?.color || 'emerald');
                return (
                  <div className="flex items-center justify-between gap-2">
                    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${theme.badge}`}>
                      <DimensionIcon name={dimObj?.iconName} className="w-3.5 h-3.5" />
                      <span>{dimObj?.name || 'محور التقييم'}</span>
                    </span>
                    <span className="text-xs font-semibold text-slate-400">
                      اختر العبارة الأقرب لواقعك
                    </span>
                  </div>
                );
              })()}

              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 leading-snug">
                {currentQuestion.text}
              </h2>

              <div className="space-y-3">
                {choiceOptions.map((opt) => {
                  const isSelected = answers[currentQuestion.id] === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleSelectAnswer(currentQuestion.id, opt.value)}
                      className={`w-full text-right p-4 rounded-2xl border-2 transition-all flex items-center justify-between gap-4 ${
                        isSelected
                          ? 'border-emerald-600 bg-emerald-50/80 shadow-sm'
                          : 'border-slate-200 bg-white hover:border-emerald-300 hover:bg-slate-50/70'
                      }`}
                    >
                      <div>
                        <div className={`font-extrabold text-sm sm:text-base ${isSelected ? 'text-emerald-950' : 'text-slate-900'}`}>
                          {opt.label}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">{opt.hint}</div>
                      </div>

                      <div
                        className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition ${
                          isSelected
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* أزرار التنقل بين الأسئلة */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={currentQuestionIndex === 0}
                  onClick={() => setCurrentQuestionIndex((prev) => Math.max(0, prev - 1))}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none transition"
                >
                  <ChevronRight className="w-4 h-4 rotate-180" />
                  <span>السابق</span>
                </button>

                {currentQuestionIndex < totalQuestions - 1 ? (
                  <button
                    type="button"
                    onClick={() => setCurrentQuestionIndex((prev) => Math.min(totalQuestions - 1, prev + 1))}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold transition"
                  >
                    <span>التالي</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleFinishAssessment}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-extrabold shadow-md shadow-emerald-600/20 transition"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>إصدار التقرير النهائي</span>
                  </button>
                )}
              </div>
            </div>

            {/* شبكة أرقام الأسئلة للوصول السريع */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
              <div className="text-xs font-bold text-slate-500 mb-2.5">
                حالة الإجابة عن الأسئلة ({answeredCount}/{totalQuestions}):
              </div>
              <div className="flex flex-wrap gap-1.5">
                {questions.map((q, idx) => {
                  const done = typeof answers[q.id] === 'number';
                  const active = idx === currentQuestionIndex;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setCurrentQuestionIndex(idx)}
                      className={`w-8 h-8 rounded-lg text-xs font-bold transition ${
                        active
                          ? 'bg-slate-900 text-white ring-2 ring-slate-900/20'
                          : done
                          ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* 3) شاشة التقرير التحليلي والنتائج */}
        {view === 'result' && analysis && (
          <div className="space-y-8">
            {/* حالة الحفظ وأزرار الإجراءات */}
            <div className="flex flex-wrap items-center justify-between gap-4 bg-white rounded-2xl border border-slate-200 p-4 shadow-sm print:hidden">
              <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold">
                {saveStatus.state === 'saving' && (
                  <span className="text-amber-700">{saveStatus.message}</span>
                )}
                {saveStatus.state === 'saved' && (
                  <span className="inline-flex items-center gap-1.5 text-emerald-700">
                    <CheckCircle2 className="w-4 h-4" />
                    {saveStatus.message}
                  </span>
                )}
                {saveStatus.state === 'error' && (
                  <span className="inline-flex items-center gap-1.5 text-rose-700">
                    <AlertCircle className="w-4 h-4" />
                    {saveStatus.message}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleShareSummary}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm font-bold text-slate-700 hover:bg-slate-50 transition"
                >
                  <Share2 className="w-4 h-4" />
                  <span>مشاركة الملخص</span>
                </button>
                <button
                  type="button"
                  onClick={handlePrintReport}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm font-bold text-slate-700 hover:bg-slate-50 transition"
                >
                  <Download className="w-4 h-4" />
                  <span>طباعة / PDF</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetAll}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold transition"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>تقييم جديد</span>
                </button>
              </div>
            </div>

            {/* البطاقة التعريفية والنتيجة الكلية */}
            <section className="rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-950 text-white p-6 sm:p-9 shadow-lg">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                <div className="lg:col-span-8 space-y-3">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-emerald-300 text-xs font-bold">
                    <UserCheck className="w-4 h-4" />
                    <span>تقرير الشخصية للمشارك: {participant.name}</span>
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold">
                    النمط الغالب: <span className="text-emerald-300">{analysis.archetype.title}</span>
                  </h1>
                  <p className="text-slate-200 text-sm sm:text-base leading-relaxed">
                    {analysis.archetype.summary}
                  </p>
                  <div className="p-3.5 rounded-2xl bg-white/10 border border-white/10 text-xs sm:text-sm text-emerald-100">
                    <strong className="text-emerald-300">توجيه محوري: </strong>
                    {analysis.archetype.advice}
                  </div>
                </div>

                <div className="lg:col-span-4 flex flex-col items-center justify-center bg-white/10 rounded-2xl p-6 border border-white/10 text-center">
                  <span className="text-xs font-bold text-slate-300 mb-1">المؤشر العام للنمو</span>
                  <div className="text-5xl font-black text-emerald-300">{analysis.overallPercentage}%</div>
                  <span className="text-xs text-slate-300 mt-2">
                    الفئة العمرية: {participant.ageGroup} سنة
                    {participant.schoolOrCity ? ` • ${participant.schoolOrCity}` : ''}
                  </span>
                </div>
              </div>
            </section>

            {/* المخطط الراداري وتفاصيل الأبعاد الستة */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">الخريطة الرادارية للأبعاد</h2>
                  <p className="text-xs text-slate-500 mt-1">
                    توضح التوازن النسبي بين المحاور الستة للمقياس.
                  </p>
                </div>
                <div className="my-4">
                  <RadarChart data={analysis.dimensionScores} />
                </div>
              </div>

              <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">تفصيل درجات الأبعاد الستة</h2>
                  <p className="text-xs text-slate-500 mt-1">
                    النسبة المئوية ومستوى التحقق في كل محور.
                  </p>
                </div>

                <div className="space-y-4">
                  {analysis.dimensionScores.map((dim) => {
                    const theme = getThemeClasses(dim.color);
                    return (
                      <div key={dim.id} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-sm">
                          <div className="flex items-center gap-2 font-bold text-slate-800">
                            <span className={`w-2.5 h-2.5 rounded-full ${theme.bar}`} />
                            <span>{dim.name}</span>
                            <span className={`hidden sm:inline-block text-[11px] px-2 py-0.5 rounded-full font-semibold ${theme.badge}`}>
                              {dim.level}
                            </span>
                          </div>
                          <span className="font-extrabold text-slate-900">{dim.percentage}%</span>
                        </div>
                        <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full ${theme.bar} rounded-full transition-all duration-500`}
                            style={{ width: `${dim.percentage}%` }}
                          />
                        </div>
                        <p className="text-[11px] text-slate-500">{dim.levelBadge}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* أبرز نقاط القوة وخطة التطوير العملية */}
            <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
                <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                  <Star className="w-5 h-5 text-amber-500" />
                  <span>أبرز نقاط القوة الحالية</span>
                </h3>
                <div className="space-y-3">
                  {analysis.topStrengths.map((item) => {
                    const theme = getThemeClasses(item.color);
                    return (
                      <div key={item.id} className={`p-4 rounded-xl border ${theme.border} ${theme.bgSoft}/50`}>
                        <div className="flex items-center justify-between font-bold text-sm text-slate-900">
                          <span>{item.name}</span>
                          <span className={theme.text}>{item.percentage}%</span>
                        </div>
                        <p className="text-xs text-slate-600 mt-1 leading-relaxed">{item.description}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
                <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-emerald-600" />
                  <span>خطة عمل مقترحة للأسابيع القادمة</span>
                </h3>
                <div className="space-y-3">
                  {analysis.actionPlan.map((plan) => (
                    <div key={plan.stepNumber} className="p-4 rounded-xl border border-slate-200 bg-slate-50/70">
                      <div className="flex items-center justify-between text-xs font-extrabold text-emerald-800 mb-1">
                        <span>خطوة {plan.stepNumber}: {plan.dimensionName}</span>
                        <span>{plan.percentage}%</span>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">{plan.action}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>
        )}

        {/* 4) لوحة المشرف */}
        {view === 'admin' && (
          <div className="space-y-6">
            {!isAdminAuthenticated ? (
              <div className="max-w-md mx-auto bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-5">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-slate-900 text-white flex items-center justify-center">
                    <Lock className="w-5 h-5" />
                  </div>
                  <div>
                    <h1 className="text-lg font-extrabold text-slate-900">دخول لوحة المشرف</h1>
                    <p className="text-xs text-slate-500">عرض وتحليل نتائج المشاركين المحفوظة</p>
                  </div>
                </div>

                {adminError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                    {adminError}
                  </div>
                )}

                <form onSubmit={handleAdminLogin} className="space-y-4">
                  <div className="space-y-1.5">
                    <label htmlFor="admin-code" className="block text-xs font-bold text-slate-700">
                      رمز الوصول الخاص بالمشرف
                    </label>
                    <input
                      id="admin-code"
                      type="password"
                      value={adminCodeInput}
                      onChange={(e) => setAdminCodeInput(e.target.value)}
                      placeholder="أدخل رمز المشرف"
                      className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900/20 focus:border-slate-900"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-extrabold transition"
                  >
                    تسجيل الدخول
                  </button>
                </form>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                  <div>
                    <h1 className="text-xl font-extrabold text-slate-900">لوحة متابعة نتائج المقياس</h1>
                    <p className="text-xs text-slate-500 mt-0.5">
                      سجل المشاركين والتقارير المحفوظة في قاعدة البيانات
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={fetchRecords}
                      className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
                    >
                      تحديث البيانات
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsAdminAuthenticated(false);
                        setSelectedRecord(null);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-bold transition"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>خروج</span>
                    </button>
                  </div>
                </div>

                {/* بطاقات إحصائية */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                    <div className="text-xs font-bold text-slate-500">إجمالي التقييمات</div>
                    <div className="text-3xl font-black text-slate-900 mt-1">{adminStats.total}</div>
                  </div>
                  <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                    <div className="text-xs font-bold text-slate-500">متوسط المؤشر العام</div>
                    <div className="text-3xl font-black text-emerald-700 mt-1">{adminStats.averageScore}%</div>
                  </div>
                  <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                    <div className="text-xs font-bold text-slate-500">نتائج متقدمة (75% فأعلى)</div>
                    <div className="text-3xl font-black text-indigo-700 mt-1">{adminStats.highPerformers}</div>
                  </div>
                </div>

                {/* البحث والتصفية */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="ابحث بالاسم، المدينة/المدرسة، أو النمط..."
                      className="w-full pr-10 pl-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <Filter className="w-4 h-4 text-slate-400" />
                    <select
                      value={ageFilter}
                      onChange={(e) => setAgeFilter(e.target.value)}
                      className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 focus:outline-none focus:border-emerald-600"
                    >
                      <option value="all">كل الفئات العمرية</option>
                      {AGE_GROUPS.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {adminError && (
                  <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-medium">
                    {adminError}
                  </div>
                )}

                {loadingRecords ? (
                  <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
                    جارٍ تحميل السجلات...
                  </div>
                ) : filteredRecords.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
                    لا توجد سجلات مطابقة لمعايير البحث الحالية.
                  </div>
                ) : (
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
                    <table className="w-full text-right border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-xs font-extrabold text-slate-600">
                          <th className="py-3.5 px-4">المشارك</th>
                          <th className="py-3.5 px-4">الفئة العمرية</th>
                          <th className="py-3.5 px-4">الجهة / المدينة</th>
                          <th className="py-3.5 px-4">النمط الغالب</th>
                          <th className="py-3.5 px-4">المؤشر العام</th>
                          <th className="py-3.5 px-4">الإجراءات</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {filteredRecords.map((rec) => (
                          <tr key={rec.id} className="hover:bg-slate-50/80 transition">
                            <td className="py-3.5 px-4 font-bold text-slate-900">
                              {rec.participant_name}
                            </td>
                            <td className="py-3.5 px-4 text-slate-600">{rec.age_group}</td>
                            <td className="py-3.5 px-4 text-slate-500">
                              {rec.school_or_city || '—'}
                            </td>
                            <td className="py-3.5 px-4">
                              <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                                {rec.archetype_title || '—'}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 font-extrabold text-emerald-700">
                              {rec.overall_score}%
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => setSelectedRecord(rec)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>عرض</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteRecord(rec.id)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>حذف</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* نافذة تفاصيل سجل محدد */}
                {selectedRecord && (
                  <div className="bg-white rounded-2xl border-2 border-emerald-200 p-6 shadow-md space-y-4">
                    <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
                      <div>
                        <h3 className="text-lg font-extrabold text-slate-900">
                          تفاصيل تقرير: {selectedRecord.participant_name}
                        </h3>
                        <p className="text-xs text-slate-500">
                          الفئة العمرية: {selectedRecord.age_group} • المؤشر العام: {selectedRecord.overall_score}%
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedRecord(null)}
                        className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700"
                      >
                        إغلاق التفاصيل
                      </button>
                    </div>

                    {Array.isArray(selectedRecord.dimension_scores) && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {selectedRecord.dimension_scores.map((d) => (
                          <div key={d.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                            <div className="text-xs font-bold text-slate-700">{d.name}</div>
                            <div className="text-lg font-black text-emerald-700 mt-1">{d.percentage}%</div>
                            <div className="text-[11px] text-slate-500">{d.level}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
