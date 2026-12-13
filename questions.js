export const QUESTION_POINTS = 5;

export const DEFAULT_COMPETITION_SETTINGS = {
  id: 'default',
  title: 'مسابقة عباقرة أجيال المستقبل',
  subtitle: 'منافسة معرفية تفاعلية لجيل يصنع الغد',
  round_label: 'الجولة الأولى',
  is_live: true,
  accepting_answers: true,
  question_duration_sec: 25,
  active_stage_index: 0,
  active_subject_index: 0,
  active_round_number: 1,
  active_question_index: 0,
  announcement: 'أهلاً بكم في مسابقة عباقرة أجيال المستقبل — استعدوا للتحدي!',
};

const DEFAULT_SUBJECT_NAMES = [
  'العلوم والتكنولوجيا',
  'الرياضيات والمنطق',
  'اللغة العربية والبيان',
  'التاريخ والحضارة',
  'الجغرافيا والبيئة',
  'المعارف العامة والابتكار',
];

export function createDefaultStages() {
  return Array.from({ length: 12 }, (_, sIdx) => {
    const stageNumber = sIdx + 1;
    return {
      id: `stage-${stageNumber}`,
      stage_number: stageNumber,
      name: `المرحلة ${stageNumber}`,
      subjects: Array.from({ length: 6 }, (__, subIdx) => {
        const subjectNumber = subIdx + 1;
        const baseSubjectName = DEFAULT_SUBJECT_NAMES[subIdx] || `المادة ${subjectNumber}`;
        return {
          id: `stage-${stageNumber}-subject-${subjectNumber}`,
          stage_number: stageNumber,
          subject_number: subjectNumber,
          name: `${baseSubjectName} (${subjectNumber})`,
        };
      }),
    };
  });
}

export function createDefaultQuestions() {
  const stages = createDefaultStages();
  const questions = [];

  for (const stage of stages) {
    for (const subject of stage.subjects) {
      for (const roundNumber of [1, 2]) {
        const roundLabel = roundNumber === 1 ? 'الجولة الأولى' : 'الجولة الثانية';

        questions.push({
          id: `q-s${stage.stage_number}-m${subject.subject_number}-r${roundNumber}-1`,
          stage_number: stage.stage_number,
          subject_number: subject.subject_number,
          round_number: roundNumber,
          category: subject.name,
          difficulty: roundNumber === 1 ? 'متوسط' : 'تحدي',
          points: QUESTION_POINTS,
          question_text: `[${stage.name} - ${subject.name} - ${roundLabel}] السؤال الأول: ما المعيار الأساسي لدقة النتائج في هذا المجال؟`,
          options: [
            'التحقق المنهجي والاعتماد على الأدلة الواضحة',
            'التخمين العشوائي دون مراجعة',
            'تجاهل المعطيات الأساسية',
            'الاعتماد على الشائعات فقط',
          ],
          correct_index: 0,
          hint: 'اختر الخيار الذي يعتمد على المنهجية والدليل.',
          image_url: '',
        });

        questions.push({
          id: `q-s${stage.stage_number}-m${subject.subject_number}-r${roundNumber}-2`,
          stage_number: stage.stage_number,
          subject_number: subject.subject_number,
          round_number: roundNumber,
          category: subject.name,
          difficulty: roundNumber === 1 ? 'متوسط' : 'تحدي',
          points: QUESTION_POINTS,
          question_text: `[${stage.name} - ${subject.name} - ${roundLabel}] السؤال الثاني: كيف يسهم التفكير المنظم في حل المشكلات المعرفية؟`,
          options: [
            'بتعطيل خطوات الحل وتأخير الوصول للنتيجة',
            'بتقسيم المسألة إلى خطوات واضحة واختبار كل خطوة',
            'بحذف البيانات المهمة قبل البدء',
            'بالاكتفاء بأول فكرة دون مقارنة',
          ],
          correct_index: 1,
          hint: 'التنظيم يعتمد على تقسيم المشكلة إلى خطوات واضحة.',
          image_url: '',
        });
      }
    }
  }

  return questions;
}

export const DEFAULT_STAGES = createDefaultStages();
export const DEFAULT_QUESTIONS = createDefaultQuestions();
