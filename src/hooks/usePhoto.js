import { useEffect, useState } from 'react';
import { getPhoto } from '../services/firebase';

// Load a stored photo by id (cached in services/firebase.js). Returns { photo, loading, error }.
export default function usePhoto(photoId) {
  const [state, setState] = useState({ id: null, photo: null, error: false });

  useEffect(() => {
    if (!photoId) return undefined;
    let alive = true;
    getPhoto(photoId)
      .then((photo) => alive && setState({ id: photoId, photo, error: false }))
      .catch(() => alive && setState({ id: photoId, photo: null, error: true }));
    return () => { alive = false; };
  }, [photoId]);

  if (!photoId) return { photo: null, loading: false, error: false };
  if (state.id !== photoId) return { photo: null, loading: true, error: false };
  return { photo: state.photo, loading: false, error: state.error };
}
