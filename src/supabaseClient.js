import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL ||
  'https://cphibvbmzuyhfssdqoxf.supabase.co';

const SUPABASE_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_pk_M3wjCoiWrKABrqPH86g_Nd0zT9He';

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_KEY);

export const supabase = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_KEY, {
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
    })
  : null;

export const supabaseClient = supabase;

export const QUESTION_IMAGES_BUCKET = 'question-images';

export async function uploadQuestionImage(file) {
  if (!supabase || !file) {
    return {
      publicUrl: null,
      error: new Error('Supabase غير مهيأ أو لم يتم اختيار ملف صورة.'),
    };
  }

  const fileExt = (file.name.split('.').pop() || 'png')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  const uniqueName = `q-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${fileExt || 'png'}`;
  const filePath = `questions/${uniqueName}`;

  const { error: uploadError } = await supabase.storage
    .from(QUESTION_IMAGES_BUCKET)
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
    });

  if (uploadError) {
    return { publicUrl: null, error: uploadError };
  }

  const { data } = supabase.storage.from(QUESTION_IMAGES_BUCKET).getPublicUrl(filePath);
  return { publicUrl: data?.publicUrl || null, error: null };
    }
