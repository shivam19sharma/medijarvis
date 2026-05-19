'use client';

import { useState, useEffect, useCallback } from 'react';
import { getPatient } from '@/lib/patient-store';
import type { PatientRecord } from '@/types/patient';

const DEMO_PATIENT: PatientRecord = {
  patient_id: 'PT-2024-001',
  created_at: '2024-01-01T00:00:00.000Z',
  primary: { pulse: 92, breathing: 'Labored', SpO2: 97, BP: '130/85', temperature: '37.8°C', consciousness: 'Alert' },
  secondary: { name: 'Priya Sharma', age: 34, blood_group: 'B+', weight: '68kg', allergies: ['Penicillin', 'NSAIDs'], current_medications: ['Hydroxychloroquine 200mg', 'Folic Acid 5mg'], emergency_contact: 'Ramesh Sharma — +91-9845001234' },
  conditions: ['Lupus (SLE)', 'Pregnancy — 28 weeks', 'Mild Anemia'],
  history: { past_illnesses: 'Recurrent UTIs 2021–2022', surgeries: 'Appendectomy 2019', family_history: 'Mother: Type 2 Diabetes. Father: Hypertension' },
  symptoms_log: [],
  notifications: [],
  current_severity: 0,
};

export function usePatient() {
  // Always start with DEMO_PATIENT so SSR and initial client render match exactly.
  // The real localStorage value is loaded in the effect below (client-only).
  const [patient, setPatient] = useState<PatientRecord>(DEMO_PATIENT);

  const refreshPatient = useCallback(() => {
    setPatient(getPatient());
  }, []);

  useEffect(() => {
    // Hydrate from localStorage after mount to avoid SSR mismatch
    refreshPatient();

    const handleUpdate = () => {
      setPatient(getPatient());
    };

    window.addEventListener('patient-updated', handleUpdate);
    return () => {
      window.removeEventListener('patient-updated', handleUpdate);
    };
  }, [refreshPatient]);

  return { patient, refreshPatient };
}