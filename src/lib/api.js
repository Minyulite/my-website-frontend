const base = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
export async function api(path, { token, body } = {}) {
  if (!base) throw new Error('The portfolio API is not configured yet.');
  const response = await fetch(`${base}${path}`, {
    method: body ? 'PUT' : 'GET',
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    const details = result.issues?.map(issue => `${issue.path.join('.')}: ${issue.message}`).join('; ');
    const error = new Error(details || result.error || 'Unable to reach the portfolio API.');
    error.status = response.status;
    throw error;
  }
  return result;
}
