// lib/csv-store.ts

export interface CsvPatient {
  id: string;
  name: string;
  sex: string;
  age: number;
  visitDate: string;
  diagnosis: string;
  icd10: string;
  treatment: string;
  comorbidity: string;
  systolicBP: number;
  diastolicBP: number;
  heartRate: number;
  temperature: number;
  glucose: number;
  cholesterol: number;
  outcome: string;
  relapseRisk: number;
}

let cachedPatients: CsvPatient[] | null = null;

export async function loadCsvPatients(): Promise<CsvPatient[]> {
  if (cachedPatients) return cachedPatients;

  try {
    const res = await fetch('/patients.csv');

    if (!res.ok) {
      throw new Error(`CSV fetch failed: ${res.status}`);
    }

    const text = await res.text();

    const lines = text
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      .trim()
      .split('\n')
      .slice(1);

    cachedPatients = lines
      .filter((l) => l.trim().length > 0)
      .map((line) => {
        const cols = line.trim().split(',');

        const [
          id,
          name,
          sex,
          age,
          visitDate,
          diagnosis,
          icd10,
          treatment,
          comorbidity,
          sys,
          dia,
          hr,
          temp,
          glucose,
          chol,
          outcome,
          relapse,
        ] = cols;

        return {
          id: (id ?? '').trim(),
          name: (name ?? '').trim(),
          sex: (sex ?? '').trim(),
          age: parseInt(age ?? '0') || 0,
          visitDate: (visitDate ?? '').trim(),
          diagnosis: (diagnosis ?? '').trim(),
          icd10: (icd10 ?? '').trim(),
          treatment: (treatment ?? '').trim(),
          comorbidity: (comorbidity ?? '').trim(),
          systolicBP: parseInt(sys ?? '0') || 0,
          diastolicBP: parseInt(dia ?? '0') || 0,
          heartRate: parseInt(hr ?? '0') || 0,
          temperature: parseFloat(temp ?? '0') || 0,
          glucose: parseInt(glucose ?? '0') || 0,
          cholesterol: parseInt(chol ?? '0') || 0,
          outcome: (outcome ?? '').trim(),
          relapseRisk: parseInt(relapse ?? '0') || 0,
        };
      });

    return cachedPatients;
  } catch (err) {
    console.error('[csv-store] Failed to load patients.csv:', err);
    cachedPatients = [];
    return [];
  }
}

export function searchPatients(
  patients: CsvPatient[],
  query: string
): CsvPatient[] {
  const q = query.toLowerCase().trim();

  if (!q) return [];

  return patients
    .filter(
      (p) =>
        p.id.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.diagnosis.toLowerCase().includes(q) ||
        p.comorbidity.toLowerCase().includes(q) ||
        p.treatment.toLowerCase().includes(q) ||
        p.icd10.toLowerCase().includes(q)
    )
    .slice(0, 20);
}