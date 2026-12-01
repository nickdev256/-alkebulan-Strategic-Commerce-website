
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Eye,
  FileText,
  Globe,
  ImagePlus,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Search,
  Send,
  ShieldCheck,
  Upload,
  X,
  Trash2,
} from 'lucide-react';
import './WebsiteContent.css';

const DEFAULT_SECTIONS = [
  { key: 'homepage', title: 'Homepage', description: 'Homepage headings, introduction and calls to action.' },
  { key: 'about', title: 'About Us', description: 'Company profile, mission, vision and values.' },
  { key: 'services', title: 'Services', description: 'Service descriptions and service offerings.' },
  { key: 'sectors', title: 'Sectors', description: 'Industries and sectors served by Alkebulan Global.' },
  { key: 'portfolio', title: 'Portfolio', description: 'Projects, case studies and areas of engagement.' },
  { key: 'csr', title: 'CSR', description: 'Corporate social responsibility content.' },
  { key: 'contact', title: 'Contact', description: 'Contact details, office information and social links.' },
];

const EMPTY_CONTENT = {
  homepage: {
    headline: 'Where Excellence Meets Opportunity™',
    subheadline: '',
    introduction: '',
    heroImage: '',
    primaryCta: { label: 'Explore Our Services', url: '/services' },
    secondaryCta: { label: 'Contact Us', url: '/contact' },
  },
  about: {
    title: 'About Alkebulan Global',
    introduction: '',
    mission: '',
    vision: '',
    image: '',
    values: [],
  },
  services: { items: [] },
  sectors: { items: [] },
  portfolio: { projects: [] },
  csr: {
    title: 'Corporate Social Responsibility',
    introduction: '',
    image: '',
    initiatives: [],
  },
  contact: {
    email: 'info@alkebulan-global.com',
    phone: '+1 (212) 220-6778',
    whatsapp: '+1 (347) 233-0483',
    offices: [],
    socialLinks: {},
  },
};

const MAX_IMAGE_SIZE = 8 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
];

const normaliseRecords = (payload) => {
  const records =
    payload?.content ??
    payload?.sections ??
    payload?.data ??
    payload;

  if (Array.isArray(records)) return records;

  if (records && typeof records === 'object') {
    return Object.entries(records).map(([key, value]) => ({
      content_key: key,
      title: value?.title || key,
      content: value?.content ?? value,
      published_content: value?.published_content ?? null,
      is_published: Boolean(value?.is_published),
      published_at: value?.published_at ?? null,
    }));
  }

  return [];
};

const formatDate = (value) => {
  if (!value) return 'Not published yet';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Unknown date';

  return date.toLocaleString();
};

// Supports paths such as heroImage, about.image and projects.0.image.
const getNestedValue = (object, path) => {
  if (!path.trim()) return '';

  return path.split('.').reduce(
    (current, key) => current?.[key],
    object
  ) ?? '';
};

const setNestedValue = (object, path, value) => {
  const keys = path.split('.').filter(Boolean);

  if (
    !keys.length ||
    keys.some((key) => ['__proto__', 'prototype', 'constructor'].includes(key))
  ) {
    throw new Error('Enter a valid JSON field path.');
  }

  // Clone without relying on structuredClone support in older browsers.
  const result = JSON.parse(JSON.stringify(object ?? {}));
  let current = result;

  keys.forEach((key, index) => {
    const isLast = index === keys.length - 1;
    const nextKey = keys[index + 1];

    if (isLast) {
      current[key] = value;
      return;
    }

    if (
      current[key] === undefined ||
      current[key] === null ||
      typeof current[key] !== 'object'
    ) {
      current[key] = /^\\d+$/.test(nextKey) ? [] : {};
    }

    current = current[key];
  });

  return result;
};

