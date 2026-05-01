import type { MuscleGroup, EquipmentType } from '@/lib/types/database';

export const MUSCLE_GROUP_LABELS: Record<MuscleGroup, string> = {
  chest: 'חזה',
  back: 'גב',
  shoulders: 'כתפיים',
  biceps: 'ביצפס',
  triceps: 'טריצפס',
  legs: 'רגליים',
  glutes: 'ישבן',
  core: 'בטן/ליבה',
  cardio: 'אירובי',
  full_body: 'גוף מלא',
};

export const EQUIPMENT_LABELS: Record<EquipmentType, string> = {
  bodyweight: 'משקל גוף',
  barbell: 'מוט',
  dumbbell: 'משקולות יד',
  machine: 'מכונה',
  cable: 'כבל',
  kettlebell: 'קטלבל',
  band: 'גומיה',
  other: 'אחר',
};

export const DAYS_OF_WEEK_HE = [
  'ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'
];

export const MONTHS_HE = [
  'ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני',
  'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר',
];
