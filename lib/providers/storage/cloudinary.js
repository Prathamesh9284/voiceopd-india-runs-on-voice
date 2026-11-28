import { getConfig } from '@/lib/config/app.config';
import { getEnv } from '@/lib/config/env';

const PREFIX = 'cloudinary:';

// Loaded lazily so keyless runs never import or configure the SDK.
async function sdk() {
  const { v2 } = await import('cloudinary');
  const url = new URL(getEnv().cloudinaryUrl);
  v2.config({ cloud_name: url.hostname, api_key: url.username, api_secret: decodeURIComponent(url.password), secure: true });
  return v2;
}

// Refs look like cloudinary:<public_id>:<format>; public ids never contain ':'.
function parse(ref) {
  const [, publicId, format] = ref.split(':');
  return { publicId, format };
}

export const id = 'cloudinary';
export const isConfigured = () => Boolean(getEnv().cloudinaryUrl);

export async function put({ buffer, folder }) {
  const cloudinary = await sdk();
  const options = { resource_type: 'video', type: 'authenticated', folder: `${getConfig().storage.folder}/${folder}` };
  const uploaded = await new Promise((resolve, reject) => {
    cloudinary.uploader.upload_stream(options, (err, res) => (err ? reject(err) : resolve(res))).end(buffer);
  });
  return `${PREFIX}${uploaded.public_id}:${uploaded.format}`;
}

// Audio is uploaded with authenticated delivery, so only these time-limited links can open it.
export async function signedUrl(ref) {
  const cloudinary = await sdk();
  const { publicId, format } = parse(ref);
  const expiresAt = Math.floor(Date.now() / 1000) + getConfig().storage.signedUrlTtlSeconds;
  return cloudinary.utils.private_download_url(publicId, format, {
    resource_type: 'video',
    type: 'authenticated',
    expires_at: expiresAt,
  });
}

export async function read(ref) {
  const res = await fetch(await signedUrl(ref));
  if (!res.ok) throw new Error(`Cloudinary download failed (${res.status})`);
  return Buffer.from(await res.arrayBuffer());
}
