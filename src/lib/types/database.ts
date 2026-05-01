/**
 * סוגי ה-Database של Supabase — placeholder ליברלי.
 *
 * לאחר יצירת הפרויקט והרצת ה-SQL, ייצרו את הטיפוסים האמיתיים עם:
 *
 *   npx supabase gen types typescript --project-id <PROJECT_ID> > src/lib/types/database.ts
 *
 * וזה יחליף את הקובץ הזה בטיפוסים מדויקים וחזקים.
 */

export type Json = string | number | boolean | null | { [key: string]: Json } | Json[];

export type UserRole = 'trainer' | 'student';

export type MuscleGroup =
  | 'chest' | 'back' | 'shoulders' | 'biceps' | 'triceps'
  | 'legs' | 'glutes' | 'core' | 'cardio' | 'full_body';

export type EquipmentType =
  | 'bodyweight' | 'barbell' | 'dumbbell' | 'machine'
  | 'cable' | 'kettlebell' | 'band' | 'other';

type AnyTable = {
  Row: { [k: string]: any };
  Insert: { [k: string]: any };
  Update: { [k: string]: any };
  Relationships: any[];
};

export interface Database {
  public: {
    Tables: {
      profiles: AnyTable;
      exercises: AnyTable;
      workout_plans: AnyTable;
      workout_days: AnyTable;
      plan_exercises: AnyTable;
      workout_sessions: AnyTable;
      set_logs: AnyTable;
      checkins: AnyTable;
      checkin_photos: AnyTable;
      conversations: AnyTable;
      messages: AnyTable;
      nutrition_plans: AnyTable;
      nutrition_meals: AnyTable;
    };
    Views: { [k: string]: AnyTable };
    Functions: { [k: string]: any };
    Enums: {
      user_role: UserRole;
      muscle_group: MuscleGroup;
      equipment_type: EquipmentType;
    };
    CompositeTypes: { [k: string]: any };
  };
}
