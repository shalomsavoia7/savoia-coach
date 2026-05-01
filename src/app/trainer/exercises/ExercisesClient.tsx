'use client';

import { useState, useMemo } from 'react';
import { Plus, Search, Edit2, Trash2, Play, Dumbbell as DumbbellIcon } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input, Textarea, Select } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { createClient } from '@/lib/supabase/client';
import { MUSCLE_GROUP_LABELS, EQUIPMENT_LABELS } from '@/lib/utils/labels';
import { extractYouTubeId, youtubeThumbnail } from '@/lib/utils/youtube';
import type { MuscleGroup, EquipmentType } from '@/lib/types/database';

interface Exercise {
  id: string;
  trainer_id: string;
  name: string;
  description: string | null;
  instructions: string | null;
  youtube_url: string | null;
  thumbnail_url: string | null;
  muscle_group: MuscleGroup;
  equipment: EquipmentType;
  difficulty: number | null;
  created_at: string;
}

interface Props {
  initialExercises: Exercise[];
  trainerId: string;
}

const EMPTY_FORM = {
  name: '',
  description: '',
  instructions: '',
  youtube_url: '',
  muscle_group: 'chest' as MuscleGroup,
  equipment: 'bodyweight' as EquipmentType,
  difficulty: 3,
};

