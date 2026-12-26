import { useEffect, useRef, useState } from 'react';
import { uploadImage } from '../lib/api';
import { IMAGE_TYPES, MAX_IMAGE_BYTES, managedImagePath } from '../../shared/uploads';

export default function ImageField({ label, value, onChange, token, onBusyChange, onDeleteImage }) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const controller = useRef(null);
  useEffect(() => () => controller.current?.abort(), []);

  async function chooseImage(event) {
    const file = event.target.files?.[0];
    event.target.value = ''; // Allow retrying the same file after an error.
    if (!file) return;
    setError(''); setNotice('');
    if (!IMAGE_TYPES.includes(file.type)) { setError('Choose a JPEG, PNG or WebP image.'); return; }
    if (file.size > MAX_IMAGE_BYTES) { setError('Image must be 5 MiB or smaller.'); return; }
    const request = new AbortController();
    controller.current = request;
    setUploading(true); onBusyChange(true);
    try {
      const result = await uploadImage(file, token, request.signal);
      if (request.signal.aborted) return;
      onChange(result.url);
      setNotice('Image uploaded. Save portfolio to publish this change.');
    } catch (err) {
      if (!request.signal.aborted) setError(err.message);
    } finally {
      if (!request.signal.aborted) { setUploading(false); onBusyChange(false); }
    }
  }
  return <div className="image-field">
    <label>{label}<input type="file" accept={IMAGE_TYPES.join(',')} aria-label={`Upload ${label.toLowerCase()}`} onChange={chooseImage} disabled={uploading} /></label>
    <p className="muted">JPEG, PNG or WebP · Up to 5 MiB and 20 megapixels. Uploaded images are public.</p>
    {uploading && <p role="status">Uploading image…</p>}
    {error && <p className="notice error" role="alert">{error}</p>}
    {notice && <p role="status" className="muted">{notice}</p>}
    {value && <div className="image-preview"><img src={value} alt={`${label} preview`} /><button type="button" className="secondary" onClick={() => { onChange(''); setNotice('Image removed from this draft. Save portfolio to publish this change.'); }}>Clear image</button>
      {managedImagePath(value, import.meta.env.VITE_SUPABASE_URL) && <button type="button" className="danger" onClick={() => {
        if (!window.confirm('Delete this image from Supabase when you save? This removes the stored file for everyone.')) return;
        onDeleteImage(value); onChange(''); setNotice('Image scheduled for deletion. Save portfolio to delete the stored file.');
      }}>Delete image</button>}
    </div>}
    <details><summary>Use an existing image URL instead</summary><label>Image URL<input type="text" value={value} onChange={event => { onChange(event.target.value); setNotice(''); }} maxLength={2000} /></label></details>
  </div>;
}
