import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Plus, ClipboardList } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function WorkoutsPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: plans } = await supabase
    .from('workout_plans')
    .select('id, name, status, days_per_week, created_at, student:profiles!workout_plans_student_id_fkey(id, full_name)')
    .eq('trainer_id', user.id)
    .order('created_at', { ascending: false });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">תוכניות אימון</h1>
          <p className="text-gray-500 mt-1">{plans?.length ?? 0} תוכניות סה״כ</p>
        </div>
        <Link href="/trainer/workouts/new"><Button size="lg"><Plus className="w-5 h-5" />תוכנית חדשה</Button></Link>
      </div>

      {plans && plans.length > 0 ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {plans.map((p: any) => (
            <Link key={p.id} href={`/trainer/workouts/${p.id}/edit`}>
              <Card className="hover:shadow-lg transition-shadow cursor-pointer h-full">
                <div className="flex items-start justify-between mb-3">
                  <ClipboardList className="w-8 h-8 text-brand" />
                  <span className={`px-2 py-1 text-xs font-bold rounded-lg ${
                    p.status === 'active' ? 'bg-emerald-100 text-emerald-700'
                    : p.status === 'draft' ? 'bg-amber-100 text-amber-700'
                    : 'bg-gray-100 text-gray-500'
                  }`}>
                    {p.status === 'active' ? 'פעילה' : p.status === 'draft' ? 'טיוטה' : 'בארכיון'}
                  </span>
                </div>
                <h3 className="font-bold text-gray-900 mb-1 line-clamp-1">{p.name}</h3>
                <p className="text-sm text-gray-500 mb-3">
                  {p.student?.full_name || 'לא משויך למתאמן'}
                </p>
                <p className="text-xs text-gray-400">
                  {p.days_per_week} ימים בשבוע · נוצר {new Date(p.created_at).toLocaleDateString('he-IL')}
                </p>
              </Card>
            </Link>
          ))}
        </div>
      ) : (
        <Card className="text-center py-16">
          <ClipboardList className="w-16 h-16 mx-auto text-gray-300 mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">אין עדיין תוכניות</h3>
          <p className="text-gray-500 mb-6">בנה את תוכנית האימון הראשונה למתאמן שלך</p>
          <Link href="/trainer/workouts/new"><Button><Plus className="w-5 h-5" />תוכנית חדשה</Button></Link>
        </Card>
      )}
    </div>
  );
}
