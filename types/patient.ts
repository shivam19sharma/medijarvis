export interface PatientPrimary {
  pulse?: number;
  breathing?: string;
  SpO2?: number;
  BP?: string;
  temperature?: string;
  consciousness?: string;
  [key: string]: any;
}

export interface PatientSecondary {
  name?: string;
  age?: number;
  blood_group?: string;
  weight?: string;
  allergies?: string[];
  current_medications?: string[];
  emergency_contact?: string;
  [key: string]: any;
}

export interface SymptomLog {
  id: string;
  timestamp: string;
  symptom: string;
  severity_score: number;
  source: 'patient_chat' | 'voice_intake' | 'ocr_intake';
}

export interface DoctorNotification {
  id: string;
  timestamp: string;
  message: string;
  severity: number;
  seen: boolean;
}

export interface PatientRecord {
  patient_id: string;
  created_at: string;
  primary: PatientPrimary;
  secondary: PatientSecondary;
  conditions: string[];
  history: Record<string, any>;
  symptoms_log: SymptomLog[];
  notifications: DoctorNotification[];
  current_severity: number;
}

export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};
