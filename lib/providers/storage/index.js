import { chainFor } from '@/lib/providers/registry';
import * as cloudinary from './cloudinary';
import * as local from './local';

// New files go through the configured chain; existing files are served by
// whichever store wrote them (the ref prefix says which).
const BY_PREFIX = { cloudinary, local };

function storeFor(ref) {
  const store = BY_PREFIX[ref.split(':')[0]];
  if (!store) throw new Error(`Unknown file reference "${ref}"`);
  return store;
}

export async function putFile({ buffer, mime, folder }) {
  const { result } = await chainFor('storage').run((store) => store.put({ buffer, mime, folder }));
  return result;
}

export const readFile = (ref) => storeFor(ref).read(ref);

export const fileUrl = async (ref) => (ref ? storeFor(ref).signedUrl(ref) : null);