export default function WebsiteContent({
  accessToken,
  apiUrl = '',
  canManage = true,
}) {
  const [records, setRecords] = useState([]);
  const [selectedKey, setSelectedKey] = useState('');
  const [title, setTitle] = useState('');
  const [jsonText, setJsonText] = useState('');
  const [search, setSearch] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [showPreview, setShowPreview] = useState(false);
  const [showNewSection, setShowNewSection] = useState(false);

  const [newKey, setNewKey] = useState('');
  const [newTitle, setNewTitle] = useState('');

  const [imagePath, setImagePath] = useState('heroImage');
  const [selectedImage, setSelectedImage] = useState(null);

  const fileInputRef = useRef(null);
  const selectedKeyRef = useRef(selectedKey);

  selectedKeyRef.current = selectedKey;

  const selectedRecord = records.find(
    (record) => record.content_key === selectedKey
  );

  const parsedContent = useMemo(() => {
    try {
      return { value: JSON.parse(jsonText), error: '' };
    } catch (parseError) {
      return { value: null, error: parseError.message };
    }
  }, [jsonText]);

  const endpoint = `${apiUrl.replace(/\/+$/, '')}/api/content`;

  // ==========================================
  // API REQUEST HELPER
  // ==========================================

  const request = useCallback(
    async (path, options = {}) => {
      if (!accessToken) {
        throw new Error(
          'Your administrator session is unavailable. Please sign in again.'
        );
      }

      const isFormData =
        typeof FormData !== 'undefined' &&
        options.body instanceof FormData;

      const response = await fetch(`${endpoint}${path}`, {
        ...options,
        headers: {
          Authorization: `Bearer ${accessToken}`,
          ...(options.body && !isFormData
            ? { 'Content-Type': 'application/json' }
            : {}),
          ...options.headers,
        },
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok || result.success === false) {
        throw new Error(
          result.message ||
          result.error ||
          `Request failed with status ${response.status}.`
        );
      }

      return result;
    },
    [accessToken, endpoint]
  );

  // ==========================================
  // LOAD CONTENT
  // ==========================================

  const loadContent = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const result = await request('/admin');
      const loadedRecords = normaliseRecords(result);

      setRecords(loadedRecords);

      if (loadedRecords.length) {
        const current = loadedRecords.find(
          (record) => record.content_key === selectedKeyRef.current
        );

        const record = current || loadedRecords[0];

        setSelectedKey(record.content_key);
        setTitle(record.title || '');
        setJsonText(JSON.stringify(record.content ?? {}, null, 2));
      } else {
        setSelectedKey('');
        setTitle('');
        setJsonText('');
      }
    } catch (loadError) {
      console.error('Website content loading failed:', loadError);
      setError(loadError.message || 'Unable to load website content.');
    } finally {
      setLoading(false);
    }
  }, [request]);

  useEffect(() => {
    loadContent();
  }, [loadContent]);

  // ==========================================
  // SELECT CONTENT SECTION
  // ==========================================

  const selectRecord = (record) => {
    setSelectedKey(record.content_key);
    setTitle(record.title || '');
    setJsonText(JSON.stringify(record.content ?? {}, null, 2));
    setError('');
    setNotice('');
    setShowPreview(false);
    setImagePath(
      record.content_key === 'homepage' ? 'heroImage' : 'image'
    );
    setSelectedImage(null);
  };

  // ==========================================
  // IMAGE UPLOAD
  // ==========================================

  const uploadImage = async (event) => {
    const file = event.target.files?.[0];

    // Allow selecting the same file again.
    event.target.value = '';

    if (!file) return;

    if (!canManage) {
      setError('You do not have permission to upload images.');
      return;
    }

    if (!selectedKey) {
      setError('Select a content section before uploading an image.');
      return;
    }

    if (!imagePath.trim()) {
      setError('Enter the JSON field where this image should be saved.');
      return;
    }

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError('Choose a JPG, PNG, WEBP or GIF image.');
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setError('The image is too large. Maximum allowed size is 8MB.');
      return;
    }

    setUploading(true);
    setError('');
    setNotice('');

    try {
      const formData = new FormData();

      formData.append('image', file);
      formData.append('section', selectedKey);

      const result = await request('/admin/upload', {
        method: 'POST',
        body: formData,
      });

      const imageUrl =
        result.imageUrl ||
        result.url ||
        result.data?.imageUrl ||
        result.data?.url;

      if (!imageUrl) {
        throw new Error(
          'The server did not return an image URL.'
        );
      }

      let currentContent;

      try {
        currentContent = JSON.parse(jsonText || '{}');
      } catch {
        throw new Error('Fix the JSON content before inserting an uploaded image.');
      }

      if (
        !currentContent ||
        typeof currentContent !== 'object' ||
        Array.isArray(currentContent)
      ) {
        throw new Error('Content must be a JSON object before inserting an image.');
      }

      const updatedContent = setNestedValue(
        currentContent,
        imagePath.trim(),
        imageUrl
      );

      setJsonText(JSON.stringify(updatedContent, null, 2));
      setSelectedImage(imageUrl);

      setNotice(
        'Image uploaded successfully. Save your draft and publish when ready.'
      );
    } catch (uploadError) {
      console.error('Image upload failed:', uploadError);
      setError(uploadError.message || 'Unable to upload image.');
    } finally {
      setUploading(false);
    }
  };

  const currentImageUrl = useMemo(() => {
    if (!parsedContent.value || parsedContent.error) return '';

    const image = getNestedValue(
      parsedContent.value,
      imagePath.trim()
    );

    return typeof image === 'string' ? image : '';
  }, [parsedContent, imagePath]);

  const removeImageFromContent = () => {
    if (!canManage || !currentImageUrl) return;

    const confirmed = window.confirm(
      'Remove this image URL from the content? This does not delete the stored file.'
    );

    if (!confirmed) return;

    const updatedContent = setNestedValue(
      parsedContent.value,
      imagePath.trim(),
      ''
    );

    setJsonText(JSON.stringify(updatedContent, null, 2));
    setSelectedImage(null);
    setNotice('Image removed from the content draft.');
  };

  // ==========================================
  // SAVE DRAFT
  // ==========================================

  const saveContent = async () => {
    if (!canManage) return;

    setError('');
    setNotice('');

    if (!selectedKey) {
      setError('Select a content section first.');
      return;
    }

    if (!title.trim()) {
      setError('Please enter a section title.');
      return;
    }

    if (parsedContent.error) {
      setError(`Invalid JSON: ${parsedContent.error}`);
      return;
    }

    if (
      !parsedContent.value ||
      typeof parsedContent.value !== 'object' ||
      Array.isArray(parsedContent.value)
    ) {
      setError('Content must be a JSON object.');
      return;
    }

    setSaving(true);

    try {
      await request(`/admin/${encodeURIComponent(selectedKey)}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: title.trim(),
          content: parsedContent.value,
        }),
      });

      setNotice(
        'Changes saved successfully. They are still drafts until published.'
      );

      await loadContent();
    } catch (saveError) {
      setError(saveError.message || 'Unable to save changes.');
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // PUBLISH
  // ==========================================

  const publishContent = async () => {
    if (!canManage || !selectedKey) return;

    if (parsedContent.error) {
      setError(`Fix the JSON before publishing: ${parsedContent.error}`);
      return;
    }

    if (!title.trim()) {
      setError('Please enter a section title.');
      return;
    }

    if (
      !parsedContent.value ||
      typeof parsedContent.value !== 'object' ||
      Array.isArray(parsedContent.value)
    ) {
      setError('Content must be a JSON object.');
      return;
    }

    setPublishing(true);
    setError('');
    setNotice('');

    try {
      await request(`/admin/${encodeURIComponent(selectedKey)}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: title.trim(),
          content: parsedContent.value,
        }),
      });

      await request(
        `/admin/${encodeURIComponent(selectedKey)}/publish`,
        { method: 'POST' }
      );

      setNotice('Website content published successfully.');
      await loadContent();
    } catch (publishError) {
      setError(publishError.message || 'Unable to publish content.');
    } finally {
      setPublishing(false);
    }
  };

  // ==========================================
  // UNPUBLISH
  // ==========================================

  const unpublishContent = async () => {
    if (!canManage || !selectedKey) return;

    const confirmed = window.confirm(
      'Unpublish this section? It will no longer be returned by the public content API.'
    );

    if (!confirmed) return;

    setPublishing(true);
    setError('');
    setNotice('');

    try {
      await request(
        `/admin/${encodeURIComponent(selectedKey)}/unpublish`,
        { method: 'POST' }
      );

      setNotice('Content has been unpublished.');
      await loadContent();
    } catch (unpublishError) {
      setError(unpublishError.message || 'Unable to unpublish content.');
    } finally {
      setPublishing(false);
    }
  };

  // ==========================================
  // CREATE SECTION
  // ==========================================

  const createSection = async (event) => {
    event.preventDefault();

    if (!canManage) return;

    const key = newKey
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '-');

    if (!key || !newTitle.trim()) {
      setError('Enter both a section key and a title.');
      return;
    }

    if (records.some((record) => record.content_key === key)) {
      setError('A section with this key already exists.');
      return;
    }

    setSaving(true);
    setError('');
    setNotice('');

    try {
      await request(`/admin/${encodeURIComponent(key)}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: newTitle.trim(),
          content: {},
        }),
      });

      setShowNewSection(false);
      setNewKey('');
      setNewTitle('');
      setNotice('New content section created as a draft.');

      await loadContent();

      setSelectedKey(key);
      setTitle(newTitle.trim());
      setJsonText('{}');
    } catch (createError) {
      setError(createError.message || 'Unable to create section.');
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // FILTER CONTENT
  // ==========================================

  const filteredRecords = records.filter((record) => {
    const query = search.toLowerCase();

    return (
      (record.title || '').toLowerCase().includes(query) ||
      (record.content_key || '').toLowerCase().includes(query)
    );
  });

  const startNewSection = (section) => {
    setSelectedKey(section.key);
    setTitle(section.title);
    setJsonText(
      JSON.stringify(EMPTY_CONTENT[section.key] || {}, null, 2)
    );
    setError('');
    setNotice('');
    setShowPreview(false);
    setImagePath(
      section.key === 'homepage' ? 'heroImage' : 'image'
    );
    setSelectedImage(null);
  };

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <section className="ag-content-manager">

      <header className="ag-content-header">
        <div>
          <span className="ag-content-eyebrow">WEBSITE MANAGEMENT</span>
          <h2>Website Content</h2>
          <p>
            Manage website text, photographs and published content.
          </p>
        </div>

        <div className="ag-content-header-actions">
          <button
            type="button"
            className="ag-content-button ag-content-button-light"
            onClick={loadContent}
            disabled={loading}
          >
            <RefreshCw
              size={16}
              className={loading ? 'ag-content-spin' : ''}
            />
            Refresh
          </button>

          {canManage && (
            <button
              type="button"
              className="ag-content-button ag-content-button-primary"
              onClick={() => setShowNewSection(true)}
            >
              <Plus size={16} />
              New section
            </button>
          )}
        </div>
      </header>

      <div className="ag-content-summary">
        <div className="ag-content-summary-card">
          <span className="ag-content-summary-icon">
            <FileText size={18} />
          </span>
          <div>
            <strong>{records.length}</strong>
            <span>Content sections</span>
          </div>
        </div>

        <div className="ag-content-summary-card">
          <span className="ag-content-summary-icon">
            <Globe size={18} />
          </span>
          <div>
            <strong>
              {records.filter((record) => record.is_published).length}
            </strong>
            <span>Published sections</span>
          </div>
        </div>

        <div className="ag-content-summary-card">
          <span className="ag-content-summary-icon">
            <FileText size={18} />
          </span>
          <div>
            <strong>
              {records.filter((record) => !record.is_published).length}
            </strong>
            <span>Draft sections</span>
          </div>
        </div>
      </div>

      {error && (
        <div className="ag-content-alert ag-content-alert-error" role="alert">
          <AlertCircle size={18} />
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError('')}
            aria-label="Dismiss"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {notice && (
        <div className="ag-content-alert ag-content-alert-success" role="status">
          <CheckCircle2 size={18} />
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice('')}
            aria-label="Dismiss"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {showNewSection && (
        <div className="ag-content-modal-backdrop">
          <form className="ag-content-modal" onSubmit={createSection}>
            <div className="ag-content-modal-heading">
              <div>
                <span className="ag-content-eyebrow">CONTENT STRUCTURE</span>
                <h3>Create a content section</h3>
              </div>

              <button
                type="button"
                className="ag-content-icon-button"
                onClick={() => setShowNewSection(false)}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            <label>
              Section key
              <input
                value={newKey}
                onChange={(event) => setNewKey(event.target.value)}
                placeholder="e.g. homepage"
                required
              />
              <small>
                Use lowercase letters, numbers, hyphens or underscores.
              </small>
            </label>

            <label>
              Section title
              <input
                value={newTitle}
                onChange={(event) => setNewTitle(event.target.value)}
                placeholder="e.g. Homepage"
                required
              />
            </label>

            <div className="ag-content-modal-actions">
              <button
                type="button"
                className="ag-content-button ag-content-button-light"
                onClick={() => setShowNewSection(false)}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="ag-content-button ag-content-button-primary"
                disabled={saving}
              >
                {saving
                  ? <Loader2 size={16} className="ag-content-spin" />
                  : <Plus size={16} />}
                Create section
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="ag-content-workspace">

        <aside className="ag-content-library">
          <div className="ag-content-library-heading">
            <div>
              <h3>Content library</h3>
              <span>{records.length} sections</span>
            </div>
          </div>

          <div className="ag-content-search">
            <Search size={16} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search sections..."
            />
          </div>

          {loading ? (
            <div className="ag-content-state">
              <Loader2 size={22} className="ag-content-spin" />
              <span>Loading content...</span>
            </div>
          ) : filteredRecords.length ? (
            <div className="ag-content-section-list">
              {filteredRecords.map((record) => (
                <button
                  type="button"
                  key={record.content_key}
                  className={`ag-content-section-item ${
                    selectedKey === record.content_key ? 'active' : ''
                  }`}
                  onClick={() => selectRecord(record)}
                >
                  <span className="ag-content-section-icon">
                    <FileText size={17} />
                  </span>

                  <span className="ag-content-section-info">
                    <strong>{record.title || record.content_key}</strong>
                    <small>{record.content_key}</small>

                    <em className={record.is_published ? 'published' : 'draft'}>
                      <i />
                      {record.is_published ? 'Published' : 'Draft'}
                    </em>
                  </span>

                  <ChevronRight size={16} />
                </button>
              ))}
            </div>
          ) : (
            <div className="ag-content-empty">
              <FileText size={26} />
              <strong>No content sections found</strong>
              <span>Create a section or change your search.</span>
            </div>
          )}

          {canManage && (
            <div className="ag-content-suggested">
              <span>STARTER SECTIONS</span>

              {DEFAULT_SECTIONS.filter(
                (section) =>
                  !records.some(
                    (record) => record.content_key === section.key
                  )
              ).map((section) => (
                <button
                  type="button"
                  key={section.key}
                  onClick={() => startNewSection(section)}
                >
                  <Plus size={14} />
                  <span>{section.title}</span>
                </button>
              ))}
            </div>
          )}
        </aside>

        <main className="ag-content-editor">

          {!selectedKey ? (
            <div className="ag-content-editor-empty">
              <div><FileText size={30} /></div>
              <h3>Select a content section</h3>
              <p>
                Choose a section from the content library to edit, save and
                publish its content.
              </p>
            </div>
          ) : (
            <>
              <div className="ag-content-editor-heading">
                <div>
                  <span className="ag-content-eyebrow">CONTENT EDITOR</span>
                  <h3>{title || selectedKey}</h3>
                  <p>
                    Section key: <code>{selectedKey}</code>
                  </p>
                </div>

                <span
                  className={`ag-content-status ${
                    selectedRecord?.is_published ? 'published' : 'draft'
                  }`}
                >
                  <i />
                  {selectedRecord?.is_published ? 'Published' : 'Draft'}
                </span>
              </div>

              <div className="ag-content-publish-info">
                <div>
                  <ShieldCheck size={17} />
                  <span>
                    Last published: {formatDate(selectedRecord?.published_at)}
                  </span>
                </div>

                <span>
                  {selectedRecord?.is_published
                    ? 'Public version available'
                    : 'Not currently published'}
                </span>
              </div>

              <div className="ag-content-field">
                <label htmlFor="ag-content-title">Section title</label>
                <input
                  id="ag-content-title"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  disabled={!canManage}
                  placeholder="Enter section title"
                />
              </div>

              {/* IMAGE MANAGER */}

              <div className="ag-content-image-manager">
                <div className="ag-content-image-heading">
                  <div>
                    <span className="ag-content-eyebrow">MEDIA LIBRARY</span>
                    <h3>Section image</h3>
                    <p>
                      Upload or replace an image used by this website section.
                    </p>
                  </div>

                  <ImagePlus size={24} />
                </div>

                <div className="ag-content-field">
                  <label htmlFor="ag-image-path">
                    JSON image field
                  </label>

                  <input
                    id="ag-image-path"
                    value={imagePath}
                    onChange={(event) => setImagePath(event.target.value)}
                    disabled={!canManage || uploading}
                    placeholder="e.g. heroImage or about.image"
                  />

                  <small>
                    The image URL will be inserted into this JSON field.
                    Use dot notation for nested fields.
                  </small>
                </div>

                {currentImageUrl ? (
                  <div className="ag-content-image-preview">
                    <img
                      src={currentImageUrl}
                      alt={`${title || selectedKey} content`}
                    />

                    <div className="ag-content-image-preview-info">
                      <span>Current image</span>
                      <small>
                        {selectedImage
                          ? 'Recently uploaded'
                          : 'Image URL found in content'}
                      </small>
                    </div>

                    {canManage && (
                      <button
                        type="button"
                        className="ag-content-image-remove"
                        onClick={removeImageFromContent}
                        title="Remove image from content"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="ag-content-image-empty">
                    <ImagePlus size={30} />
                    <strong>No image assigned to this field</strong>
                    <span>Choose an image to upload.</span>
                  </div>
                )}

                {canManage && (
                  <>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      hidden
                      onChange={uploadImage}
                    />

                    <button
                      type="button"
                      className="ag-content-button ag-content-button-light ag-content-upload-button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploading || saving || publishing}
                    >
                      {uploading ? (
                        <Loader2 size={17} className="ag-content-spin" />
                      ) : (
                        <Upload size={17} />
                      )}

                      {uploading
                        ? 'Uploading image...'
                        : currentImageUrl
                          ? 'Replace image'
                          : 'Upload image'}
                    </button>

                    <small className="ag-content-image-help">
                      JPG, PNG, WEBP or GIF. Maximum size: 8MB.
                    </small>
                  </>
                )}
              </div>

              {/* JSON EDITOR */}

              <div className="ag-content-json-heading">
                <div>
                  <label htmlFor="ag-content-json">Content data (JSON)</label>
                  <p>
                    Edit text, links, image URLs and other section information.
                  </p>
                </div>

                <button
                  type="button"
                  className="ag-content-preview-toggle"
                  onClick={() => setShowPreview((value) => !value)}
                >
                  <Eye size={15} />
                  {showPreview ? 'Edit JSON' : 'Preview JSON'}
                </button>
              </div>

              {showPreview ? (
                <pre className="ag-content-json-preview">
                  {parsedContent.error
                    ? `Invalid JSON\n${parsedContent.error}`
                    : JSON.stringify(parsedContent.value, null, 2)}
                </pre>
              ) : (
                <div className="ag-content-code-wrap">
                  <div className="ag-content-code-toolbar">
                    <span><i /> JSON</span>
                    <span>{jsonText.split('\n').length} lines</span>
                  </div>

                  <textarea
                    id="ag-content-json"
                    className="ag-content-json-editor"
                    value={jsonText}
                    onChange={(event) => setJsonText(event.target.value)}
                    disabled={!canManage}
                    spellCheck="false"
                    autoCapitalize="off"
                    autoComplete="off"
                    autoCorrect="off"
                    placeholder={'{\n  "headline": "Your website headline"\n}'}
                  />
                </div>
              )}

              {parsedContent.error && !showPreview && (
                <div className="ag-content-json-error">
                  <AlertCircle size={15} />
                  JSON error: {parsedContent.error}
                </div>
              )}

              <div className="ag-content-editor-footer">
                <div className="ag-content-footer-note">
                  <ShieldCheck size={16} />
                  <span>
                    {canManage
                      ? 'Save creates a draft. Publish makes it available through the public API.'
                      : 'You have read-only access to this section.'}
                  </span>
                </div>

                {canManage && (
                  <div className="ag-content-editor-actions">
                    {selectedRecord?.is_published && (
                      <button
                        type="button"
                        className="ag-content-button ag-content-button-danger"
                        onClick={unpublishContent}
                        disabled={publishing || saving || uploading}
                      >
                        <X size={16} />
                        Unpublish
                      </button>
                    )}

                    <button
                      type="button"
                      className="ag-content-button ag-content-button-light"
                      onClick={saveContent}
                      disabled={
                        saving ||
                        publishing ||
                        uploading ||
                        Boolean(parsedContent.error)
                      }
                    >
                      {saving
                        ? <Loader2 size={16} className="ag-content-spin" />
                        : <Save size={16} />}
                      Save draft
                    </button>

                    <button
                      type="button"
                      className="ag-content-button ag-content-button-primary"
                      onClick={publishContent}
                      disabled={
                        saving ||
                        publishing ||
                        uploading ||
                        Boolean(parsedContent.error) ||
                        !title.trim()
                      }
                    >
                      {publishing
                        ? <Loader2 size={16} className="ag-content-spin" />
                        : <Send size={16} />}
                      Publish
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </main>
      </div>
    </section>
  );
}
