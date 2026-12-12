import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { auth, storage } from '../firebase';
import { resizeImage } from './files';

/** Upload a student's profile photo to Firebase Storage and return its durable Storage path and URL. */
export async function uploadStudentPhoto(file: File): Promise<{ path: string; url: string }> {
  const user = auth?.currentUser;
  if (!user || !storage) throw new Error('Sign in is required before uploading a photo.');
  if (!file.type.startsWith('image/')) throw new Error('Only image files are allowed for profile photos.');
  const blob = await resizeImage(file, 1200);
  if (blob.size >= 5 * 1024 * 1024) throw new Error('Compressed photo must be smaller than 5 MB.');
  const path = `student-photos/${user.uid}/${crypto.randomUUID()}.jpg`;
  const fileRef = ref(storage, path);
  await uploadBytes(fileRef, blob, { contentType: 'image/jpeg', customMetadata: { ownerUid: user.uid } });
  return { path, url: await getDownloadURL(fileRef) };
}

/** Upload a student's private supporting document to Firebase Storage. */
export async function uploadStudentDocument(file: File): Promise<{ path: string; url: string }> {
  const user = auth?.currentUser;
  if (!user || !storage) throw new Error('Sign in is required before uploading a document.');
  const allowed = new Set(['application/pdf', 'image/jpeg', 'image/png', 'image/webp']);
  if (!allowed.has(file.type)) throw new Error('Only PDF, JPEG, PNG or WebP files are allowed.');
  if (file.size >= 20 * 1024 * 1024) throw new Error('Document must be smaller than 20 MB.');
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-100) || 'document';
  const path = `student-files/${user.uid}/${crypto.randomUUID()}-${safeName}`;
  const fileRef = ref(storage, path);
  await uploadBytes(fileRef, file, { contentType: file.type, customMetadata: { ownerUid: user.uid } });
  return { path, url: await getDownloadURL(fileRef) };
}
