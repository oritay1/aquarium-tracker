import { initializeApp } from 'firebase/app';
import {
  getFirestore,
  collection,
  doc,
  onSnapshot,
  setDoc,
  updateDoc,
  deleteDoc,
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
const PROFILES_COLLECTION = 'profiles';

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
    ...profileData,
    createdAt: new Date().toISOString(),
    waterTests: [],
    waterChanges: [],
    maintenanceLogs: [],
    plants: profileData.plants || [],
    livestock: profileData.livestock || [],
    lights: profileData.lights || [],
  };
  await setDoc(doc(db, PROFILES_COLLECTION, id), payload);
  return id;
}

export async function updateProfile(profileId, updates) {
  await updateDoc(doc(db, PROFILES_COLLECTION, profileId), {
    ...updates,
    updatedAt: new Date().toISOString(),
  });
}

export async function deleteProfile(profileId) {
  await deleteDoc(doc(db, PROFILES_COLLECTION, profileId));
}
