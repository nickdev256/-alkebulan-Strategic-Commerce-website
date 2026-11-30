
import { useCallback, useEffect, useState } from 'react';
import {
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Users,
  Upload,
  Image as ImageIcon,
  X,
  Save,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../context/AuthContext';
import './TeamManagement.css';

const API_URL = (
  import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:5000' : '')
).replace(/\/+$/, '');

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
];

const emptyTeamForm = {
  name: '',
  slug: '',
  role: '',
  organization_id: '',
  display_group: '',
  photo_url: '',
  email: '',
  bio: '',
  remit_title: '',
  responsibilities: '',
  social_links: '{}',
  is_ceo: false,
  is_published: false,
  sort_order: 0,
};

function TeamManagement({ accessToken }) {
  const { hasPermission, permissionsLoading } = useAuth();

  const canViewTeam = hasPermission('team.view');
  const canManageTeam = hasPermission('team.manage');
  const canDeleteTeam = hasPermission('team.delete');

  const [members, setMembers] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [organizationsLoading, setOrganizationsLoading] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(emptyTeamForm);
  const [search, setSearch] = useState('');
  const [deleteConfirmation, setDeleteConfirmation] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const requestHeaders = {
    Authorization: `Bearer ${accessToken}`,
    'Content-Type': 'application/json',
  };

  // ==========================================
  // LOAD ORGANIZATIONS
  // ==========================================

  const loadOrganizations = useCallback(async () => {
    setOrganizationsLoading(true);

    try {
      const { data, error: organizationLoadError } = await supabase
        .from('partner_organizations')
        .select('id, name, logo_url')
        .eq('is_published', true)
        .order('name', { ascending: true });

      if (organizationLoadError) throw organizationLoadError;

      setOrganizations(Array.isArray(data) ? data : []);
    } catch (organizationLoadError) {
      console.error(
        'Partner organizations could not be loaded:',
        organizationLoadError
      );

      setError(
        (current) =>
          current ||
          'Organization list could not be loaded. You can still save a profile without linking an organization.'
      );

      setOrganizations([]);
    } finally {
      setOrganizationsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (permissionsLoading) return;

    if (!canManageTeam) {
      setOrganizations([]);
      setOrganizationsLoading(false);
      return;
    }

    loadOrganizations();
  }, [loadOrganizations, canManageTeam, permissionsLoading]);

  // ==========================================
  // LOAD TEAM MEMBERS
  // ==========================================

  const loadMembers = useCallback(async () => {
    if (permissionsLoading) return;

    if (!canViewTeam) {
      setMembers([]);
      setLoading(false);
      setError('You do not have permission to view team members.');
      return;
    }

    if (!accessToken) {
      setError(
        'Your administrator session is unavailable. Please sign in again.'
      );
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch(`${API_URL}/api/team`, {
        method: 'GET',
        headers: requestHeaders,
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message ||
          result.error ||
          result.details ||
          'Unable to load team members.'
        );
      }

      const rows =
        result.teamMembers ||
        result.members ||
        result.data ||
        [];

      setMembers(Array.isArray(rows) ? rows : []);
    } catch (loadError) {
      console.error('Team members could not be loaded:', loadError);
      setError(loadError.message || 'Unable to load team members.');
    } finally {
      setLoading(false);
    }
  }, [accessToken, permissionsLoading, canViewTeam]);

  useEffect(() => {
    loadMembers();
  }, [loadMembers]);

  // Close the create/edit modal with the Escape key.
  useEffect(() => {
    if (!formOpen) return undefined;
    const handleEscape = (event) => {
      if (event.key === 'Escape' && !saving && !uploadingPhoto && !uploadingLogo) setFormOpen(false);
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [formOpen, saving, uploadingPhoto, uploadingLogo]);

  // ==========================================
  // FORM FIELD HANDLING
  // ==========================================

  const updateField = (event) => {
    const { name, value, type, checked } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  // ==========================================
  // IMAGE VALIDATION
  // ==========================================

  const validateImage = (file) => {
    if (!file) {
      throw new Error('Please select an image.');
    }

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      throw new Error(
        'Only JPEG, PNG and WebP images are supported.'
      );
    }

    if (file.size > MAX_IMAGE_SIZE) {
      throw new Error('Image size must not exceed 5 MB.');
    }

    return true;
  };

  // ==========================================
  // UPLOAD IMAGE TO SUPABASE THROUGH BACKEND
  // ==========================================

  const uploadImage = async (file, type, organizationId = null) => {
    if (!canManageTeam) {
      throw new Error('You do not have permission to upload team images.');
    }

    if (!accessToken) {
      throw new Error(
        'Your administrator session has expired. Please sign in again.'
      );
    }

    validateImage(file);

    const formData = new FormData();

    formData.append('image', file);
    formData.append('type', type);

    if (organizationId) {
      formData.append('organization_id', organizationId);
    }

    const response = await fetch(`${API_URL}/api/team/upload`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      body: formData,
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(
        result.message ||
        result.error ||
        result.details ||
        'Image upload failed.'
      );
    }

    return result;
  };

  // ==========================================
  // UPLOAD PROFILE PHOTO
  // ==========================================

  const handlePhotoUpload = async (event) => {
    const file = event.target.files?.[0];

    // Allow selecting the same image again.
    event.target.value = '';

    if (!file) return;

    setUploadingPhoto(true);
    setError('');
    setNotice('');

    try {
      const result = await uploadImage(file, 'profile');

      setForm((previous) => ({
        ...previous,
        photo_url: result.photo_url || result.url,
      }));

      setNotice('Profile photograph uploaded. Save the profile to apply it.');
    } catch (uploadError) {
      console.error('Profile photo upload failed:', uploadError);
      setError(uploadError.message || 'Unable to upload profile photograph.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  // ==========================================
  // UPLOAD ORGANIZATION LOGO
  // ==========================================

  const handleLogoUpload = async (event) => {
    const file = event.target.files?.[0];

    event.target.value = '';

    if (!file) return;

    if (!form.organization_id) {
      setError('Please select an organization before uploading its logo.');
      return;
    }

    setUploadingLogo(true);
    setError('');
    setNotice('');

    try {
      const result = await uploadImage(
        file,
        'organization-logo',
        form.organization_id
      );

      const logoUrl = result.logo_url || result.url;

      setOrganizations((previous) =>
        previous.map((organization) =>
          organization.id === form.organization_id
            ? { ...organization, logo_url: logoUrl }
            : organization
        )
      );

      setNotice('Organization logo uploaded and saved successfully.');

      await loadOrganizations();
    } catch (uploadError) {
      console.error('Organization logo upload failed:', uploadError);

      setError(
        uploadError.message || 'Unable to upload organization logo.'
      );
    } finally {
      setUploadingLogo(false);
    }
  };

  // ==========================================
  // CREATE TEAM MEMBER
  // ==========================================

  const startCreate = () => {
    if (!canManageTeam) return;

    setEditingId(null);
    setForm({ ...emptyTeamForm });
    setNotice('');
    setError('');
    setFormOpen(true);
  };

  // ==========================================
  // EDIT TEAM MEMBER
  // ==========================================

  const startEdit = (member) => {
    if (!canManageTeam) return;

    setEditingId(member.id);

    setForm({
      name: member.name || '',
      slug: member.slug || '',
      role: member.role || '',
      organization_id: member.organization_id || '',
      display_group: member.display_group || '',
      photo_url: member.photo_url || '',
      email: member.email || '',
      bio: Array.isArray(member.bio)
        ? member.bio.join('\n')
        : member.bio || '',
      remit_title: member.remit_title || '',
      responsibilities: Array.isArray(member.responsibilities)
        ? member.responsibilities.join('\n')
        : '',
      social_links: JSON.stringify(
        member.social_links || {},
        null,
        2
      ),
      is_ceo: Boolean(member.is_ceo),
      is_published: Boolean(member.is_published),
      sort_order: member.sort_order ?? 0,
    });

    setNotice('');
    setError('');
    setFormOpen(true);
  };

  // ==========================================
  // SAVE TEAM MEMBER
  // ==========================================

  const saveMember = async (event) => {
    event.preventDefault();

    if (!canManageTeam) {
      setError('You do not have permission to add or edit team members.');
      return;
    }

    if (saving) return;

    setSaving(true);
    setError('');
    setNotice('');

    try {
      let socialLinks = {};

      try {
        socialLinks = form.social_links.trim()
          ? JSON.parse(form.social_links)
          : {};
      } catch {
        throw new Error('Social links must contain valid JSON.');
      }

      if (
        !socialLinks ||
        typeof socialLinks !== 'object' ||
        Array.isArray(socialLinks)
      ) {
        throw new Error('Social links must be a JSON object.');
      }

      const payload = {
        name: form.name.trim(),
        slug: form.slug.trim(),
        role: form.role.trim(),
        organization_id: form.organization_id.trim() || null,
        display_group: form.display_group.trim() || null,
        photo_url: form.photo_url.trim() || null,
        email: form.email.trim() || null,
        bio: form.bio.trim(),
        remit_title: form.remit_title.trim() || null,
        responsibilities: form.responsibilities
          .split('\n')
          .map((item) => item.trim())
          .filter(Boolean),
        social_links: socialLinks,
        is_ceo: Boolean(form.is_ceo),
        is_published: Boolean(form.is_published),
        sort_order: Number(form.sort_order) || 0,
      };

      const editing = Boolean(editingId);

      const response = await fetch(
        editing
          ? `${API_URL}/api/team/${editingId}`
          : `${API_URL}/api/team`,
        {
          method: editing ? 'PUT' : 'POST',
          headers: requestHeaders,
          body: JSON.stringify(payload),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message ||
          result.error ||
          result.details ||
          'Unable to save this team member.'
        );
      }

      setNotice(
        editing
          ? 'Team member updated successfully.'
          : 'Team member added successfully.'
      );

      setFormOpen(false);
      setEditingId(null);
      setForm({ ...emptyTeamForm });

      await loadMembers();
    } catch (saveError) {
      console.error('Team member save failed:', saveError);
      setError(saveError.message || 'Unable to save this team member.');
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // DELETE TEAM MEMBER
  // ==========================================

  // Open the custom confirmation modal instead of window.confirm().
  const deleteMember = (member) => {
    if (!canDeleteTeam) return;
    setDeleteConfirmation(member);
  };

  // Delete only after confirmation in the custom modal.
  const confirmDeleteMember = async () => {
    if (!canDeleteTeam) {
      setDeleteConfirmation(null);
      setError('You do not have permission to delete team members.');
      return;
    }

    if (!deleteConfirmation || deleting) return;

    const member = deleteConfirmation;
    setDeleting(true);
    setError('');
    setNotice('');

    try {
      const response = await fetch(`${API_URL}/api/team/${member.id}`, {
        method: 'DELETE',
        headers: requestHeaders,
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message ||
          result.error ||
          result.details ||
          'Unable to delete this team member.'
        );
      }

      setDeleteConfirmation(null);
      setNotice(`${member.name} was deleted.`);
      await loadMembers();
    } catch (deleteError) {
      console.error('Team member deletion failed:', deleteError);
      setError(deleteError.message || 'Unable to delete this team member.');
    } finally {
      setDeleting(false);
    }
  };

  // ==========================================
  // FILTER TEAM MEMBERS
  // ==========================================

  const filteredMembers = members.filter((member) => {
    const query = search.trim().toLowerCase();

    if (!query) return true;

    return [
      member.name,
      member.role,
      member.email,
      member.display_group,
    ].some((value) =>
      String(value || '').toLowerCase().includes(query)
    );
  });

  // ==========================================
  // STYLES
  // ==========================================

  const fieldStyle = {
    width: '100%',
    padding: '11px 12px',
    border: '1px solid #d8dce3',
    borderRadius: '8px',
    background: '#fff',
    color: '#172033',
    font: 'inherit',
    boxSizing: 'border-box',
  };

  const labelStyle = {
    display: 'grid',
    gap: '7px',
    color: '#344054',
    fontSize: '13px',
    fontWeight: 600,
  };

  const actionStyle = {
    border: '1px solid #d8dce3',
    borderRadius: '7px',
    padding: '8px 12px',
    background: '#fff',
    color: '#243047',
    cursor: 'pointer',
    font: 'inherit',
    fontSize: '13px',
  };

  const selectedOrganization = organizations.find(
    (organization) => organization.id === form.organization_id
  );

  // Wait until the authenticated administrator's permissions are loaded.
  if (permissionsLoading) {
    return (
      <section className="ag-dashboard-section">
        <div className="ag-dashboard-panel ag-approval-state">
          <Loader2 size={25} className="ag-approval-spinning" />
          <p>Checking team management permissions...</p>
        </div>
      </section>
    );
  }

  if (!canViewTeam) {
    return (
      <section className="ag-dashboard-section">
        <div className="ag-dashboard-panel ag-approval-state" role="alert">
          <AlertCircle size={30} />
          <h3>Access restricted</h3>
          <p>You do not have permission to view the team directory. Contact the CMS owner if you need access.</p>
        </div>
      </section>
    );
  }

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <section className="ag-dashboard-section">

      {/* SECTION HEADER */}

      <div className="ag-dashboard-section-heading">
        <div>
          <span>WEBSITE MANAGEMENT</span>
          <h3>Team Members</h3>
          <p>
            Manage the profiles displayed across the Alkebulan Global website.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '9px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="ag-dashboard-icon-button"
            onClick={() => {
              loadMembers();
              if (canManageTeam) loadOrganizations();
            }}
            disabled={loading || organizationsLoading}
            title="Refresh team members"
            aria-label="Refresh team members"
          >
            <RefreshCw
              size={17}
              className={loading ? 'ag-approval-spinning' : ''}
            />
          </button>

          {canManageTeam && (
            <button
              type="button"
              className="ag-dashboard-welcome-primary"
              onClick={startCreate}
            >
              + Add Team Member
            </button>
          )}
        </div>
      </div>

      {/* ERROR MESSAGE */}

      {error && (
        <div
          className="ag-approval-alert ag-approval-alert-error"
          role="alert"
        >
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* SUCCESS MESSAGE */}

      {notice && (
        <div
          className="ag-approval-alert ag-approval-alert-success"
          role="status"
        >
          <CheckCircle2 size={18} />
          <span>{notice}</span>
        </div>
      )}

      {/* CREATE / EDIT FORM */}

      {formOpen && canManageTeam && (
        <div className="ag-team-modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget && !saving && !uploadingPhoto && !uploadingLogo) setFormOpen(false);
        }}>
        <form onSubmit={saveMember} className="ag-dashboard-panel ag-team-modal" role="dialog" aria-modal="true" aria-labelledby="ag-team-modal-title">

          <div className="ag-dashboard-panel-heading ag-team-modal-heading">
            <div>
              <span>{editingId ? 'EDIT PROFILE' : 'NEW PROFILE'}</span>
              <h3 id="ag-team-modal-title">
                {editingId ? 'Update Team Member' : 'Add Team Member'}
              </h3>
            </div>

            <button type="button" className="ag-team-modal-close" onClick={() => setFormOpen(false)} disabled={saving || uploadingPhoto || uploadingLogo} aria-label="Close team member form" title="Close">
              <X size={19} />
            </button>
          </div>

          {/* BASIC INFORMATION */}

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '14px',
            }}
          >
            <label style={labelStyle}>
              Full name *

              <input
                style={fieldStyle}
                name="name"
                value={form.name}
                onChange={updateField}
                required
              />
            </label>

            <label style={labelStyle}>
              Profile slug *

              <input
                style={fieldStyle}
                name="slug"
                value={form.slug}
                onChange={updateField}
                placeholder="ambassador-karen-booker"
                required
              />
            </label>

            <label style={labelStyle}>
              Position / role *

              <input
                style={fieldStyle}
                name="role"
                value={form.role}
                onChange={updateField}
                required
              />
            </label>

            <label style={labelStyle}>
              Organization

              <select
                style={fieldStyle}
                name="organization_id"
                value={form.organization_id}
                onChange={updateField}
                disabled={organizationsLoading}
              >
                <option value="">No organization linked</option>

                {form.organization_id &&
                  !organizations.some(
                    (organization) =>
                      organization.id === form.organization_id
                  ) && (
                    <option value={form.organization_id}>
                      Currently linked organization (not in published list)
                    </option>
                  )}

                {organizations.map((organization) => (
                  <option
                    key={organization.id}
                    value={organization.id}
                  >
                    {organization.name}
                  </option>
                ))}
              </select>

              <small style={{ color: '#667085', fontWeight: 400 }}>
                {organizationsLoading
                  ? 'Loading organizations...'
                  : 'Choose an organization. The database UUID is saved automatically.'}
              </small>
            </label>

            <label style={labelStyle}>
              Display group

              <input
                style={fieldStyle}
                name="display_group"
                value={form.display_group}
                onChange={updateField}
                placeholder="e.g. advisors, techLeads"
              />
            </label>

            <label style={labelStyle}>
              Email

              <input
                style={fieldStyle}
                type="email"
                name="email"
                value={form.email}
                onChange={updateField}
              />
            </label>

            <label style={labelStyle}>
              Remit title

              <input
                style={fieldStyle}
                name="remit_title"
                value={form.remit_title}
                onChange={updateField}
              />
            </label>

            <label style={labelStyle}>
              Display order

              <input
                style={fieldStyle}
                type="number"
                name="sort_order"
                value={form.sort_order}
                onChange={updateField}
              />
            </label>
          </div>

          {/* PROFILE PHOTO UPLOAD */}

          <div
            style={{
              border: '1px solid #e4e7ec',
              borderRadius: '10px',
              padding: '15px',
              display: 'grid',
              gap: '12px',
            }}
          >
            <div>
              <strong style={{ color: '#172033', fontSize: '14px' }}>
                Profile Photograph
              </strong>

              <p
                style={{
                  color: '#667085',
                  fontSize: '12px',
                  margin: '5px 0 0',
                }}
              >
                Upload a JPEG, PNG or WebP image. Maximum size: 5 MB.
              </p>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '15px',
                flexWrap: 'wrap',
              }}
            >
              {form.photo_url ? (
                <img
                  src={form.photo_url}
                  alt="Team member preview"
                  style={{
                    width: '100px',
                    height: '100px',
                    objectFit: 'cover',
                    borderRadius: '50%',
                    border: '2px solid #e4e7ec',
                  }}
                />
              ) : (
                <div
                  style={{
                    width: '100px',
                    height: '100px',
                    borderRadius: '50%',
                    display: 'grid',
                    placeItems: 'center',
                    background: '#edf1f6',
                    color: '#667085',
                  }}
                >
                  <ImageIcon size={30} />
                </div>
              )}

              <div style={{ display: 'grid', gap: '8px' }}>
                <label
                  style={{
                    ...actionStyle,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    width: 'fit-content',
                  }}
                >
                  {uploadingPhoto ? (
                    <Loader2 size={16} className="ag-approval-spinning" />
                  ) : (
                    <Upload size={16} />
                  )}

                  {uploadingPhoto ? 'Uploading...' : 'Choose Photograph'}

                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoUpload}
                    disabled={uploadingPhoto || saving}
                    style={{ display: 'none' }}
                  />
                </label>

                {form.photo_url && (
                  <button
                    type="button"
                    style={{
                      ...actionStyle,
                      width: 'fit-content',
                      color: '#b42318',
                    }}
                    onClick={() =>
                      setForm((previous) => ({
                        ...previous,
                        photo_url: '',
                      }))
                    }
                  >
                    Remove photograph
                  </button>
                )}
              </div>
            </div>

            <label style={labelStyle}>
              Or enter an existing Photo URL

              <input
                style={fieldStyle}
                name="photo_url"
                value={form.photo_url}
                onChange={updateField}
                placeholder="/images/team/profile.jpg or image URL"
              />
            </label>
          </div>

          {/* ORGANIZATION LOGO UPLOAD */}

          {form.organization_id && (
            <div
              style={{
                border: '1px solid #e4e7ec',
                borderRadius: '10px',
                padding: '15px',
                display: 'grid',
                gap: '12px',
              }}
            >
              <div>
                <strong style={{ color: '#172033', fontSize: '14px' }}>
                  Organization Logo
                </strong>

                <p
                  style={{
                    color: '#667085',
                    fontSize: '12px',
                    margin: '5px 0 0',
                  }}
                >
                  Upload or replace the logo for the selected organization.
                </p>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '15px',
                  flexWrap: 'wrap',
                }}
              >
                {selectedOrganization?.logo_url ? (
                  <img
                    src={selectedOrganization.logo_url}
                    alt={`${selectedOrganization.name} logo`}
                    style={{
                      width: '130px',
                      height: '85px',
                      objectFit: 'contain',
                      padding: '8px',
                      border: '1px solid #e4e7ec',
                      borderRadius: '8px',
                      background: '#fff',
                    }}
                  />
                ) : (
                  <div
                    style={{
                      width: '130px',
                      height: '85px',
                      display: 'grid',
                      placeItems: 'center',
                      background: '#f2f4f7',
                      borderRadius: '8px',
                      color: '#667085',
                    }}
                  >
                    <ImageIcon size={28} />
                  </div>
                )}

                <label
                  style={{
                    ...actionStyle,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    width: 'fit-content',
                  }}
                >
                  {uploadingLogo ? (
                    <Loader2 size={16} className="ag-approval-spinning" />
                  ) : (
                    <Upload size={16} />
                  )}

                  {uploadingLogo ? 'Uploading...' : 'Upload Organization Logo'}

                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleLogoUpload}
                    disabled={uploadingLogo || saving}
                    style={{ display: 'none' }}
                  />
                </label>
              </div>

              <small style={{ color: '#667085' }}>
                Selected organization: {selectedOrganization?.name || 'Currently linked organization'}
              </small>
            </div>
          )}

          {/* BIOGRAPHY */}

          <label style={labelStyle}>
            Biography

            <textarea
              style={{
                ...fieldStyle,
                minHeight: '110px',
                resize: 'vertical',
              }}
              name="bio"
              value={form.bio}
              onChange={updateField}
            />
          </label>

          {/* RESPONSIBILITIES */}

          <label style={labelStyle}>
            Responsibilities (one per line)

            <textarea
              style={{
                ...fieldStyle,
                minHeight: '100px',
                resize: 'vertical',
              }}
              name="responsibilities"
              value={form.responsibilities}
              onChange={updateField}
            />
          </label>

          {/* SOCIAL LINKS */}

          <label style={labelStyle}>
            Social links (JSON object)

            <textarea
              style={{
                ...fieldStyle,
                minHeight: '90px',
                resize: 'vertical',
                fontFamily: 'monospace',
              }}
              name="social_links"
              value={form.social_links}
              onChange={updateField}
            />
          </label>

          {/* PROFILE SETTINGS */}

          <div
            style={{
              display: 'flex',
              gap: '20px',
              flexWrap: 'wrap',
            }}
          >
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '13px',
              }}
            >
              <input
                type="checkbox"
                name="is_ceo"
                checked={form.is_ceo}
                onChange={updateField}
              />

              Chief Executive Officer
            </label>

            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '13px',
              }}
            >
              <input
                type="checkbox"
                name="is_published"
                checked={form.is_published}
                onChange={updateField}
              />

              Publish profile
            </label>
          </div>

          {/* FORM ACTIONS */}
          <div className="ag-team-modal-actions">
            <button type="button" className="ag-team-secondary-button" onClick={() => setFormOpen(false)} disabled={saving || uploadingPhoto || uploadingLogo}>Cancel</button>
            <button type="submit" className="ag-dashboard-welcome-primary ag-team-save-button" disabled={saving || uploadingPhoto || uploadingLogo}>
              {saving ? <><Loader2 size={16} className="ag-approval-spinning" /> Saving...</> : <><Save size={16} /> {editingId ? 'Save Changes' : 'Create Profile'}</>}
            </button>
          </div>
        </form>
        </div>
      )}

      {/* SEARCH */}

      <div
        className="ag-dashboard-panel"
        style={{ marginBottom: '16px' }}
      >
        <label
          style={{
            ...labelStyle,
            maxWidth: '420px',
          }}
        >
          Search team members

          <input
            style={fieldStyle}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name, position, email or group..."
          />
        </label>

        <p
          style={{
            margin: '12px 0 0',
            color: '#667085',
            fontSize: '13px',
          }}
        >
          {members.length} profile{members.length === 1 ? '' : 's'} in the team directory
        </p>
      </div>

      {/* LOADING STATE */}

      {loading ? (
        <div className="ag-dashboard-panel ag-approval-state">
          <Loader2
            size={25}
            className="ag-approval-spinning"
          />

          <p>Loading team members...</p>
        </div>
      ) : filteredMembers.length === 0 ? (
        <div className="ag-dashboard-panel ag-approval-state">
          <Users size={30} />

          <h3>
            {members.length
              ? 'No matching team members'
              : 'No team members found'}
          </h3>

          <p>
            Add a profile to begin managing your website team directory.
          </p>
        </div>
      ) : (

        /* TEAM MEMBER DIRECTORY */

        <div
          className="ag-dashboard-panel"
          style={{
            display: 'grid',
            gap: '0',
          }}
        >
          {filteredMembers.map((member) => (
            <article
              key={member.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '16px',
                flexWrap: 'wrap',
                padding: '16px 0',
                borderBottom: '1px solid #edf0f4',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '13px',
                  minWidth: 0,
                }}
              >
                {member.photo_url ? (
                  <img
                    src={member.photo_url}
                    alt={member.name}
                    loading="lazy"
                    style={{
                      width: '54px',
                      height: '54px',
                      objectFit: 'cover',
                      borderRadius: '50%',
                    }}
                  />
                ) : (
                  <div
                    style={{
                      width: '54px',
                      height: '54px',
                      borderRadius: '50%',
                      display: 'grid',
                      placeItems: 'center',
                      background: '#edf1f6',
                      color: '#344054',
                      fontWeight: 700,
                    }}
                  >
                    {(member.name || '?').charAt(0).toUpperCase()}
                  </div>
                )}

                <div style={{ minWidth: 0 }}>
                  <strong
                    style={{
                      display: 'block',
                      color: '#172033',
                    }}
                  >
                    {member.name}
                  </strong>

                  <span
                    style={{
                      display: 'block',
                      color: '#667085',
                      fontSize: '13px',
                    }}
                  >
                    {member.role}
                  </span>

                  <small style={{ color: '#667085' }}>
                    {member.email ||
                      member.display_group ||
                      'No additional details'}
                  </small>

                  <div
                    style={{
                      display: 'flex',
                      gap: '7px',
                      marginTop: '5px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '11px',
                        padding: '3px 7px',
                        borderRadius: '20px',
                        background: member.is_published
                          ? '#e8f7ee'
                          : '#fff3e8',
                        color: member.is_published
                          ? '#167344'
                          : '#9a4b0a',
                      }}
                    >
                      {member.is_published ? 'Published' : 'Draft'}
                    </span>

                    {member.is_ceo && (
                      <span
                        style={{
                          fontSize: '11px',
                          padding: '3px 7px',
                          borderRadius: '20px',
                          background: '#edf2ff',
                          color: '#344c9a',
                        }}
                      >
                        CEO
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* MEMBER ACTIONS */}

              {(canManageTeam || canDeleteTeam) && (
                <div
                  style={{
                    display: 'flex',
                    gap: '8px',
                    flexWrap: 'wrap',
                  }}
                >
                  {canManageTeam && (
                    <button
                      type="button"
                      style={actionStyle}
                      onClick={() => startEdit(member)}
                    >
                      Edit
                    </button>
                  )}

                  {canDeleteTeam && (
                    <button
                      type="button"
                      style={{
                        ...actionStyle,
                        color: '#b42318',
                        borderColor: '#f0c8c5',
                      }}
                      onClick={() => deleteMember(member)}
                    >
                      Delete
                    </button>
                  )}
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {/* CUSTOM DELETE CONFIRMATION MODAL */}
      {deleteConfirmation && canDeleteTeam && (
        <div
          className="ag-team-delete-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !deleting) {
              setDeleteConfirmation(null);
            }
          }}
        >
          <div
            className="ag-team-delete-modal"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="ag-team-delete-title"
            aria-describedby="ag-team-delete-description"
          >
            <div className="ag-team-delete-icon" aria-hidden="true">
              <AlertCircle size={25} />
            </div>

            <div className="ag-team-delete-content">
              <span className="ag-team-delete-eyebrow">CONFIRM DELETION</span>
              <h3 id="ag-team-delete-title">Delete team member?</h3>
              <p id="ag-team-delete-description">
                Are you sure you want to delete{' '}
                <strong>{deleteConfirmation.name}</strong>? This action
                cannot be undone.
              </p>
            </div>

            <div className="ag-team-delete-actions">
              <button
                type="button"
                className="ag-team-delete-cancel"
                onClick={() => setDeleteConfirmation(null)}
                disabled={deleting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="ag-team-delete-confirm"
                onClick={confirmDeleteMember}
                disabled={deleting}
              >
                {deleting ? (
                  <>
                    <Loader2 size={16} className="ag-approval-spinning" />
                    Deleting...
                  </>
                ) : (
                  'Delete Member'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .ag-team-delete-backdrop {
          position: fixed;
          inset: 0;
          z-index: 10000;
          display: grid;
          place-items: center;
          padding: 20px;
          background: rgba(8, 13, 23, .68);
          backdrop-filter: blur(5px);
          -webkit-backdrop-filter: blur(5px);
          animation: agTeamDeleteFadeIn 160ms ease-out;
        }
        .ag-team-delete-modal {
          width: min(100%, 460px);
          padding: 28px;
          border: 1px solid rgba(190, 150, 75, .25);
          border-radius: 16px;
          background: #101722;
          color: #f8fafc;
          box-shadow: 0 24px 80px rgba(0, 0, 0, .42);
          animation: agTeamDeleteRiseIn 190ms ease-out;
        }
        .ag-team-delete-icon {
          width: 48px;
          height: 48px;
          display: grid;
          place-items: center;
          margin-bottom: 18px;
          border: 1px solid rgba(220, 70, 70, .3);
          border-radius: 13px;
          background: rgba(190, 45, 45, .13);
          color: #ff8585;
        }
        .ag-team-delete-eyebrow {
          color: #c6a15d;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.7px;
        }
        .ag-team-delete-content h3 {
          margin: 7px 0 10px;
          color: #fff;
          font-size: 21px;
          line-height: 1.3;
        }
        .ag-team-delete-content p {
          margin: 0;
          color: #b9c2cf;
          font-size: 14px;
          line-height: 1.7;
        }
        .ag-team-delete-content strong { color: #fff; }
        .ag-team-delete-actions {
          display: flex;
          justify-content: flex-end;
          gap: 10px;
          margin-top: 26px;
        }
        .ag-team-delete-actions button {
          min-height: 42px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 0 17px;
          border-radius: 8px;
          font: inherit;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          transition: transform 150ms ease, background 150ms ease;
        }
        .ag-team-delete-actions button:hover:not(:disabled) {
          transform: translateY(-1px);
        }
        .ag-team-delete-actions button:disabled {
          cursor: not-allowed;
          opacity: .65;
        }
        .ag-team-delete-cancel {
          border: 1px solid #465365;
          background: #1b2634;
          color: #e5eaf0;
        }
        .ag-team-delete-cancel:hover:not(:disabled) { background: #263447; }
        .ag-team-delete-confirm {
          border: 1px solid #a83232;
          background: #a83232;
          color: #fff;
        }
        .ag-team-delete-confirm:hover:not(:disabled) {
          background: #c13b3b;
          border-color: #c13b3b;
        }
        @keyframes agTeamDeleteFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes agTeamDeleteRiseIn {
          from { opacity: 0; transform: translateY(10px) scale(.98); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @media (max-width: 480px) {
          .ag-team-delete-modal { padding: 22px; }
          .ag-team-delete-actions { flex-direction: column-reverse; }
          .ag-team-delete-actions button { width: 100%; }
        }
      `}</style>
    </section>
  );
}

export default TeamManagement;
