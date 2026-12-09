import { savePhoto, deletePhoto } from '../services/firebase';

// ---------------------------------------------------------------------------------------------
// Photo "draft" used by add/edit forms:
//   undefined -> unchanged (keep the entry's existing photoId, if any)
//   null      -> remove the existing photo
//   { dataUrl, width, height } -> a new compressed image waiting to be saved
// ---------------------------------------------------------------------------------------------

// Save the entry with its photo. `writeEntry(photoId)` must persist the entry and resolve to true/false.
// New photos are written first; on success the replaced photo is deleted, on failure the new one is.
export async function commitPhotoDraft({ profileId, previousPhotoId, draft, writeEntry }) {
  if (draft === undefined) return writeEntry(previousPhotoId);

  let newPhotoId;
  if (draft) {
    try {
      newPhotoId = await savePhoto(profileId, draft);
    } catch (err) {
      console.error('Photo upload failed:', err);
      return false;
    }
  }
  const ok = await writeEntry(newPhotoId);
  if (ok && previousPhotoId) deletePhoto(previousPhotoId).catch((err) => console.warn('Old photo cleanup failed:', err));
  if (!ok && newPhotoId) deletePhoto(newPhotoId).catch(() => {});
  return ok;
}

// Set or remove `photoId` on an entry object (never stores `undefined`, which Firestore rejects).
export function withPhotoId(entry, photoId) {
  const next = { ...entry };
  if (photoId) next.photoId = photoId;
  else delete next.photoId;
  return next;
}
