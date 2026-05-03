import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.REACT_APP_SUPABASE_URL;
const supabaseAnonKey = process.env.REACT_APP_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Auto-ghost applications older than 6 months with status 'applied'
export async function autoGhostOldApplications() {
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

  const { error } = await supabase
    .from('applications')
    .update({ status: 'ghosted' })
    .eq('status', 'applied')
    .lt('date_applied', sixMonthsAgo.toISOString().split('T')[0]);

  if (error) console.error('Auto-ghost error:', error);
}

// Upload CV to Supabase Storage
export async function uploadCV(file, applicationId) {
  const ext = file.name.split('.').pop();
  const path = `${applicationId}/${Date.now()}.${ext}`;

  const { data, error } = await supabase.storage
    .from('cvs')
    .upload(path, file, { upsert: true });

  if (error) throw error;
  return { path: data.path, name: file.name };
}

// Get signed URL for CV download
export async function getCVUrl(path) {
  const { data, error } = await supabase.storage
    .from('cvs')
    .createSignedUrl(path, 3600); // 1 hour

  if (error) throw error;
  return data.signedUrl;
}
