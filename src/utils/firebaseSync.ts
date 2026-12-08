import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { doc, getDoc, getFirestore, onSnapshot, setDoc, type Firestore } from 'firebase/firestore';
import { FIREBASE_CONFIG } from '../firebaseConfig';
import type { AppData } from '../types';

export interface FirebaseConfigInput {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId: string;
}

const FB_CFG_KEY = 'dj_event_firebase_cfg_v1';
const DOC_COLLECTION = 'dj_registers';
const DOC_ID = 'main_register';

export function hasHardcodedFirebaseConfig(): boolean {
  return Boolean(FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.projectId && FIREBASE_CONFIG.appId);
}

export function loadFirebaseConfig(): FirebaseConfigInput | null {
  if (hasHardcodedFirebaseConfig()) {
    return FIREBASE_CONFIG;
  }
  try {
    const raw = localStorage.getItem(FB_CFG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as FirebaseConfigInput;
      if (parsed && parsed.apiKey && parsed.projectId) {
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  return null;
}

export function saveFirebaseConfig(cfg: FirebaseConfigInput | null): void {
  if (!cfg) {
    localStorage.removeItem(FB_CFG_KEY);
  } else {
    localStorage.setItem(FB_CFG_KEY, JSON.stringify(cfg));
  }
}

let cachedApp: FirebaseApp | null = null;
let cachedDb: Firestore | null = null;
let cachedKey = '';

export function getFirestoreInstance(cfg: FirebaseConfigInput): Firestore {
  const key = `${cfg.projectId}_${cfg.apiKey}`;
  if (cachedDb && cachedKey === key) return cachedDb;
  const existing = getApps().find((a) => a.name === key);
  cachedApp = existing || initializeApp(cfg, key);
  cachedDb = getFirestore(cachedApp);
  cachedKey = key;
  return cachedDb;
}

export async function pushToFirestore(cfg: FirebaseConfigInput, data: AppData): Promise<void> {
  const db = getFirestoreInstance(cfg);
  const ref = doc(db, DOC_COLLECTION, DOC_ID);
  // Strip undefined values for Firestore compatibility
  const clean = JSON.parse(JSON.stringify(data));
  await setDoc(ref, {
    payload: clean,
    updatedAt: new Date().toISOString(),
  });
}

export async function pullFromFirestore(cfg: FirebaseConfigInput): Promise<AppData | null> {
  const db = getFirestoreInstance(cfg);
  const ref = doc(db, DOC_COLLECTION, DOC_ID);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  const raw = snap.data()?.payload as AppData | undefined;
  if (!raw || !Array.isArray(raw.parties) || !raw.settings) return null;
  return raw;
}

export function subscribeFirestore(
  cfg: FirebaseConfigInput,
  onData: (data: AppData) => void,
  onError: (err: Error) => void
): () => void {
  const db = getFirestoreInstance(cfg);
  const ref = doc(db, DOC_COLLECTION, DOC_ID);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) return;
      const raw = snap.data()?.payload as AppData | undefined;
      if (raw && Array.isArray(raw.parties) && raw.settings) {
        onData(raw);
      }
    },
    (err) => onError(err)
  );
}
