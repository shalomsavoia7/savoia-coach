import { createClient } from '@/lib/supabase/server';
import { NewWorkoutClient } from './NewWorkoutClient';

export const dynamic = 'force-dynamic';

interface Props {
  searchParams: { student?: string };
}

export default async function NewWorkoutPage({ searchParams }: Props) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: students } = await supabase
    .from('profiles')
    .select('id, full_name')
    .eq('trainer_id', user.id)
    .eq('active', true)
    .order('full_name');

  return (
    <NewWorkoutClient
      students={students || []}
      preselectedStudent={searchParams.student}
      trainerId={user.id}
    />
  );
}
