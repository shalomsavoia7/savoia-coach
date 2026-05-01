'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ChevronRight, Plus, Trash2, GripVertical, Save, ArrowUp, ArrowDown,
  Search, Dumbbell as DumbbellIcon
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { createClient } from '@/lib/supabase/client';
import { MUSCLE_GROUP_LABELS } from '@/lib/utils/labels';

interface PlanExercise {
  id: string;
  workout_day_id: string;
  exercise_id: string;
  exercise_order: number;
  sets: number;
  reps: string;
  target_weight_kg: number | null;
  rest_seconds: number | null;
  notes: string | null;
  exercise: {
    id: string;
    name: string;
    muscle_group: string;
    thumbnail_url: string | null;
  };
}

interface WorkoutDay {
  id: string;
  plan_id: string;
  name: string;
  day_order: number;
  notes: string | null;
  plan_exercises: PlanExercise[];
}

interface Props {
  plan: any;
  initialDays: WorkoutDay[];
  availableExercises: any[];
}

export function EditWorkoutClient({ plan, initialDays, availableExercises }: Props) {
  const router = useRouter();
  const supabase = createClient();
  const [days, setDays] = useState<WorkoutDay[]>(initialDays);
  const [activeDayId, setActiveDayId] = useState(initialDays[0]?.id);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');
  const [status, setStatus] = useState(plan.status);
  const [saving, setSaving] = useState(false);

  const activeDay = days.find((d) => d.id === activeDayId);

  const filteredExercises = availableExercises.filter((e) =>
    e.name.toLowerCase().includes(pickerSearch.toLowerCase())
  );

  async function addExercise(exId: string) {
    if (!activeDay) return;
    const order = (activeDay.plan_exercises.length || 0) + 1;
    const { data, error } = await supabase
      .from('plan_exercises')
      .insert({
        workout_day_id: activeDay.id,
        exercise_id: exId,
        exercise_order: order,
        sets: 3,
        reps: '10',
      })
      .select('*, exercise:exercises(*)')
      .single();
    if (error) {
      alert(error.message);
      return;
    }
    setDays((prev) =>
      prev.map((d) =>
        d.id === activeDay.id
          ? { ...d, plan_exercises: [...d.plan_exercises, data as PlanExercise] }
          : d
      )
    );
    setPickerOpen(false);
    setPickerSearch('');
  }

  async function updateExercise(peId: string, patch: Partial<PlanExercise>) {
    setDays((prev) =>
      prev.map((d) => ({
        ...d,
        plan_exercises: d.plan_exercises.map((pe) =>
          pe.id === peId ? { ...pe, ...patch } : pe
        ),
      }))
    );
    await supabase.from('plan_exercises').update(patch).eq('id', peId);
  }

  async function removeExercise(peId: string) {
    if (!confirm('להסיר את התרגיל מהאימון?')) return;
    await supabase.from('plan_exercises').delete().eq('id', peId);
    setDays((prev) =>
      prev.map((d) => ({
        ...d,
        plan_exercises: d.plan_exercises.filter((pe) => pe.id !== peId),
      }))
    );
  }

  async function moveExercise(dayId: string, peId: string, direction: 'up' | 'down') {
    const day = days.find((d) => d.id === dayId);
    if (!day) return;
    const idx = day.plan_exercises.findIndex((pe) => pe.id === peId);
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= day.plan_exercises.length) return;

    const reordered = [...day.plan_exercises];
    [reordered[idx], reordered[targetIdx]] = [reordered[targetIdx], reordered[idx]];
    const updated = reordered.map((pe, i) => ({ ...pe, exercise_order: i + 1 }));

    setDays((prev) => prev.map((d) => (d.id === dayId ? { ...d, plan_exercises: updated } : d)));
    await Promise.all(
      updated.map((pe) =>
        supabase.from('plan_exercises').update({ exercise_order: pe.exercise_order }).eq('id', pe.id)
      )
    );
  }

  async function changeStatus(newStatus: string) {
    setStatus(newStatus);
    await supabase.from('workout_plans').update({ status: newStatus }).eq('id', plan.id);
  }

  async function renameDay(dayId: string, name: string) {
    setDays((prev) => prev.map((d) => (d.id === dayId ? { ...d, name } : d)));
    await supabase.from('workout_days').update({ name }).eq('id', dayId);
  }

  return (
    <div className="space-y-6">
      <Link href="/trainer/workouts" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-brand">
        <ChevronRight className="w-4 h-4" />
        חזרה לתוכניות
      </Link>

      {/* Header */}
      <Card>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{plan.name}</h1>
            <p className="text-gray-500 text-sm mt-1">
              {plan.student?.full_name || 'תבנית כללית'} · {days.length} ימי אימון
            </p>
          </div>
          <div className="flex gap-2">
            <Select value={status} onChange={(e) => changeStatus(e.target.value)}>
              <option value="draft">טיוטה</option>
              <option value="active">פעילה</option>
              <option value="archived">בארכיון</option>
            </Select>
          </div>
        </div>
      </Card>

      {/* Day tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        {days.map((d) => (
          <button
            key={d.id}
            onClick={() => setActiveDayId(d.id)}
            className={`flex-shrink-0 px-5 py-3 rounded-xl font-semibold text-sm transition-all ${
              activeDayId === d.id
                ? 'bg-brand text-white shadow-soft'
                : 'bg-white text-gray-700 hover:bg-brand-50 border border-gray-200'
            }`}
          >
            {d.name}
            <span className="ml-2 text-xs opacity-75">({d.plan_exercises.length})</span>
          </button>
        ))}
      </div>

      {/* Active day */}
      {activeDay && (
        <Card>
          <div className="flex items-center gap-3 mb-6">
            <input
              value={activeDay.name}
              onChange={(e) => renameDay(activeDay.id, e.target.value)}
              className="text-xl font-bold text-gray-900 bg-transparent border-b-2 border-transparent focus:border-brand outline-none flex-1"
            />
            <Button onClick={() => setPickerOpen(true)}>
              <Plus className="w-4 h-4" />
              הוסף תרגיל
            </Button>
          </div>

          {activeDay.plan_exercises.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <DumbbellIcon className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p className="text-sm">אין עדיין תרגילים ביום הזה</p>
              <Button onClick={() => setPickerOpen(true)} className="mt-4">
                <Plus className="w-4 h-4" />
                הוסף תרגיל ראשון
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {activeDay.plan_exercises.map((pe, i) => (
                <div key={pe.id} className="border border-gray-200 rounded-xl p-4 bg-gray-50/50">
                  <div className="flex items-start gap-3">
                    <div className="flex flex-col gap-0.5 mt-1">
                      <button
                        onClick={() => moveExercise(activeDay.id, pe.id, 'up')}
                        disabled={i === 0}
                        className="p-1 hover:bg-gray-200 rounded disabled:opacity-30"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => moveExercise(activeDay.id, pe.id, 'down')}
                        disabled={i === activeDay.plan_exercises.length - 1}
                        className="p-1 hover:bg-gray-200 rounded disabled:opacity-30"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                    </div>

                    {pe.exercise.thumbnail_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={pe.exercise.thumbnail_url}
                        alt=""
                        className="w-16 h-16 rounded-lg object-cover flex-shrink-0"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-lg bg-brand-100 flex items-center justify-center flex-shrink-0">
                        <DumbbellIcon className="w-6 h-6 text-brand" />
                      </div>
                    )}

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-3">
                        <span className="text-xs font-bold text-gray-400">#{i + 1}</span>
                        <h4 className="font-bold text-gray-900">{pe.exercise.name}</h4>
                        <span className="text-xs px-2 py-0.5 bg-brand-50 text-brand rounded-full">
                          {MUSCLE_GROUP_LABELS[pe.exercise.muscle_group as keyof typeof MUSCLE_GROUP_LABELS]}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div>
                          <label className="block text-xs text-gray-500 mb-1">סטים</label>
                          <input
                            type="number"
                            min={1}
                            value={pe.sets}
                            onChange={(e) => updateExercise(pe.id, { sets: Number(e.target.value) })}
                            className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-brand focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-500 mb-1">חזרות</label>
                          <input
                            value={pe.reps}
                            onChange={(e) => updateExercise(pe.id, { reps: e.target.value })}
                            placeholder="8-12"
                            className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-brand focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-500 mb-1">משקל יעד (ק״ג)</label>
                          <input
                            type="number"
                            step="0.5"
                            value={pe.target_weight_kg ?? ''}
                            onChange={(e) =>
                              updateExercise(pe.id, {
                                target_weight_kg: e.target.value ? Number(e.target.value) : null,
                              })
                            }
                            className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-brand focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-500 mb-1">מנוחה (שניות)</label>
                          <input
                            type="number"
                            value={pe.rest_seconds ?? ''}
                            onChange={(e) =>
                              updateExercise(pe.id, {
                                rest_seconds: e.target.value ? Number(e.target.value) : null,
                              })
                            }
                            placeholder="60"
                            className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-brand focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="mt-3">
                        <input
                          value={pe.notes ?? ''}
                          onChange={(e) => updateExercise(pe.id, { notes: e.target.value })}
                          placeholder="הערות לתרגיל..."
                          className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-brand focus:outline-none"
                        />
                      </div>
                    </div>

                    <button
                      onClick={() => removeExercise(pe.id)}
                      className="p-2 text-red-500 hover:bg-red-50 rounded-lg flex-shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Exercise picker modal */}
      <Modal open={pickerOpen} onClose={() => setPickerOpen(false)} title="בחר תרגיל" size="lg">
        <div className="space-y-4">
          <div className="relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="חפש תרגיל..."
              value={pickerSearch}
              onChange={(e) => setPickerSearch(e.target.value)}
              className="w-full pr-10 pl-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand"
              autoFocus
            />
          </div>
          {filteredExercises.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-500 mb-4">לא נמצאו תרגילים</p>
              <Link href="/trainer/exercises" className="text-brand font-medium hover:underline">
                ← נהל את ספריית התרגילים
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[60vh] overflow-y-auto">
              {filteredExercises.map((ex) => (
                <button
                  key={ex.id}
                  onClick={() => addExercise(ex.id)}
                  className="text-right border border-gray-200 rounded-xl overflow-hidden hover:border-brand hover:shadow-md transition-all"
                >
                  {ex.thumbnail_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={ex.thumbnail_url} alt="" className="w-full aspect-video object-cover" />
                  ) : (
                    <div className="w-full aspect-video bg-gray-100 flex items-center justify-center">
                      <DumbbellIcon className="w-8 h-8 text-gray-300" />
                    </div>
                  )}
                  <div className="p-3">
                    <p className="font-semibold text-sm text-gray-900 line-clamp-1">{ex.name}</p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {MUSCLE_GROUP_LABELS[ex.muscle_group as keyof typeof MUSCLE_GROUP_LABELS]}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
