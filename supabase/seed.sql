-- تهيئة المراحل الـ 12 والمواد الـ 6 والأسئلة الافتراضية (5 نقاط لكل سؤال)
insert into public.competition_stages (id, stage_number, name, subjects)
select
  'stage-' || s,
  s,
  'المرحلة ' || s,
  jsonb_build_array(
    jsonb_build_object('id', 'stage-' || s || '-subject-1', 'stage_number', s, 'subject_number', 1, 'name', 'العلوم والتكنولوجيا (1)'),
    jsonb_build_object('id', 'stage-' || s || '-subject-2', 'stage_number', s, 'subject_number', 2, 'name', 'الرياضيات والمنطق (2)'),
    jsonb_build_object('id', 'stage-' || s || '-subject-3', 'stage_number', s, 'subject_number', 3, 'name', 'اللغة العربية والبيان (3)'),
    jsonb_build_object('id', 'stage-' || s || '-subject-4', 'stage_number', s, 'subject_number', 4, 'name', 'التاريخ والحضارة (4)'),
    jsonb_build_object('id', 'stage-' || s || '-subject-5', 'stage_number', s, 'subject_number', 5, 'name', 'الجغرافيا والبيئة (5)'),
    jsonb_build_object('id', 'stage-' || s || '-subject-6', 'stage_number', s, 'subject_number', 6, 'name', 'المعارف العامة والابتكار (6)')
  )
from generate_series(1, 12) as s
on conflict (stage_number) do nothing;
