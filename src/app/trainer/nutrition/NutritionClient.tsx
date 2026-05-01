'use client';

import { useState } from 'react';
import { Plus, Apple, Trash2, Edit2, ChevronDown, ChevronUp } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Textarea, Select } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { createClient } from '@/lib/supabase/client';

interface Meal {
  id: string;
  plan_id: string;
  meal_order: number;
  name: string;
  time_of_day: string | null;
  description: string | null;
  calories: number | null;
  protein_g: number | null;
  carbs_g: number | null;
  fat_g: number | null;
}

interface Plan {
  id: string;
  trainer_id: string;
  student_id: string;
  name: string;
  daily_calories: number | null;
  protein_g: number | null;
  carbs_g: number | null;
  fat_g: number | null;
  notes: string | null;
  active: boolean;
  student: { id: string; full_name: string } | null;
  meals: Meal[];
}

interface Props {
  initialPlans: Plan[];
  students: { id: string; full_name: string }[];
  trainerId: string;
}

const EMPTY_PLAN = {
  name: '',
  student_id: '',
  daily_calories: '',
  protein_g: '',
  carbs_g: '',
  fat_g: '',
  notes: '',
};

const EMPTY_MEAL = {
  name: '',
  time_of_day: '',
  description: '',
  calories: '',
  protein_g: '',
  carbs_g: '',
  fat_g: '',
};

