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
  getDoc,
  getDocs,
  query,
  where,
  writeBatch,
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

// Short-lived Firebase ID token of the signed-in user, sent to the AI Worker so it can verify the caller.
export async function getIdToken() {
  if (!auth.currentUser) throw new Error('not_signed_in');
  return auth.currentUser.getIdToken();
}
const PROFILES_COLLECTION = 'profiles';
const PHOTOS_COLLECTION = 'photos';
const USER_SETTINGS_COLLECTION = 'userSettings';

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
    maintenanceTasks: [],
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
  await mutateProfileLists(profileId, { [field]: mutator });
}

// Same as mutateProfileList, but changes several arrays atomically in one transaction
// (e.g. completing a task updates `maintenanceTasks` and appends to `maintenanceLogs`).
export async function mutateProfileLists(profileId, mutators) {
  const ref = doc(db, PROFILES_COLLECTION, profileId);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) throw new Error(`Profile ${profileId} not found`);
    const data = snap.data();
    const updates = { updatedAt: new Date().toISOString() };
    for (const [field, mutator] of Object.entries(mutators)) {
      updates[field] = mutator(Array.isArray(data[field]) ? data[field] : []);
    }
    tx.update(ref, updates);
  });
}

export async function deleteProfile(profileId) {
  await deleteDoc(doc(db, PROFILES_COLLECTION, profileId));
  // Best-effort cleanup of the profile's photos; a failure here must not block profile deletion.
  try {
    await deletePhotosForProfile(profileId);
  } catch (err) {
    console.warn('Photo cleanup failed (orphaned photos may remain):', err);
  }
}

// --- Photos -------------------------------------------------------------------------------------
// Cloud Storage requires the paid Blaze plan, so photos are stored as compressed JPEG data URLs in
// their own Firestore documents (one photo per doc, well under the 1 MiB document limit).
// Profile entries reference them by `photoId`, which keeps the profile document small.
// Schema: photos/{photoId} = { profileId, dataUrl, width, height, createdAt }

const photoCache = new Map(); // photoId -> Promise<photo | null>

export async function savePhoto(profileId, image) {
  const id = `ph_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const data = { profileId, ...image, createdAt: new Date().toISOString() };
  await setDoc(doc(db, PHOTOS_COLLECTION, id), data);
  photoCache.set(id, Promise.resolve({ id, ...data }));
  return id;
}

export function getPhoto(photoId) {
  if (!photoCache.has(photoId)) {
    const promise = getDoc(doc(db, PHOTOS_COLLECTION, photoId))
      .then((snap) => (snap.exists() ? { id: snap.id, ...snap.data() } : null))
      .catch((err) => {
        photoCache.delete(photoId); // allow a retry later
        throw err;
      });
    photoCache.set(photoId, promise);
  }
  return photoCache.get(photoId);
}

export async function deletePhoto(photoId) {
  if (!photoId) return;
  photoCache.delete(photoId);
  await deleteDoc(doc(db, PHOTOS_COLLECTION, photoId));
}

export async function deletePhotosForProfile(profileId) {
  const snap = await getDocs(query(collection(db, PHOTOS_COLLECTION), where('profileId', '==', profileId)));
  // Firestore batches are limited to 500 operations.
  for (let i = 0; i < snap.docs.length; i += 450) {
    const batch = writeBatch(db);
    snap.docs.slice(i, i + 450).forEach((d) => {
      photoCache.delete(d.id);
      batch.delete(d.ref);
    });
    await batch.commit();
  }
}

// --- Per-user settings (synced across devices, kept out of profile documents) --------------------
// Schema: userSettings/{uid} = { dashboard: [widgetId, ...], tutorialCompletedAt?: ISO string, updatedAt }

export function subscribeToUserSettings(uid, callback, onError) {
  return onSnapshot(
    doc(db, USER_SETTINGS_COLLECTION, uid),
    (snap) => callback(snap.exists() ? snap.data() : {}),
    (error) => {
      console.error('User settings subscription error:', error);
      if (onError) onError(error);
    }
  );
}

export async function saveUserSettings(uid, updates) {
  await setDoc(doc(db, USER_SETTINGS_COLLECTION, uid), { ...updates, updatedAt: new Date().toISOString() }, { merge: true });
}
