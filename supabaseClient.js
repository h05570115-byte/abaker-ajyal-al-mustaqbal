import { createClient } from '@supabase/supabase-js';

const DEFAULT_SUPABASE_URL = 'https://cphibvbmzuyhfssdqoxf.supabase.co';
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || DEFAULT_SUPABASE_URL;
const supabasePublishableKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabasePublishableKey, {
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
    })
  : null;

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