export function NutritionClient({ initialPlans, students, trainerId }: Props) {
  const supabase = createClient();
  const [plans, setPlans] = useState<Plan[]>(initialPlans);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<Plan | null>(null);
  const [planForm, setPlanForm] = useState(EMPTY_PLAN);
  const [mealModalOpen, setMealModalOpen] = useState(false);
  const [activeMealPlanId, setActiveMealPlanId] = useState<string | null>(null);
  const [mealForm, setMealForm] = useState(EMPTY_MEAL);
  const [saving, setSaving] = useState(false);

  function openCreatePlan() {
    setEditingPlan(null);
    setPlanForm(EMPTY_PLAN);
    setPlanModalOpen(true);
  }

  function openEditPlan(p: Plan) {
    setEditingPlan(p);
    setPlanForm({
      name: p.name,
      student_id: p.student_id,
      daily_calories: p.daily_calories?.toString() ?? '',
      protein_g: p.protein_g?.toString() ?? '',
      carbs_g: p.carbs_g?.toString() ?? '',
      fat_g: p.fat_g?.toString() ?? '',
      notes: p.notes ?? '',
    });
    setPlanModalOpen(true);
  }

  async function savePlan(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const payload: any = {
      trainer_id: trainerId,
      student_id: planForm.student_id,
      name: planForm.name,
      daily_calories: planForm.daily_calories ? Number(planForm.daily_calories) : null,
      protein_g: planForm.protein_g ? Number(planForm.protein_g) : null,
      carbs_g: planForm.carbs_g ? Number(planForm.carbs_g) : null,
      fat_g: planForm.fat_g ? Number(planForm.fat_g) : null,
      notes: planForm.notes || null,
    };

    if (editingPlan) {
      const { data } = await supabase
        .from('nutrition_plans')
        .update(payload)
        .eq('id', editingPlan.id)
        .select('*, student:profiles!nutrition_plans_student_id_fkey(id, full_name), meals:nutrition_meals(*)')
        .single();
      if (data) setPlans((prev) => prev.map((p) => (p.id === editingPlan.id ? (data as Plan) : p)));
    } else {
      const { data } = await supabase
        .from('nutrition_plans')
        .insert(payload)
        .select('*, student:profiles!nutrition_plans_student_id_fkey(id, full_name), meals:nutrition_meals(*)')
        .single();
      if (data) setPlans((prev) => [data as Plan, ...prev]);
    }
    setSaving(false);
    setPlanModalOpen(false);
  }

  async function deletePlan(id: string) {
    if (!confirm('למחוק את התוכנית?')) return;
    await supabase.from('nutrition_plans').delete().eq('id', id);
    setPlans((prev) => prev.filter((p) => p.id !== id));
  }

  function openAddMeal(planId: string) {
    setActiveMealPlanId(planId);
    setMealForm(EMPTY_MEAL);
    setMealModalOpen(true);
  }

  async function saveMeal(e: React.FormEvent) {
    e.preventDefault();
    if (!activeMealPlanId) return;
    setSaving(true);
    const plan = plans.find((p) => p.id === activeMealPlanId);
    const order = (plan?.meals.length || 0) + 1;

    const { data } = await supabase
      .from('nutrition_meals')
      .insert({
        plan_id: activeMealPlanId,
        meal_order: order,
        name: mealForm.name,
        time_of_day: mealForm.time_of_day || null,
        description: mealForm.description || null,
        calories: mealForm.calories ? Number(mealForm.calories) : null,
        protein_g: mealForm.protein_g ? Number(mealForm.protein_g) : null,
        carbs_g: mealForm.carbs_g ? Number(mealForm.carbs_g) : null,
        fat_g: mealForm.fat_g ? Number(mealForm.fat_g) : null,
      })
      .select()
      .single();

    if (data) {
      setPlans((prev) =>
        prev.map((p) =>
          p.id === activeMealPlanId
            ? { ...p, meals: [...p.meals, data as Meal] }
            : p
        )
      );
    }
    setSaving(false);
    setMealModalOpen(false);
  }

  async function deleteMeal(planId: string, mealId: string) {
    await supabase.from('nutrition_meals').delete().eq('id', mealId);
    setPlans((prev) =>
      prev.map((p) =>
        p.id === planId ? { ...p, meals: p.meals.filter((m) => m.id !== mealId) } : p
      )
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">תוכניות תזונה</h1>
          <p className="text-gray-500 mt-1">{plans.length} תוכניות</p>
        </div>
        <Button onClick={openCreatePlan} size="lg" disabled={students.length === 0}>
          <Plus className="w-5 h-5" />
          תוכנית חדשה
        </Button>
      </div>

      {students.length === 0 ? (
        <Card className="text-center py-12">
          <Apple className="w-12 h-12 mx-auto text-gray-300 mb-3" />
          <p className="text-gray-500">צריך תחילה להוסיף מתאמנים</p>
        </Card>
      ) : plans.length === 0 ? (
        <Card className="text-center py-16">
          <Apple className="w-16 h-16 mx-auto text-gray-300 mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">אין עדיין תוכניות תזונה</h3>
          <p className="text-gray-500 mb-6">בנה תוכנית למתאמן הראשון שלך</p>
          <Button onClick={openCreatePlan}><Plus className="w-5 h-5" />תוכנית חדשה</Button>
        </Card>
      ) : (
        <div className="space-y-3">
          {plans.map((p) => {
            const expanded = expandedId === p.id;
            return (
              <Card key={p.id} className="p-0 overflow-hidden">
                <div
                  className="p-4 cursor-pointer hover:bg-gray-50"
                  onClick={() => setExpandedId(expanded ? null : p.id)}
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center">
                      <Apple className="w-6 h-6 text-emerald-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-gray-900">{p.name}</h3>
                      <p className="text-sm text-gray-500">
                        {p.student?.full_name} ·{' '}
                        {p.daily_calories ? `${p.daily_calories} קק״ל` : 'ללא יעד קלורי'} ·{' '}
                        {p.meals.length} ארוחות
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={(e) => { e.stopPropagation(); openEditPlan(p); }}
                        className="p-2 hover:bg-gray-100 rounded-lg"
                      >
                        <Edit2 className="w-4 h-4 text-gray-500" />
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); deletePlan(p.id); }}
                        className="p-2 hover:bg-red-50 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4 text-red-500" />
                      </button>
                      {expanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                    </div>
                  </div>
                </div>

                {expanded && (
                  <div className="border-t border-gray-100 p-4 bg-gray-50/50 space-y-3">
                    {/* Macros summary */}
                    {(p.protein_g || p.carbs_g || p.fat_g) && (
                      <div className="grid grid-cols-3 gap-3">
                        <div className="bg-white rounded-lg p-3 text-center">
                          <p className="text-xs text-gray-500 mb-1">חלבון</p>
                          <p className="font-bold text-gray-900">{p.protein_g ?? '—'}g</p>
                        </div>
                        <div className="bg-white rounded-lg p-3 text-center">
                          <p className="text-xs text-gray-500 mb-1">פחמימות</p>
                          <p className="font-bold text-gray-900">{p.carbs_g ?? '—'}g</p>
                        </div>
                        <div className="bg-white rounded-lg p-3 text-center">
                          <p className="text-xs text-gray-500 mb-1">שומן</p>
                          <p className="font-bold text-gray-900">{p.fat_g ?? '—'}g</p>
                        </div>
                      </div>
                    )}

                    {/* Meals */}
                    <div className="flex items-center justify-between">
                      <h4 className="font-semibold text-gray-900 text-sm">ארוחות</h4>
                      <Button size="sm" onClick={() => openAddMeal(p.id)}>
                        <Plus className="w-4 h-4" />
                        הוסף ארוחה
                      </Button>
                    </div>

                    {p.meals.length === 0 ? (
                      <p className="text-sm text-gray-400 text-center py-4">אין עדיין ארוחות</p>
                    ) : (
                      <div className="space-y-2">
                        {[...p.meals].sort((a, b) => a.meal_order - b.meal_order).map((m) => (
                          <div key={m.id} className="bg-white rounded-lg p-3 flex items-start gap-3">
                            <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-sm font-bold flex-shrink-0">
                              {m.meal_order}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <p className="font-semibold text-gray-900 text-sm">{m.name}</p>
                                {m.time_of_day && (
                                  <span className="text-xs text-gray-500">{m.time_of_day}</span>
                                )}
                              </div>
                              {m.description && (
                                <p className="text-xs text-gray-600 mb-1">{m.description}</p>
                              )}
                              <div className="flex gap-3 text-xs text-gray-500">
                                {m.calories && <span>{m.calories} קק״ל</span>}
                                {m.protein_g && <span>חלבון: {m.protein_g}g</span>}
                                {m.carbs_g && <span>פחמ׳: {m.carbs_g}g</span>}
                                {m.fat_g && <span>שומן: {m.fat_g}g</span>}
                              </div>
                            </div>
                            <button
                              onClick={() => deleteMeal(p.id, m.id)}
                              className="p-1 hover:bg-red-50 rounded text-red-500"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {p.notes && (
                      <div className="bg-amber-50 border border-amber-100 rounded-lg p-3">
                        <p className="text-xs font-semibold text-amber-700 mb-1">הערות</p>
                        <p className="text-sm text-gray-700">{p.notes}</p>
                      </div>
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Plan modal */}
      <Modal
        open={planModalOpen}
        onClose={() => setPlanModalOpen(false)}
        title={editingPlan ? 'עריכת תוכנית' : 'תוכנית תזונה חדשה'}
        size="lg"
      >
        <form onSubmit={savePlan} className="space-y-4">
          <Input
            label="שם התוכנית *"
            required
            value={planForm.name}
            onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })}
            placeholder="תוכנית חיטוב יוני"
          />
          <Select
            label="מתאמן *"
            required
            value={planForm.student_id}
            onChange={(e) => setPlanForm({ ...planForm, student_id: e.target.value })}
          >
            <option value="">— בחר מתאמן —</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>{s.full_name}</option>
            ))}
          </Select>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Input
              label="קק״ל יומי"
              type="number"
              value={planForm.daily_calories}
              onChange={(e) => setPlanForm({ ...planForm, daily_calories: e.target.value })}
              placeholder="2200"
            />
            <Input
              label="חלבון (g)"
              type="number"
              value={planForm.protein_g}
              onChange={(e) => setPlanForm({ ...planForm, protein_g: e.target.value })}
              placeholder="160"
            />
            <Input
              label="פחמ׳ (g)"
              type="number"
              value={planForm.carbs_g}
              onChange={(e) => setPlanForm({ ...planForm, carbs_g: e.target.value })}
              placeholder="220"
            />
            <Input
              label="שומן (g)"
              type="number"
              value={planForm.fat_g}
              onChange={(e) => setPlanForm({ ...planForm, fat_g: e.target.value })}
              placeholder="70"
            />
          </div>

          <Textarea
            label="הערות"
            rows={3}
            value={planForm.notes}
            onChange={(e) => setPlanForm({ ...planForm, notes: e.target.value })}
            placeholder="המלצות כלליות, איסורים, השלמות..."
          />

          <div className="flex gap-3 pt-2">
            <Button type="submit" loading={saving} className="flex-1">
              {editingPlan ? 'שמור' : 'צור תוכנית'}
            </Button>
            <Button type="button" variant="ghost" onClick={() => setPlanModalOpen(false)}>
              ביטול
            </Button>
          </div>
        </form>
      </Modal>

      {/* Meal modal */}
      <Modal open={mealModalOpen} onClose={() => setMealModalOpen(false)} title="ארוחה חדשה" size="md">
        <form onSubmit={saveMeal} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="שם הארוחה *"
              required
              value={mealForm.name}
              onChange={(e) => setMealForm({ ...mealForm, name: e.target.value })}
              placeholder="ארוחת בוקר"
            />
            <Input
              label="שעה"
              type="time"
              value={mealForm.time_of_day}
              onChange={(e) => setMealForm({ ...mealForm, time_of_day: e.target.value })}
            />
          </div>
          <Textarea
            label="תיאור / מצרכים"
            rows={3}
            value={mealForm.description}
            onChange={(e) => setMealForm({ ...mealForm, description: e.target.value })}
            placeholder="100g שיבולת שועל, חלב 1%, בננה, חמאת בוטנים..."
          />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Input label="קק״ל" type="number" value={mealForm.calories}
              onChange={(e) => setMealForm({ ...mealForm, calories: e.target.value })} />
            <Input label="חלבון (g)" type="number" value={mealForm.protein_g}
              onChange={(e) => setMealForm({ ...mealForm, protein_g: e.target.value })} />
            <Input label="פחמ׳ (g)" type="number" value={mealForm.carbs_g}
              onChange={(e) => setMealForm({ ...mealForm, carbs_g: e.target.value })} />
            <Input label="שומן (g)" type="number" value={mealForm.fat_g}
              onChange={(e) => setMealForm({ ...mealForm, fat_g: e.target.value })} />
          </div>
          <div className="flex gap-3 pt-2">
            <Button type="submit" loading={saving} className="flex-1">הוסף</Button>
            <Button type="button" variant="ghost" onClick={() => setMealModalOpen(false)}>ביטול</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
