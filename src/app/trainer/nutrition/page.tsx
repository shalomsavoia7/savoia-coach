import { createClient } from '@/lib/supabase/server';
import { NutritionClient } from './NutritionClient';

export const dynamic = 'force-dynamic';

export default async function NutritionPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const [{ data: plans }, { data: students }] = await Promise.all([
    supabase
      .from('nutrition_plans')
      .select('*, student:profiles!nutrition_plans_student_id_fkey(id, full_name), meals:nutrition_meals(*)')
      .eq('trainer_id', user.id)
      .order('created_at', { ascending: false }),
    supabase
      .from('profiles')
      .select('id, full_name')
      .eq('trainer_id', user.id)
      .eq('active', true)
      .order('full_name'),
  ]);

  return (
    <NutritionClient
      initialPlans={plans || []}
      students={students || []}
      trainerId={user.id}
    />
  );
}
