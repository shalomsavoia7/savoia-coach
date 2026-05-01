import { createClient } from '@/lib/supabase/server';
import { StudentsClient } from './StudentsClient';

export const dynamic = 'force-dynamic';

export default async function StudentsPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: students } = await supabase
    .from('profiles')
    .select('id, full_name, phone, avatar_url, goal, active, created_at')
    .eq('trainer_id', user.id)
    .order('created_at', { ascending: false });

  return <StudentsClient initialStudents={students || []} trainerId={user.id} />;
}
