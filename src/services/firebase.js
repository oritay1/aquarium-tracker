import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  onSnapshot,
  setDoc,
  updateDoc,
  deleteDoc,
  runTransaction,
} from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyAPFBfVBtvqGv-zvHiMKIHv2f-2XfeP9tQ",
  authDomain: "aquarium-tracker-5afbd.firebaseapp.com",
  projectId: "aquarium-tracker-5afbd",
  storageBucket: "aquarium-tracker-5afbd.firebasestorage.app",
  messagingSenderId: "495215640360",
  appId: "1:495215640360:web:ba45e6e0ebd51eb6935a1d",
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);

// --- Authentication (Google sign-in). Access control itself is enforced by Firestore security rules. ---
export function subscribeToAuth(callback) {
  return onAuthStateChanged(auth, callback);
}

export async function signInWithGoogle() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  await signInWithPopup(auth, provider);
}

export async function signOutUser() {
  await signOut(auth);
}
const PROFILES_COLLECTION = 'profiles';

// Scalar profile settings edited through ProfileModal. History arrays (waterTests, lights, ...) are
// deliberately excluded so that saving the profile form can never overwrite concurrently-added entries.
export const PROFILE_FIELDS = [
  'name', 'type', 'techLevel', 'setupDate',
  'length', 'width', 'height', 'glassThickness', 'actualVolume',
  'baseSubstrate', 'baseSubstrateCustom', 'baseSubstrateAmount',
  'mainSubstrate', 'mainSubstrateCustom', 'mainSubstrateAmount',
  'isFertilized', 'filterModel', 'waterSource', 'deletePasswordHash',
];

export function pickProfileFields(data) {
  const out = {};
  for (const key of PROFILE_FIELDS) {
    if (data[key] !== undefined) out[key] = data[key];
  }
  return out;
}

export function subscribeToProfiles(callback, onError) {
  const colRef = collection(db, PROFILES_COLLECTION);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const profiles = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      profiles.sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || ''));
      callback(profiles);
    },
    (error) => {
      console.error('Firestore subscription error:', error);
      if (onError) onError(error);
    }
  );
}

export async function createProfile(profileData) {
  const id = `tank_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const payload = {
    ...pickProfileFields(profileData),
    createdAt: new Date().toISOString(),
    waterTests: [],
    waterChanges: [],
    maintenanceLogs: [],
    plants: [],
    livestock: [],
    lights: [],
  };
  await setDoc(doc(db, PROFILES_COLLECTION, id), payload);
  return id;
}

// Update scalar profile settings only (field-level merge; arrays are never touched here).
export async function updateProfile(profileId, updates) {
  await updateDoc(doc(db, PROFILES_COLLECTION, profileId), {
    ...pickProfileFields(updates),
    updatedAt: new Date().toISOString(),
  });
}

// Safely modify one history array (e.g. 'waterTests') inside a transaction: the mutator receives the
// array as it is currently stored on the server, so edits from another device are never lost.
export async function mutateProfileList(profileId, field, mutator) {
  const ref = doc(db, PROFILES_COLLECTION, profileId);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) throw new Error(`Profile ${profileId} not found`);
    const current = snap.data()[field];
    const next = mutator(Array.isArray(current) ? current : []);
    tx.update(ref, { [field]: next, updatedAt: new Date().toISOString() });
  });
}

export async function deleteProfile(profileId) {
  await deleteDoc(doc(db, PROFILES_COLLECTION, profileId));
}
