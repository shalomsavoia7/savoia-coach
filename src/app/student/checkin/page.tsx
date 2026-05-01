import { createClient } from '@/lib/supabase/server';
import { CheckinClient } from './CheckinClient';

export const dynamic = 'force-dynamic';

export default async function StudentCheckinPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: history } = await supabase
    .from('checkins')
    .select('*, photos:checkin_photos(*)')
    .eq('student_id', user.id)
    .order('checkin_date', { ascending: false })
    .limit(8);

  return <CheckinClient studentId={user.id} initialHistory={history || []} />;
}
