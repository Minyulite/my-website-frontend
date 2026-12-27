import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { portfolioSchema } from '../../shared/portfolio';
import { api } from '../lib/api';
import ImageField from '../components/ImageField';

const sections = ['profile', 'projects', 'experience', 'achievements', 'hobbies'];
const profileFields = {
  name: 'Full name', headline: 'Headline', description: 'Introduction', location: 'Location',
  birthDate: 'Birth date (optional, public)', email: 'Contact email', imageUrl: 'Portrait image',
  resumeUrl: 'Résumé URL', githubUrl: 'GitHub URL', linkedinUrl: 'LinkedIn URL', education: 'Education',
};
const entryFields = { title: 'Title', subtitle: 'Role / organization / subtitle', description: 'Description', startDate: 'Start date', endDate: 'End date', imageUrl: 'Entry image', link: 'External link' };
function Field({ name, label, value, onChange, token, onBusyChange, onDeleteImage }) {
  if (name === 'imageUrl') return <ImageField label={label} value={value} onChange={onChange} token={token} onBusyChange={onBusyChange} onDeleteImage={onDeleteImage} />;
  const multiline = ['description', 'education'].includes(name);
  const type = /Date$/.test(name) ? 'date' : name === 'email' ? 'email' : 'text';
  return <label>{label}{multiline ? <textarea rows={5} value={value} onChange={e => onChange(e.target.value)} maxLength={name === 'education' ? 2000 : 5000} /> :
    <input type={type} value={value} onChange={e => onChange(e.target.value)} required={['name', 'title'].includes(name)} maxLength={name.includes('Url') || name === 'link' ? 2000 : 200} />}</label>;
}
export default function Admin({ session, identity, snapshot, onSaved, onReload }) {
  const [saved, setSaved] = useState(false);
  if (!session) return <section className="page-status"><h1>Owner workspace</h1><p>Sign in with your admin account to edit the portfolio.</p><Link className="button" to="/login">Sign in</Link></section>;
  if (identity.status === 'loading') return <p className="page-status" role="status">Checking permissions…</p>;
  if (identity.status === 'error') return <p className="page-status" role="alert">{identity.error} Reload the page to retry.</p>;
  if (identity.role !== 'admin') return <section className="page-status"><h1>Viewer access</h1><p>Your account can view the portfolio. Editing is reserved for admins.</p><Link to="/">Return to portfolio</Link></section>;
  if (!snapshot) return <section className="page-status"><p>The portfolio could not be loaded.</p><button onClick={onReload}>Load portfolio</button></section>;
  return <section className="page editor-page"><p className="eyebrow">Owner workspace</p><h1>Make it yours.</h1><p>Changes become public when you save. Only add information you want to share.</p>
    {saved && <p className="notice" role="status">Portfolio saved successfully.</p>}
    <Editor key={snapshot.version} snapshot={snapshot} session={session} onReload={onReload} onSaved={next => { setSaved(true); onSaved(next); }} />
  </section>;
}
function Editor({ snapshot, session, onSaved, onReload }) {
  const [draft, setDraft] = useState(() => structuredClone(snapshot.content));
  const [deleteImageUrls, setDeleteImageUrls] = useState(() => snapshot.imageDeletion?.failedUrls || []);
  const [section, setSection] = useState('profile');
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [conflict, setConflict] = useState(false);
  const dirty = deleteImageUrls.length > 0 || JSON.stringify(draft) !== JSON.stringify(snapshot.content);
  const working = busy || uploading;
  useEffect(() => {
    if (!dirty && !uploading) return;
    const unload = event => { event.preventDefault(); event.returnValue = ''; };
    const navigate = event => {
      if (event.target.closest('a[href]') && !window.confirm('Discard your unsaved changes or leave the current upload?')) {
        event.preventDefault(); event.stopPropagation();
      }
    };
    window.addEventListener('beforeunload', unload);
    document.addEventListener('click', navigate, true);
    return () => { window.removeEventListener('beforeunload', unload); document.removeEventListener('click', navigate, true); };
  }, [dirty, uploading]);
  function profileChange(key, value) { setDraft(old => ({ ...old, profile: { ...old.profile, [key]: value } })); }
  function deleteImage(url) { setDeleteImageUrls(old => [...new Set([...old, url])]); }
  function entryChange(id, key, value) {
    setDraft(old => ({ ...old, [section]: old[section].map(item => item.id === id ? { ...item, [key]: value } : item) }));
  }
  function addEntry() {
    setDraft(old => ({ ...old, [section]: [...old[section], { id: crypto.randomUUID(), title: 'New entry', subtitle: '', description: '', startDate: '', endDate: '', imageUrl: '', link: '' }] }));
  }
  function removeEntry(id) {
    if (window.confirm('Remove this entry? Save to publish the removal.')) setDraft(old => ({ ...old, [section]: old[section].filter(item => item.id !== id) }));
  }
  function moveEntry(index, offset) {
    setDraft(old => {
      const items = [...old[section]];
      [items[index], items[index + offset]] = [items[index + offset], items[index]];
      return { ...old, [section]: items };
    });
  }
  async function save(event) {
    event.preventDefault(); setError('');
    if (working) return;
    const result = portfolioSchema.safeParse({ ...draft, profile: { ...draft.profile, skills: draft.profile.skills.map(value => value.trim()).filter(Boolean) } });
    if (!result.success) { setError(result.error.issues.map(issue => `${issue.path.join('.')}: ${issue.message}`).join('; ')); return; }
    setBusy(true);
    try { onSaved(await api('/api/portfolio', { token: session.access_token, body: { version: snapshot.version, content: result.data, deleteImageUrls } })); }
    catch (err) { setError(err.message); if (err.status === 409) setConflict(true); }
    finally { setBusy(false); }
  }
  return <div className="editor"><nav className="editor-nav" aria-label="Editor sections">{sections.map(key => <button key={key} disabled={working} className={section === key ? 'selected' : 'secondary'} onClick={() => setSection(key)}>{key}</button>)}</nav>
    <form onSubmit={save}>
      <fieldset disabled={working}><legend className="sr-only">Edit {section}</legend>
      {section === 'profile' ? <div className="form-grid">{Object.entries(profileFields).map(([key, label]) => <Field key={key} name={key} label={label} value={draft.profile[key]} onChange={value => profileChange(key, value)} token={session.access_token} onBusyChange={setUploading} onDeleteImage={deleteImage} />)}
        <label>Skills (one per line)<textarea rows={5} value={draft.profile.skills.join('\n')} onChange={event => profileChange('skills', event.target.value.split('\n'))} /></label>
      </div> : <>
        {draft[section].map((item, index) => <article className="entry-editor" key={item.id}><div className="section-heading"><h2>{index + 1}. {item.title}</h2><div className="actions">
          <button type="button" className="secondary" disabled={index === 0} onClick={() => moveEntry(index, -1)} aria-label={`Move ${item.title} up`}>↑</button>
          <button type="button" className="secondary" disabled={index === draft[section].length - 1} onClick={() => moveEntry(index, 1)} aria-label={`Move ${item.title} down`}>↓</button>
          <button type="button" className="danger" onClick={() => removeEntry(item.id)}>Remove</button></div></div>
          <div className="form-grid">{Object.entries(entryFields).map(([key, label]) => <Field key={key} name={key} label={label} value={item[key]} onChange={value => entryChange(item.id, key, value)} token={session.access_token} onBusyChange={setUploading} onDeleteImage={deleteImage} />)}</div></article>)}
        {!draft[section].length && <p className="empty-state">No entries yet. Add your first one below.</p>}
        <button type="button" className="secondary" onClick={addEntry} disabled={draft[section].length >= 100}>+ Add entry</button>
      </>}
      </fieldset>
      {deleteImageUrls.length > 0 && <div className="notice" role="status">
        {snapshot.imageDeletion?.failedUrls?.length > 0 ? 'The portfolio was saved, but some files could not be deleted. Run migration 003 if needed, then save again to retry.' : `${deleteImageUrls.length} stored image(s) will be deleted when you save.`}
        {' '}<button type="button" className="text-button" disabled={working} onClick={() => setDeleteImageUrls([])}>Keep stored files</button>
      </div>}
      {error && <p className="notice error" role="alert">{error}</p>}
      <div className="save-bar"><span>{dirty ? 'Unsaved changes' : 'All changes saved'} · Version {snapshot.version}</span><div className="actions">
        <button type="button" className="secondary" disabled={working} onClick={() => { if (!dirty || window.confirm('Discard your edits and load the latest version?')) { setDraft(structuredClone(snapshot.content)); setDeleteImageUrls([]); setConflict(false); setError(''); onReload(); } }}>Reload latest</button>
        <button disabled={working || !dirty || conflict}>{uploading ? 'Uploading image…' : busy ? 'Saving…' : 'Save portfolio'}</button></div></div>
    </form>
  </div>;
}