export function ExercisesClient({ initialExercises, trainerId }: Props) {
  const supabase = createClient();
  const [exercises, setExercises] = useState<Exercise[]>(initialExercises);
  const [search, setSearch] = useState('');
  const [filterMuscle, setFilterMuscle] = useState<MuscleGroup | 'all'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Exercise | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return exercises.filter((e) => {
      const matchesSearch = e.name.toLowerCase().includes(search.toLowerCase());
      const matchesMuscle = filterMuscle === 'all' || e.muscle_group === filterMuscle;
      return matchesSearch && matchesMuscle;
    });
  }, [exercises, search, filterMuscle]);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setError(null);
    setModalOpen(true);
  }

  function openEdit(ex: Exercise) {
    setEditing(ex);
    setForm({
      name: ex.name,
      description: ex.description ?? '',
      instructions: ex.instructions ?? '',
      youtube_url: ex.youtube_url ?? '',
      muscle_group: ex.muscle_group,
      equipment: ex.equipment,
      difficulty: ex.difficulty ?? 3,
    });
    setError(null);
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const thumbnail_url = form.youtube_url ? youtubeThumbnail(form.youtube_url) : null;

      if (editing) {
        const { data, error: updErr } = await supabase
          .from('exercises')
          .update({ ...form, thumbnail_url })
          .eq('id', editing.id)
          .select()
          .single();
        if (updErr) throw updErr;
        setExercises((prev) => prev.map((x) => (x.id === editing.id ? (data as Exercise) : x)));
      } else {
        const { data, error: insErr } = await supabase
          .from('exercises')
          .insert({ ...form, thumbnail_url, trainer_id: trainerId })
          .select()
          .single();
        if (insErr) throw insErr;
        setExercises((prev) => [data as Exercise, ...prev]);
      }
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'שגיאה בשמירה');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('למחוק את התרגיל? פעולה זו אינה הפיכה.')) return;
    const { error: delErr } = await supabase.from('exercises').delete().eq('id', id);
    if (delErr) {
      alert('שגיאה במחיקה: ' + delErr.message);
      return;
    }
    setExercises((prev) => prev.filter((e) => e.id !== id));
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">ספריית תרגילים</h1>
          <p className="text-gray-500 mt-1">{exercises.length} תרגילים בספרייה שלך</p>
        </div>
        <Button onClick={openCreate} size="lg">
          <Plus className="w-5 h-5" />
          תרגיל חדש
        </Button>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="חפש תרגיל..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pr-10 pl-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand"
            />
          </div>
          <select
            value={filterMuscle}
            onChange={(e) => setFilterMuscle(e.target.value as MuscleGroup | 'all')}
            className="px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand"
          >
            <option value="all">כל קבוצות השריר</option>
            {Object.entries(MUSCLE_GROUP_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </div>
      </Card>

      {/* Grid */}
      {filtered.length === 0 ? (
        <Card className="text-center py-16">
          <DumbbellIcon className="w-16 h-16 mx-auto text-gray-300 mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            {exercises.length === 0 ? 'הספרייה ריקה' : 'לא נמצאו תרגילים'}
          </h3>
          <p className="text-gray-500 mb-6">
            {exercises.length === 0
              ? 'התחל בלהוסיף את התרגיל הראשון לספרייה שלך'
              : 'נסה חיפוש אחר או שנה את הסינון'}
          </p>
          {exercises.length === 0 && (
            <Button onClick={openCreate}><Plus className="w-5 h-5" />הוסף תרגיל</Button>
          )}
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((ex) => (
            <Card key={ex.id} className="overflow-hidden p-0 group">
              <div className="relative aspect-video bg-gray-100">
                {ex.thumbnail_url ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={ex.thumbnail_url}
                      alt={ex.name}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center">
                      <Play className="w-12 h-12 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                  </>
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <DumbbellIcon className="w-12 h-12 text-gray-300" />
                  </div>
                )}
                <div className="absolute top-2 right-2">
                  <span className="px-2 py-1 text-xs font-bold bg-brand text-white rounded-lg">
                    {MUSCLE_GROUP_LABELS[ex.muscle_group]}
                  </span>
                </div>
              </div>
              <div className="p-4">
                <h3 className="font-bold text-gray-900 mb-1 line-clamp-1">{ex.name}</h3>
                <p className="text-xs text-gray-500 mb-3">{EQUIPMENT_LABELS[ex.equipment]}</p>
                <div className="flex gap-2">
                  <Button variant="ghost" size="sm" className="flex-1" onClick={() => openEdit(ex)}>
                    <Edit2 className="w-4 h-4" />
                    עריכה
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => handleDelete(ex.id)} className="text-red-600 hover:bg-red-50">
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Create/Edit modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'עריכת תרגיל' : 'תרגיל חדש'}
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="שם התרגיל *"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="לחיצת חזה במוט"
          />

          <div className="grid sm:grid-cols-2 gap-4">
            <Select
              label="קבוצת שריר *"
              value={form.muscle_group}
              onChange={(e) => setForm({ ...form, muscle_group: e.target.value as MuscleGroup })}
            >
              {Object.entries(MUSCLE_GROUP_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </Select>

            <Select
              label="ציוד *"
              value={form.equipment}
              onChange={(e) => setForm({ ...form, equipment: e.target.value as EquipmentType })}
            >
              {Object.entries(EQUIPMENT_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </Select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              רמת קושי: {form.difficulty} / 5
            </label>
            <input
              type="range"
              min={1}
              max={5}
              value={form.difficulty}
              onChange={(e) => setForm({ ...form, difficulty: Number(e.target.value) })}
              className="w-full accent-brand"
            />
          </div>

          <Input
            label="קישור YouTube"
            type="url"
            dir="ltr"
            value={form.youtube_url}
            onChange={(e) => setForm({ ...form, youtube_url: e.target.value })}
            placeholder="https://www.youtube.com/watch?v=..."
          />
          {form.youtube_url && extractYouTubeId(form.youtube_url) && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={youtubeThumbnail(form.youtube_url)!}
              alt="תצוגה מקדימה"
              className="w-full max-w-xs rounded-lg border border-gray-200"
            />
          )}

          <Textarea
            label="תיאור קצר"
            rows={2}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="תרגיל בסיסי לפיתוח שרירי החזה..."
          />

          <Textarea
            label="הוראות ביצוע"
            rows={4}
            value={form.instructions}
            onChange={(e) => setForm({ ...form, instructions: e.target.value })}
            placeholder="1. שכב על הספסל...&#10;2. אחוז במוט..."
          />

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <Button type="submit" loading={saving} className="flex-1">
              {editing ? 'שמירת שינויים' : 'יצירת תרגיל'}
            </Button>
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              ביטול
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
