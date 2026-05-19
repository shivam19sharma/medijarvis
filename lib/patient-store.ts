import type { PatientRecord, SymptomLog, DoctorNotification, DeepPartial } from '@/types/patient';

const STORAGE_KEY = 'medijarvis_patient';

const DEMO_PATIENT: PatientRecord = {
  patient_id: 'PT-2024-001',
  created_at: '2024-01-01T00:00:00.000Z',
  primary: {
    pulse: 92,
    breathing: 'Labored',
    SpO2: 97,
    BP: '130/85',
    temperature: '37.8°C',
    consciousness: 'Alert',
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
    past_illnesses: 'Recurrent UTIs 2021–2022',
    surgeries: 'Appendectomy 2019',
    family_history: 'Mother: Type 2 Diabetes. Father: Hypertension',
  },
  symptoms_log: [],
  notifications: [],
  current_severity: 0,
};

function deepMerge<T extends object>(target: T, source: DeepPartial<T>): T {
  const result = { ...target };
  for (const key in source) {
    const sourceVal = source[key as keyof DeepPartial<T>];
    const targetVal = target[key as keyof T];
    if (
      sourceVal !== null &&
      sourceVal !== undefined &&
      typeof sourceVal === 'object' &&
      !Array.isArray(sourceVal) &&
      typeof targetVal === 'object' &&
      targetVal !== null &&
      !Array.isArray(targetVal)
    ) {
      (result as any)[key] = deepMerge(targetVal as any, sourceVal as any);
    } else if (sourceVal !== undefined) {
      (result as any)[key] = sourceVal;
    }
  }
  return result;
}

export function getPatient(): PatientRecord {
  if (typeof window === 'undefined') return { ...DEMO_PATIENT };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const demo = { ...DEMO_PATIENT, created_at: new Date().toISOString() };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(demo));
      return demo;
    }
    return JSON.parse(raw) as PatientRecord;
  } catch {
    return { ...DEMO_PATIENT };
  }
}

export function savePatient(p: PatientRecord): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
    window.dispatchEvent(new CustomEvent('patient-updated'));
  } catch {}
}

export function mergePatientData(partial: DeepPartial<PatientRecord>): void {
  if (typeof window === 'undefined') return;
  const current = getPatient();
  const merged = deepMerge(current, partial);
  savePatient(merged);
}

export function addSymptomLog(log: Omit<SymptomLog, 'id'>): void {
  if (typeof window === 'undefined') return;
  const patient = getPatient();
  const newLog: SymptomLog = { ...log, id: crypto.randomUUID() };
  patient.symptoms_log = [...patient.symptoms_log, newLog];
  savePatient(patient);
}

export function addNotification(n: Omit<DoctorNotification, 'id'>): void {
  if (typeof window === 'undefined') return;
  const patient = getPatient();
  const newNotif: DoctorNotification = { ...n, id: crypto.randomUUID() };
  patient.notifications = [...patient.notifications, newNotif];
  savePatient(patient);
}

export function markAllNotificationsSeen(): void {
  if (typeof window === 'undefined') return;
  const patient = getPatient();
  patient.notifications = patient.notifications.map((n) => ({ ...n, seen: true }));
  savePatient(patient);
}

export function getUnseenCount(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const patient = getPatient();
    return patient.notifications.filter((n) => !n.seen).length;
  } catch {
    return 0;
  }
}

/**
 * Completely replace the active patient record (used when switching patients
 * from search — we do NOT want the old record's fields to bleed through).
 */
export function replacePatient(p: PatientRecord): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
    window.dispatchEvent(new CustomEvent('patient-updated'));
  } catch {}
}

/**
 * Clear to a blank new-admission template so nurses can fill fields fresh.
 */
export function newAdmission(): void {
  if (typeof window === 'undefined') return;
  try {
    const blank: PatientRecord = {
      patient_id: `PT-NEW-${Date.now()}`,
      created_at: new Date().toISOString(),
      primary: { pulse: 0, breathing: '', SpO2: 0, BP: '', temperature: '', consciousness: '' },
      secondary: { name: '', age: 0, blood_group: '', weight: '', allergies: [], current_medications: [], emergency_contact: '' },
      conditions: [],
      history: { past_illnesses: '', surgeries: '', family_history: '' },
      symptoms_log: [],
      notifications: [],
      current_severity: 0,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(blank));
    window.dispatchEvent(new CustomEvent('patient-updated'));
  } catch {}
}

export function resetToDemo(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(STORAGE_KEY);
    getPatient(); // re-seed
    window.dispatchEvent(new CustomEvent('patient-updated'));
  } catch {}
}