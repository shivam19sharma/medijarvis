// Patient data schema and initial demo data

export interface PatientPrimary {
  pulse?: number;
  breathing?: string;
  SpO2?: number;
  consciousness?: string;
  BP?: string;
  temperature?: string;
  [key: string]: string | number | undefined;
}

export interface PatientSecondary {
  name?: string;
  age?: number;
  blood_group?: string;
  weight?: string;
  allergies?: string[];
  current_medications?: string[];
  emergency_contact?: string;
  [key: string]: string | number | string[] | undefined;
}

export interface PatientHistory {
  past_illnesses?: string;
  surgeries?: string;
  family_history?: string;
  [key: string]: string | undefined;
}

export interface SymptomLog {
  timestamp: string;
  symptom: string;
  severity_score: number;
  source: 'patient_chat' | 'manual';
}

export interface Notification {
  id: string;
  timestamp: string;
  message: string;
  severity: number;
  seen: boolean;
}

export interface Patient {
  patient_id: string;
  created_at: string;
  primary: PatientPrimary;
  secondary: PatientSecondary;
  conditions: string[];
  history: PatientHistory;
  symptoms_log: SymptomLog[];
  notifications: Notification[];
  current_severity: number;
}

export const DEMO_PATIENT: Patient = {
  patient_id: 'PT-2024-001',
  created_at: '2024-01-15T09:30:00Z',
  primary: {
    pulse: 92,
    breathing: 'Labored',
    SpO2: 97,
    consciousness: 'Alert',
    BP: '130/85',
    temperature: '37.8°C',
  },
  secondary: {
    name: 'Priya Sharma',
    age: 34,
    blood_group: 'B+',
    weight: '68kg',
    allergies: ['Penicillin', 'NSAIDs'],
    current_medications: ['Hydroxychloroquine 200mg', 'Folic Acid 5mg'],
    emergency_contact: 'Ramesh Sharma — +91-9845001234',
  },
  conditions: ['Lupus (SLE)', 'Pregnancy — 28 weeks', 'Mild Anemia'],
  history: {
    past_illnesses: 'Recurrent UTIs 2021-2022',
    surgeries: 'Appendectomy 2019',
    family_history: 'Mother: Type 2 Diabetes. Father: Hypertension',
  },
  symptoms_log: [],
  notifications: [],
  current_severity: 0,
};

export const STORAGE_KEY = 'medijarvis_patient';
