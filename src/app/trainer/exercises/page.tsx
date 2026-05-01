import { createClient } from '@/lib/supabase/server';
import { ExercisesClient } from './ExercisesClient';

export const dynamic = 'force-dynamic';

export default async function ExercisesPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: exercises } = await supabase
    .from('exercises')
    .select('*')
    .eq('trainer_id', user.id)
    .order('created_at', { ascending: false });

  return <ExercisesClient initialExercises={exercises || []} trainerId={user.id} />;
}
