
import { useCallback, useEffect, useState } from 'react';
import {
  Plus, RefreshCw, Search, Pencil, Trash2, X,
  Save, Globe, Eye, EyeOff, Handshake, Loader2,
} from 'lucide-react';
import './PartnerManagement.css';

const EMPTY_FORM = {
  name: '',
  partner_type: 'Strategic Partner',
  location: '',
  description: '',
  logo_url: '',
  website_url: '',
  domain: '',
  focus_areas: '',
  profile_areas: '[]',
  alliance: '',
  leadership: '',
  logo_width: 600,
  logo_height: 400,
  logo_fill: false,
  display_on_partners_page: true,
  display_on_responsibility_page: true,
  is_featured: false,
  is_published: false,
  sort_order: 0,
};

const toForm = (partner) => ({
  ...EMPTY_FORM,
  ...partner,
  focus_areas: (partner.focus_areas || []).join(', '),
  profile_areas: JSON.stringify(partner.profile_areas || [], null, 2),
  alliance: Array.isArray(partner.alliance)
    ? partner.alliance.join('\n\n')
    : partner.alliance || '',
});

export default function PartnerManagement({
  accessToken,
  apiUrl = '',
  canManage = false,
}) {
  const [partners, setPartners] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const endpoint = `${apiUrl.replace(/\/+$/, '')}/api/admin/partners`;

  const request = useCallback(async (path = '', options = {}) => {
    if (!accessToken) throw new Error('Your administrator session is unavailable.');

    const response = await fetch(`${endpoint}${path}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${accessToken}`,
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers,
      },
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok || result.success === false) {
      throw new Error(result.message || `Request failed (${response.status}).`);
    }

    return result;
  }, [accessToken, endpoint]);

  const loadPartners = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const result = await request();
      setPartners(result.partners || []);
    } catch (err) {
      setError(err.message || 'Unable to load partner records.');
    } finally {
      setLoading(false);
    }
  }, [request]);

  useEffect(() => {
    loadPartners();
  }, [loadPartners]);

  const updateField = (event) => {
    const { name, value, type, checked } = event.target;
    setForm(current => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const startNew = () => {
    setEditingId('');
    setForm(EMPTY_FORM);
    setShowForm(true);
    setError('');
    setNotice('');
  };

  const startEdit = (partner) => {
    setEditingId(partner.id);
    setForm(toForm(partner));
    setShowForm(true);
    setError('');
    setNotice('');
  };

  const savePartner = async (event) => {
    event.preventDefault();
    if (!canManage || saving) return;

    setSaving(true);
    setError('');
    setNotice('');

    try {
      let profileAreas;

      try {
        profileAreas = JSON.parse(form.profile_areas || '[]');
      } catch {
        throw new Error('Profile areas must be valid JSON.');
      }

      if (!Array.isArray(profileAreas)) {
        throw new Error('Profile areas must be a JSON array.');
      }

      const paragraphs = form.alliance
        .split(/\n\s*\n/)
        .map(item => item.trim())
        .filter(Boolean);

      const payload = {
        ...form,
        focus_areas: form.focus_areas
          .split(',')
          .map(item => item.trim())
          .filter(Boolean),
        profile_areas: profileAreas,
        alliance: paragraphs.length > 1
          ? paragraphs
          : paragraphs[0] || null,
        logo_width: Number(form.logo_width) || null,
        logo_height: Number(form.logo_height) || null,
        sort_order: Number(form.sort_order) || 0,
      };

      const result = await request(
        editingId ? `/${editingId}` : '',
        {
          method: editingId ? 'PUT' : 'POST',
          body: JSON.stringify(payload),
        }
      );

      setNotice(result.message || 'Partner saved successfully.');
      setShowForm(false);
      setEditingId('');
      await loadPartners();
    } catch (err) {
      setError(err.message || 'Unable to save partner.');
    } finally {
      setSaving(false);
    }
  };

  const togglePublished = async (partner) => {
    if (!canManage) return;

    try {
      await request(`/${partner.id}`, {
        method: 'PUT',
        body: JSON.stringify({ is_published: !partner.is_published }),
      });
      setNotice(`${partner.name} ${partner.is_published ? 'unpublished' : 'published'}.`);
      await loadPartners();
    } catch (err) {
      setError(err.message);
    }
  };

  const removePartner = async (partner) => {
    if (!canManage) return;
    if (!window.confirm(`Permanently delete ${partner.name}?`)) return;

    try {
      await request(`/${partner.id}`, { method: 'DELETE' });
      setNotice(`${partner.name} deleted.`);
      await loadPartners();
    } catch (err) {
      setError(err.message);
    }
  };

  const filteredPartners = partners.filter(partner =>
    `${partner.name} ${partner.partner_type || ''} ${partner.location || ''}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <section className="pm-wrap">
      <header className="pm-heading">
        <div>
          <span className="pm-eyebrow">WEBSITE MANAGEMENT</span>
          <h2>Strategic Partners</h2>
          <p>Manage partner profiles, visibility and publication across the website.</p>
        </div>

        <div className="pm-heading-actions">
          <button type="button" className="pm-secondary" onClick={loadPartners} disabled={loading}>
            <RefreshCw size={16} /> Refresh
          </button>
          {canManage && (
            <button type="button" className="pm-primary" onClick={startNew}>
              <Plus size={17} /> Add partner
            </button>
          )}
        </div>
      </header>

      {error && <div className="pm-alert pm-error">{error}</div>}
      {notice && <div className="pm-alert pm-success">{notice}</div>}

      <div className="pm-toolbar">
        <label className="pm-search">
          <Search size={17} />
          <input
            value={search}
            onChange={event => setSearch(event.target.value)}
            placeholder="Search partners..."
          />
        </label>
        <span>{partners.length} partner records</span>
      </div>

      {showForm && (
        <form className="pm-form" onSubmit={savePartner}>
          <div className="pm-form-heading">
            <div>
              <h3>{editingId ? 'Edit partner' : 'Add a partner'}</h3>
              <p>Complete the organization details and public profile.</p>
            </div>
            <button type="button" className="pm-icon-button" onClick={() => setShowForm(false)}>
              <X size={19} />
            </button>
          </div>

          <div className="pm-fields">
            <Field label="Organization name">
              <input name="name" value={form.name} onChange={updateField} required />
            </Field>
            <Field label="Partner type">
              <select name="partner_type" value={form.partner_type} onChange={updateField}>
                <option>Strategic Partner</option>
                <option>Nonprofit Partner</option>
                <option>Technology Partner</option>
                <option>Investment Partner</option>
                <option>Institutional Partner</option>
                <option>Other</option>
              </select>
            </Field>
            <Field label="Location">
              <input name="location" value={form.location || ''} onChange={updateField} placeholder="e.g. Houston, Texas" />
            </Field>
            <Field label="Website URL">
              <input name="website_url" type="url" value={form.website_url || ''} onChange={updateField} placeholder="https://" />
            </Field>
            <Field label="Website display domain">
              <input name="domain" value={form.domain || ''} onChange={updateField} placeholder="example.com" />
            </Field>
            <Field label="Logo image path or URL">
              <input name="logo_url" value={form.logo_url || ''} onChange={updateField} placeholder="/images/partners/logo.jpg" />
            </Field>
            <Field label="Logo width">
              <input name="logo_width" type="number" min="1" value={form.logo_width} onChange={updateField} />
            </Field>
            <Field label="Logo height">
              <input name="logo_height" type="number" min="1" value={form.logo_height} onChange={updateField} />
            </Field>
            <Field label="Display order">
              <input name="sort_order" type="number" value={form.sort_order} onChange={updateField} />
            </Field>
            <Field label="Focus areas (comma separated)" wide>
              <input name="focus_areas" value={form.focus_areas} onChange={updateField} placeholder="Construction, Investment, Energy" />
            </Field>
            <Field label="Description" wide>
              <textarea name="description" rows="4" value={form.description || ''} onChange={updateField} />
            </Field>
            <Field label="Detailed profile areas (JSON)" wide>
              <textarea name="profile_areas" rows="8" value={form.profile_areas} onChange={updateField} spellCheck="false" />
            </Field>
            <Field label="Strategic alliance paragraphs (separate paragraphs with a blank line)" wide>
              <textarea name="alliance" rows="5" value={form.alliance} onChange={updateField} />
            </Field>
            <Field label="Leadership" wide>
              <textarea name="leadership" rows="2" value={form.leadership || ''} onChange={updateField} />
            </Field>
          </div>

          <div className="pm-toggles">
            <Toggle name="logo_fill" checked={form.logo_fill} onChange={updateField} label="Fill logo tile" />
            <Toggle name="display_on_partners_page" checked={form.display_on_partners_page} onChange={updateField} label="Show on Strategic Partners page" />
            <Toggle name="display_on_responsibility_page" checked={form.display_on_responsibility_page} onChange={updateField} label="Show on Responsibility page" />
            <Toggle name="is_featured" checked={form.is_featured} onChange={updateField} label="Featured partner" />
            <Toggle name="is_published" checked={form.is_published} onChange={updateField} label="Published on website" />
          </div>

          <div className="pm-form-actions">
            <button type="button" className="pm-secondary" onClick={() => setShowForm(false)}>Cancel</button>
            <button type="submit" className="pm-primary" disabled={saving}>
              {saving ? <Loader2 className="pm-spin" size={16} /> : <Save size={16} />}
              {saving ? 'Saving...' : 'Save partner'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="pm-empty"><Loader2 className="pm-spin" /> Loading partner records...</div>
      ) : filteredPartners.length === 0 ? (
        <div className="pm-empty">
          <Handshake size={30} />
          <h3>No partner records found</h3>
          <p>Add your first partner or change your search.</p>
        </div>
      ) : (
        <div className="pm-list">
          {filteredPartners.map(partner => (
            <article className="pm-card" key={partner.id}>
              <div className="pm-logo">
                {partner.logo_url
                  ? <img src={partner.logo_url} alt={`${partner.name} logo`} />
                  : <Handshake size={26} />}
              </div>
              <div className="pm-info">
                <div className="pm-meta">
                  <span>{partner.partner_type || 'Partner'}</span>
                  {partner.location && <span>· {partner.location}</span>}
                </div>
                <h3>{partner.name}</h3>
                <p>{partner.description || 'No description added yet.'}</p>
                <div className="pm-statuses">
                  <span className={partner.is_published ? 'is-live' : 'is-draft'}>
                    {partner.is_published ? <Eye size={13} /> : <EyeOff size={13} />}
                    {partner.is_published ? 'Published' : 'Draft'}
                  </span>
                  <span>{partner.focus_areas?.length || 0} focus areas</span>
                  <span>Order: {partner.sort_order ?? 0}</span>
                </div>
              </div>
              {canManage && (
                <div className="pm-actions">
                  <button type="button" onClick={() => togglePublished(partner)} title={partner.is_published ? 'Unpublish' : 'Publish'}>
                    {partner.is_published ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                  <button type="button" onClick={() => startEdit(partner)} title="Edit partner">
                    <Pencil size={17} />
                  </button>
                  <button type="button" className="pm-delete" onClick={() => removePartner(partner)} title="Delete partner">
                    <Trash2 size={17} />
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

function Field({ label, wide, children }) {
  return (
    <label className={`pm-field${wide ? ' pm-field-wide' : ''}`}>
      <span>{label}</span>
      {children}
    </label>
  );
}

function Toggle({ name, checked, onChange, label }) {
  return (
    <label className="pm-toggle">
      <input type="checkbox" name={name} checked={checked} onChange={onChange} />
      <span>{label}</span>
    </label>
  );
}
