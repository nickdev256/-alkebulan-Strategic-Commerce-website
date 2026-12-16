
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  BriefcaseBusiness,
  Check,
  ChevronDown,
  Clock3,
  Database,
  Eye,
  FileText,
  Globe,
  HardDrive,
  Image,
  KeyRound,
  LayoutDashboard,
  Loader2,
  Lock,
  Mail,
  Megaphone,
  Plus,
  RefreshCw,
  Search,
  Send,
  Server,
  Settings,
  Shield,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  UserX,
  X,
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import { supabase } from '../../lib/supabase';
import PartnerManagement from '../components/PartnerManagement.jsx';

import './SuperAdminDashboard.css';

/* =========================================================
   CONFIGURATION
========================================================= */

const API_URL = (
  import.meta.env.VITE_API_URL ||
  'https://alkebulan-strategic-commerce-website.onrender.com'
).replace(/\/$/, '');

const MODULES = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'administrators', label: 'Administrators', icon: Users },
  { id: 'permissions', label: 'Roles & Permissions', icon: KeyRound },
  { id: 'content', label: 'Website Content', icon: Globe },
  { id: 'services', label: 'Services', icon: BriefcaseBusiness },
  { id: 'portfolio', label: 'Portfolio', icon: FileText },
  { id: 'partners', label: 'Strategic Partners', icon: Globe },
  { id: 'team', label: 'Team Management', icon: Users },
  { id: 'messages', label: 'Messages & Enquiries', icon: Mail },
  { id: 'newsletter', label: 'Newsletter', icon: Megaphone },
  { id: 'media', label: 'Media Library', icon: Image },
  { id: 'audit', label: 'Audit Logs', icon: Activity },
  { id: 'security', label: 'Security', icon: Lock },
  { id: 'settings', label: 'System Settings', icon: Settings },
  { id: 'database', label: 'Database & Backups', icon: Database },
  { id: 'reports', label: 'Reports & Analytics', icon: BarChart3 },
];

const MODULE_GROUPS = [
  {
    label: 'CONTROL CENTRE',
    ids: ['overview', 'administrators', 'permissions'],
  },
  {
    label: 'WEBSITE MANAGEMENT',
    ids: ['content', 'services', 'portfolio', 'partners', 'team', 'media'],
  },
  {
    label: 'COMMUNICATION',
    ids: ['messages', 'newsletter'],
  },
  {
    label: 'SYSTEM MANAGEMENT',
    ids: ['audit', 'security', 'settings', 'database', 'reports'],
  },
];

/*
 * Keep this list aligned with the backend's
 * ALLOWED_ADMIN_PERMISSIONS whitelist.
 *
 * Every permission listed here is supported
 * by the backend adminController.js.
 */

const PERMISSION_GROUPS = [
  {
    title: 'Dashboard',
    description: 'Access the administration dashboard.',
    icon: LayoutDashboard,
    permissions: [
      { key: 'dashboard.view', label: 'View dashboard' },
    ],
  },
  {
    title: 'Website Content',
    description: 'Manage public website content.',
    icon: Globe,
    permissions: [
      { key: 'website.view', label: 'View website content' },
      { key: 'website.manage', label: 'Manage website content' },
    ],
  },
  {
    title: 'Services',
    description: 'Manage services displayed on the website.',
    icon: BriefcaseBusiness,
    permissions: [
      { key: 'services.view', label: 'View services' },
      { key: 'services.manage', label: 'Manage services' },
    ],
  },
  {
    title: 'Portfolio',
    description: 'Manage projects and portfolio entries.',
    icon: FileText,
    permissions: [
      { key: 'portfolio.view', label: 'View portfolio' },
      { key: 'portfolio.manage', label: 'Manage portfolio' },
    ],
  },
  {
    title: 'Strategic Partners',
    description: 'Manage strategic partner organisations and publication settings.',
    icon: Globe,
    permissions: [
      { key: 'partners.view', label: 'View strategic partners' },
      { key: 'partners.manage', label: 'Manage strategic partners' },
    ],
  },
  {
    title: 'Team',
    description: 'Manage team members and profiles.',
    icon: Users,
    permissions: [
      { key: 'team.view', label: 'View team members' },
      { key: 'team.manage', label: 'Manage team members' },
      { key: 'team.delete', label: 'Delete team members' },
    ],
  },
  {
    title: 'Messages',
    description: 'Access website visitor enquiries.',
    icon: Mail,
    permissions: [
      { key: 'messages.view', label: 'View messages' },
    ],
  },
  {
    title: 'Newsletter',
    description:
      'Manage newsletter subscribers, create campaigns, edit content, and publish or send newsletters.',
    icon: Megaphone,
    permissions: [
      {
        key: 'newsletter.view',
        label: 'View newsletter',
      },
      {
        key: 'newsletter.manage',
        label: 'Create and edit newsletters',
      },
      {
        key: 'newsletter.publish',
        label: 'Publish and send newsletters',
      },
    ],
  },
  {
    title: 'Settings',
    description: 'Manage supported system settings.',
    icon: Settings,
    permissions: [
      { key: 'settings.manage', label: 'Manage settings' },
    ],
  },
];

const ALL_PERMISSIONS = PERMISSION_GROUPS.flatMap(group =>
  group.permissions.map(permission => permission.key)
);

const MODULE_DETAILS = {
  content: {
    summary: 'Manage the pages, information and content published on the website.',
    icon: Globe,
    privileges: [
      'View website pages',
      'Create and edit content',
      'Manage publishing',
    ],
    tools: [
      'Website pages',
      'Drafts and published content',
      'SEO information',
      'Content revisions',
    ],
  },
  services: {
    summary: 'Manage the services presented to website visitors.',
    icon: BriefcaseBusiness,
    privileges: [
      'View services',
      'Create services',
      'Edit services',
    ],
    tools: [
      'Service catalogue',
      'Service descriptions',
      'Categories',
      'Visibility controls',
    ],
  },
  portfolio: {
    summary: 'Manage completed projects, case studies and portfolio entries.',
    icon: FileText,
    privileges: [
      'View projects',
      'Create projects',
      'Edit project information',
    ],
    tools: [
      'Project catalogue',
      'Project categories',
      'Featured projects',
      'Project images',
    ],
  },
  messages: {
    summary: 'Review enquiries and messages received from website visitors.',
    icon: Mail,
    privileges: [
      'View visitor enquiries',
    ],
    tools: [
      'Message inbox',
      'Enquiry details',
      'Received dates',
      'Response tracking',
    ],
  },
  media: {
    summary: 'Organise images and documents used throughout the website.',
    icon: Image,
    privileges: [
      'View media',
      'Upload media',
      'Manage media files',
    ],
    tools: [
      'Image library',
      'Document library',
      'File information',
      'Alt text',
    ],
  },
  audit: {
    summary: 'Review administrative actions and important system events.',
    icon: Activity,
    privileges: [
      'View audit records',
    ],
    tools: [
      'Administrator activity',
      'Permission changes',
      'Login events',
      'Activity filters',
    ],
  },
  security: {
    summary: 'Monitor administrator access and supported security controls.',
    icon: Lock,
    privileges: [
      'View security information',
      'Manage supported security controls',
    ],
    tools: [
      'Administrator access',
      'OTP verification',
      'Session monitoring',
      'Security events',
    ],
  },
  settings: {
    summary: 'Manage website and platform configuration.',
    icon: Settings,
    privileges: [
      'Manage system settings',
    ],
    tools: [
      'General settings',
      'Contact information',
      'Social links',
      'Platform preferences',
    ],
  },
  reports: {
    summary: 'Review operational information and performance reports.',
    icon: BarChart3,
    privileges: [
      'View reports',
    ],
    tools: [
      'Administrator reports',
      'Newsletter performance',
      'Website reports',
      'Data exports',
    ],
  },
};

/* =========================================================
   API HELPERS
========================================================= */

async function getAccessToken() {
  const { data, error } = await supabase.auth.getSession();

  if (error) {
    throw new Error('Unable to retrieve your login session.');
  }

  const token = data?.session?.access_token;

  if (!token) {
    throw new Error('Your session has expired. Please sign in again.');
  }

  return token;
}

// Share identical GET requests while they are in progress.
// Mutating requests are deliberately never deduplicated.

const inFlightRequests = new Map();

function dedupeRequest(key, request) {
  const existingRequest = inFlightRequests.get(key);

  if (existingRequest) return existingRequest;

  const requestPromise = Promise.resolve().then(request);

  inFlightRequests.set(key, requestPromise);

  requestPromise.finally(() => {
    if (inFlightRequests.get(key) === requestPromise) {
      inFlightRequests.delete(key);
    }
  }).catch(() => {
    // The original caller handles the request error.
  });

  return requestPromise;
}

async function apiRequest(path, options = {}) {
  const token = await getAccessToken();

  const method = String(options.method || 'GET').toUpperCase();
  const isReadRequest = method === 'GET';

  const executeRequest = async () => {
    const headers = {
      Authorization: `Bearer ${token}`,
      ...(options.headers || {}),
    };

    const isFormData =
      typeof FormData !== 'undefined' &&
      options.body instanceof FormData;

    if (!isFormData && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }

    const response = await fetch(`${API_URL}${path}`, {
      ...options,
      method,
      headers,
      ...(isReadRequest ? { cache: 'no-store' } : {}),
    });

    let result = {};

    try {
      result = await response.json();
    } catch {
      result = {};
    }

    if (!response.ok || result.success === false) {
      if (response.status === 401) {
        throw new Error(
          'Your session has expired. Please sign in again.'
        );
      }

      if (response.status === 403) {
        throw new Error(
          result.message ||
          'You do not have permission to perform this action.'
        );
      }

      throw new Error(
        result.message ||
        result.error ||
        `Request failed (${response.status})`
      );
    }

    return result;
  };

  if (isReadRequest) {
    return dedupeRequest(
      `${token}:${path}`,
      executeRequest
    );
  }

  return executeRequest();
}

function extractRows(result, keys = []) {
  if (Array.isArray(result)) return result;

  for (const key of keys) {
    if (Array.isArray(result?.[key])) return result[key];

    if (Array.isArray(result?.data?.[key])) {
      return result.data[key];
    }
  }

  if (Array.isArray(result?.data)) return result.data;
  if (Array.isArray(result?.items)) return result.items;
  if (Array.isArray(result?.records)) return result.records;

  return [];
}

function getAdminId(item) {
  return item?.id || item?.user_id || item?.userId;
}

function displayName(item) {
  return (
    item?.full_name ||
    item?.name ||
    item?.email ||
    'Unnamed administrator'
  );
}

function getPermissionArray(result) {
  const values =
    result?.permissions ||
    result?.data?.permissions ||
    [];

  if (!Array.isArray(values)) return [];

  return values
    .map(item =>
      typeof item === 'string'
        ? item
        : item?.permission
    )
    .filter(item => ALL_PERMISSIONS.includes(item));
}

/* =========================================================
   MAIN DASHBOARD
========================================================= */

export default function SuperAdminDashboard() {
  const {
    admin,
    isOwner,
    loading: authLoading,
  } = useAuth();

  const [activeTab, setActiveTab] = useState('overview');

  const [admins, setAdmins] = useState([]);
  const [team, setTeam] = useState([]);
  const [partners, setPartners] = useState([]);
  const [partnerAccessToken, setPartnerAccessToken] = useState('');

  const [subscribers, setSubscribers] = useState([]);
  const [campaigns, setCampaigns] = useState([]);

  const [selectedAdminId, setSelectedAdminId] = useState('');
  const [selectedPermissions, setSelectedPermissions] = useState([]);
  const [savedPermissions, setSavedPermissions] = useState([]);

  const [backendHealth, setBackendHealth] = useState(null);
  const [databaseHealth, setDatabaseHealth] = useState('Not checked');

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [permissionsLoading, setPermissionsLoading] = useState(false);
  const [processingAdminId, setProcessingAdminId] = useState('');

  const [search, setSearch] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('editor');

  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const permissionRequestId = useRef(0);
  const refreshInFlightRef = useRef(null);

  const selectedAdmin = useMemo(
    () => admins.find(
      item =>
        String(getAdminId(item)) === String(selectedAdminId)
    ),
    [admins, selectedAdminId]
  );

  const manageableAdmins = useMemo(
    () => admins.filter(
      item =>
        item.role !== 'owner' &&
        item.status === 'approved'
    ),
    [admins]
  );

  const filteredAdmins = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return admins;

    return admins.filter(item =>
      `${displayName(item)} ${item.email || ''} ${item.role || ''} ${item.status || ''}`
        .toLowerCase()
        .includes(term)
    );
  }, [admins, search]);

  const filteredTeam = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return team;

    return team.filter(item =>
      JSON.stringify(item).toLowerCase().includes(term)
    );
  }, [team, search]);

  const filteredPartners = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return partners;

    return partners.filter(item =>
      `${item.name || ''} ${item.partner_type || ''} ${item.location || ''} ${item.domain || ''} ${item.tagline || ''}`
        .toLowerCase()
        .includes(term)
    );
  }, [partners, search]);

  const filteredSubscribers = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return subscribers;

    return subscribers.filter(item =>
      JSON.stringify(item).toLowerCase().includes(term)
    );
  }, [subscribers, search]);

  const filteredCampaigns = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return campaigns;

    return campaigns.filter(item =>
      JSON.stringify(item).toLowerCase().includes(term)
    );
  }, [campaigns, search]);

  const stats = useMemo(() => ({
    total: admins.length,
    pending: admins.filter(
      item => item.status === 'pending'
    ).length,
    approved: admins.filter(
      item => item.status === 'approved'
    ).length,
    rejected: admins.filter(
      item => item.status === 'rejected'
    ).length,
    team: team.length,
    partners: partners.length,
    publishedPartners: partners.filter(
      item => item.is_published === true
    ).length,
    subscribers: subscribers.length,
    campaigns: campaigns.length,
    publishedCampaigns: campaigns.filter(item =>
      item.is_published === true ||
      item.status === 'published' ||
      item.status === 'sent'
    ).length,
  }), [
    admins,
    team,
    partners,
    subscribers,
    campaigns,
  ]);

  const notifyError = useCallback(message => {
    setError(message || 'Something went wrong.');
    setNotice('');
  }, []);

  const notifySuccess = useCallback(message => {
    setNotice(message);
    setError('');
  }, []);

  /* -------------------------------------------------------
     LOAD ADMINISTRATORS
  ------------------------------------------------------- */

  const loadAdministrators = useCallback(async () => {
    const result = await apiRequest('/api/admin/users');

    const rows = extractRows(result, [
      'administrators',
      'users',
    ]);

    setAdmins(rows);

    setSelectedAdminId(current => {
      const available = rows.filter(
        item =>
          item.role !== 'owner' &&
          item.status === 'approved'
      );

      if (
        current &&
        available.some(
          item =>
            String(getAdminId(item)) === String(current)
        )
      ) {
        return current;
      }

      return available[0]
        ? String(getAdminId(available[0]))
        : '';
    });

    return rows;
  }, []);

  /* -------------------------------------------------------
     LOAD TEAM
  ------------------------------------------------------- */

  const loadTeam = useCallback(async () => {
    const result = await apiRequest('/api/team');

    const rows = extractRows(result, [
      'team',
      'teamMembers',
      'members',
    ]);

    setTeam(rows);

    return rows;
  }, []);

  /* -------------------------------------------------------
     LOAD STRATEGIC PARTNERS
  ------------------------------------------------------- */

  const loadPartners = useCallback(async () => {
    const result = await apiRequest('/api/admin/partners');

    const rows = extractRows(result, [
      'partners',
      'organizations',
      'items',
    ]);

    setPartners(rows);

    return rows;
  }, []);

  /* -------------------------------------------------------
     LOAD NEWSLETTER
  ------------------------------------------------------- */

  const loadSubscribers = useCallback(async () => {
    const result = await apiRequest(
      '/api/newsletter/admin/subscribers'
    );

    const rows = extractRows(result, [
      'subscribers',
      'items',
    ]);

    setSubscribers(rows);

    return rows;
  }, []);

  const loadCampaigns = useCallback(async () => {
    const result = await apiRequest(
      '/api/newsletter/admin/campaigns'
    );

    const rows = extractRows(result, [
      'campaigns',
      'items',
    ]);

    setCampaigns(rows);

    return rows;
  }, []);

  /* -------------------------------------------------------
     HEALTH CHECK
  ------------------------------------------------------- */

  const loadHealth = useCallback(() => {
    return dedupeRequest(
      'dashboard-health-check',
      async () => {
        try {
          const response = await fetch(
            `${API_URL}/api/health`,
            {
              method: 'GET',
              cache: 'no-store',
              headers: {
                Accept: 'application/json',
              },
            }
          );

          if (!response.ok) {
            throw new Error('Health check failed.');
          }

          const result = await response.json();

          setBackendHealth(result);

          setDatabaseHealth(
            result.database ||
            result.supabase ||
            'Backend responded; separate database status unavailable'
          );

          return result;
        } catch {
          setBackendHealth(null);
          setDatabaseHealth('Connection unavailable');

          throw new Error('Backend health check failed.');
        }
      }
    );
  }, []);

  /* -------------------------------------------------------
     REFRESH DASHBOARD
  ------------------------------------------------------- */

  const refreshAll = useCallback(() => {
    if (!isOwner) return Promise.resolve();

    if (refreshInFlightRef.current) {
      return refreshInFlightRef.current;
    }

    setLoading(true);
    setError('');
    setNotice('');

    const refreshPromise = (async () => {
      try {
        const results = await Promise.allSettled([
          loadAdministrators(),
          loadTeam(),
          loadPartners(),
          loadSubscribers(),
          loadCampaigns(),
          loadHealth(),
        ]);

        const failed = results.filter(
          item => item.status === 'rejected'
        );

        if (failed.length) {
          notifyError(
            `${failed.length} dashboard data source(s) could not be loaded. Check the backend connection and API permissions.`
          );
        }
      } finally {
        setLoading(false);

        if (
          refreshInFlightRef.current === refreshPromise
        ) {
          refreshInFlightRef.current = null;
        }
      }
    })();

    refreshInFlightRef.current = refreshPromise;

    return refreshPromise;
  }, [
    isOwner,
    loadAdministrators,
    loadTeam,
    loadPartners,
    loadSubscribers,
    loadCampaigns,
    loadHealth,
    notifyError,
  ]);

  useEffect(() => {
    if (authLoading || !isOwner) return;

    refreshAll();
  }, [authLoading, isOwner, refreshAll]);

  useEffect(() => {
    if (authLoading || !isOwner) return;

    getAccessToken()
      .then(setPartnerAccessToken)
      .catch(() => setPartnerAccessToken(''));
  }, [authLoading, isOwner]);

  /* -------------------------------------------------------
     LOAD ADMIN PERMISSIONS
  ------------------------------------------------------- */

  const loadPermissions = useCallback(async adminId => {
    const requestId = ++permissionRequestId.current;

    if (!adminId) {
      setSelectedPermissions([]);
      setSavedPermissions([]);
      setPermissionsLoading(false);
      return;
    }

    setPermissionsLoading(true);

    try {
      const result = await apiRequest(
        `/api/admin/users/${encodeURIComponent(adminId)}/permissions`
      );

      if (requestId !== permissionRequestId.current) return;

      const permissions = getPermissionArray(result);

      setSelectedPermissions(permissions);
      setSavedPermissions(permissions);
    } catch (err) {
      if (requestId !== permissionRequestId.current) return;

      setSelectedPermissions([]);
      setSavedPermissions([]);

      notifyError(err.message);
    } finally {
      if (requestId === permissionRequestId.current) {
        setPermissionsLoading(false);
      }
    }
  }, [notifyError]);

  useEffect(() => {
    if (!isOwner || !selectedAdminId) {
      setSelectedPermissions([]);
      setSavedPermissions([]);
      return;
    }

    loadPermissions(selectedAdminId);
  }, [
    isOwner,
    selectedAdminId,
    loadPermissions,
  ]);

  const permissionsChanged =
    selectedPermissions.length !== savedPermissions.length ||
    selectedPermissions.some(
      permission => !savedPermissions.includes(permission)
    );

  const togglePermission = key => {
    setSelectedPermissions(current =>
      current.includes(key)
        ? current.filter(item => item !== key)
        : [...current, key]
    );
  };

  const togglePermissionGroup = group => {
    const keys = group.permissions.map(
      item => item.key
    );

    const allSelected = keys.every(
      key => selectedPermissions.includes(key)
    );

    setSelectedPermissions(current =>
      allSelected
        ? current.filter(key => !keys.includes(key))
        : [...new Set([...current, ...keys])]
    );
  };

  const savePermissions = async () => {
    if (!selectedAdminId || !selectedAdmin) return;

    if (
      selectedAdmin.role === 'owner' ||
      selectedAdmin.status !== 'approved'
    ) {
      notifyError(
        'Only approved non-owner administrators can receive permissions.'
      );

      return;
    }

    setSaving(true);

    try {
      await apiRequest(
        `/api/admin/users/${encodeURIComponent(selectedAdminId)}/permissions`,
        {
          method: 'PUT',
          body: JSON.stringify({
            permissions: selectedPermissions,
          }),
        }
      );

      setSavedPermissions([...selectedPermissions]);

      notifySuccess(
        'Administrator permissions saved successfully.'
      );
    } catch (err) {
      notifyError(err.message);
    } finally {
      setSaving(false);
    }
  };

  /* -------------------------------------------------------
     INVITE ADMINISTRATOR
  ------------------------------------------------------- */

  const inviteAdministrator = async event => {
    event.preventDefault();

    const email = inviteEmail.trim().toLowerCase();

    if (!email) {
      notifyError('Please enter an email address.');
      return;
    }

    if (!['admin', 'editor'].includes(inviteRole)) {
      notifyError('Select a valid administrator role.');
      return;
    }

    setSaving(true);

    try {
      await apiRequest(
        '/api/admin/invitations',
        {
          method: 'POST',
          body: JSON.stringify({
            email,
            role: inviteRole,
          }),
        }
      );

      setInviteEmail('');
      setInviteRole('editor');

      notifySuccess(
        `Invitation submitted for ${email}.`
      );

      await loadAdministrators();
    } catch (err) {
      notifyError(err.message);
    } finally {
      setSaving(false);
    }
  };

  /* -------------------------------------------------------
     APPROVE / REJECT ADMINISTRATOR
  ------------------------------------------------------- */

  const updateApproval = async (adminId, action) => {
    if (!isOwner || !adminId) return;

    if (!['approve', 'reject'].includes(action)) return;

    setProcessingAdminId(String(adminId));

    try {
      await apiRequest(
        `/api/admin/${encodeURIComponent(adminId)}/${action}`,
        {
          method: 'PATCH',
          body: action === 'approve'
            ? JSON.stringify({ role: 'editor' })
            : JSON.stringify({}),
        }
      );

      notifySuccess(
        `Administrator ${action === 'approve' ? 'approved' : 'rejected'} successfully.`
      );

      await loadAdministrators();
    } catch (err) {
      notifyError(err.message);
    } finally {
      setProcessingAdminId('');
    }
  };

  /* -------------------------------------------------------
     ACCESS CONTROL
  ------------------------------------------------------- */

  if (authLoading) {
    return null;
  }

  if (!isOwner) {
    return (
      <main className="super-admin-page">
        <section className="sa-access-denied">
          <Shield size={36} />

          <h2>Super Admin access required</h2>

          <p>
            This area is restricted to the approved system owner.
          </p>
        </section>
      </main>
    );
  }

  const activeModule = MODULES.find(
    item => item.id === activeTab
  );

  const today = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  /* =======================================================
     DASHBOARD UI
  ======================================================= */

  return (
    <main className="super-admin-page">

      {/* SIDEBAR */}

      <aside className="sa-sidebar">

        <div className="sa-brand">
          <div className="sa-brand-mark">
            <ShieldCheck size={24} />
          </div>

          <div>
            <strong>ALKEBULAN</strong>
            <small>Owner Control Centre</small>
          </div>
        </div>

        <div className="sa-owner-profile">
          <div className="sa-owner-avatar">
            {displayName(admin).charAt(0).toUpperCase()}
          </div>

          <div>
            <strong>{displayName(admin)}</strong>
            <small>System Owner</small>
          </div>

          <span className="sa-owner-indicator" />
        </div>

        <nav className="sa-navigation">

          {MODULE_GROUPS.map(group => (
            <div className="sa-nav-group" key={group.label}>

              <span className="sa-nav-label">
                {group.label}
              </span>

              {group.ids.map(id => {
                const module = MODULES.find(
                  item => item.id === id
                );

                if (!module) return null;

                const Icon = module.icon;

                return (
                  <button
                    key={module.id}
                    type="button"
                    className={`sa-nav-item ${
                      activeTab === module.id ? 'active' : ''
                    }`}
                    onClick={() => {
                      setActiveTab(module.id);
                      setError('');
                      setNotice('');
                      setSearch('');
                    }}
                  >
                    <Icon size={18} />

                    <span>{module.label}</span>

                    {activeTab === module.id && (
                      <span className="sa-nav-active-indicator" />
                    )}
                  </button>
                );
              })}

            </div>
          ))}

        </nav>

        <div className="sa-sidebar-footer">
          <div className="sa-secure-label">
            <ShieldCheck size={16} />
            Secure owner session
          </div>

          <small>Alkebulan Administration</small>
        </div>

      </aside>

      {/* MAIN AREA */}

      <div className="sa-main">

        {/* HEADER */}

        <header className="sa-header">

          <div className="sa-header-title">
            <span>
              CONTROL CENTRE / {activeModule?.label}
            </span>

            <h1>{activeModule?.label || 'Dashboard'}</h1>

            <p>{today}</p>
          </div>

          <div className="sa-header-actions">

            <div className={`sa-connection ${
              backendHealth ? 'connected' : 'disconnected'
            }`}>
              <span />
              {backendHealth
                ? 'Backend online'
                : 'Backend unavailable'}
            </div>

            <button
              type="button"
              className="sa-icon-button"
              onClick={refreshAll}
              disabled={loading}
              title="Refresh dashboard"
            >
              <RefreshCw
                size={18}
                className={loading ? 'sa-spin' : ''}
              />
            </button>

          </div>

        </header>

        {/* FEEDBACK */}

        {error && (
          <div className="sa-alert sa-alert-error">
            <X size={17} />

            <span>{error}</span>

            <button
              onClick={() => setError('')}
              type="button"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {notice && (
          <div className="sa-alert sa-alert-success">
            <Check size={17} />

            <span>{notice}</span>

            <button
              onClick={() => setNotice('')}
              type="button"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* OVERVIEW */}

        {activeTab === 'overview' && (
          <section className="sa-content">

            <div className="sa-welcome-panel">

              <div>
                <span className="sa-eyebrow">
                  SYSTEM OVERVIEW
                </span>

                <h2>Welcome to your control centre.</h2>

                <p>
                  Monitor administrators, website operations,
                  communications and system activity from one place.
                </p>

                <button
                  type="button"
                  className="sa-primary-button"
                  onClick={() => setActiveTab('administrators')}
                >
                  Manage administrators
                  <ArrowUpRight size={16} />
                </button>
              </div>

              <div className="sa-welcome-art">
                <ShieldCheck size={88} />
              </div>

            </div>

            <SectionTitle
              title="Platform overview"
              description="Current records retrieved from your connected backend."
            />

            <div className="sa-stat-grid">

              <StatCard
                icon={Users}
                label="Total administrators"
                value={stats.total}
                tone="blue"
              />

              <StatCard
                icon={Clock3}
                label="Pending approval"
                value={stats.pending}
                tone="orange"
              />

              <StatCard
                icon={UserCheck}
                label="Approved administrators"
                value={stats.approved}
                tone="green"
              />

              <StatCard
                icon={UserX}
                label="Rejected administrators"
                value={stats.rejected}
                tone="red"
              />

              <StatCard
                icon={Users}
                label="Team members"
                value={stats.team}
              />

              <StatCard
                icon={Globe}
                label="Strategic partners"
                value={stats.partners}
                tone="blue"
              />

              <StatCard
                icon={Mail}
                label="Newsletter subscribers"
                value={stats.subscribers}
                tone="blue"
              />

              <StatCard
                icon={Megaphone}
                label="Newsletter campaigns"
                value={stats.campaigns}
              />

              <StatCard
                icon={Check}
                label="Published / sent campaigns"
                value={stats.publishedCampaigns}
                tone="green"
              />

            </div>

            <SectionTitle
              title="Quick actions"
              description="Shortcuts to frequently used administration tools."
            />

            <div className="sa-quick-grid">

              <QuickAction
                icon={UserPlus}
                title="Invite administrator"
                description="Add a new administrator."
                onClick={() => setActiveTab('administrators')}
              />

              <QuickAction
                icon={KeyRound}
                title="Manage privileges"
                description="Control administrator access."
                onClick={() => setActiveTab('permissions')}
              />

              <QuickAction
                icon={Megaphone}
                title="Newsletter"
                description="Review subscribers and campaigns."
                onClick={() => setActiveTab('newsletter')}
              />

              <QuickAction
                icon={Users}
                title="Team members"
                description="Review team records."
                onClick={() => setActiveTab('team')}
              />

              <QuickAction
                icon={Globe}
                title="Strategic partners"
                description="Manage partner organisations and publication settings."
                onClick={() => setActiveTab('partners')}
              />

            </div>

            <div className="sa-bottom-grid">

              <div className="sa-panel">
                <PanelTitle
                  title="System health"
                  subtitle="Connection status"
                />

                <HealthRow
                  icon={Server}
                  label="Backend API"
                  value={backendHealth ? 'Connected' : 'Unavailable'}
                  online={Boolean(backendHealth)}
                />

                <HealthRow
                  icon={Database}
                  label="Database"
                  value={String(databaseHealth)}
                  online={Boolean(backendHealth)}
                />

                <button
                  type="button"
                  className="sa-outline-button sa-full-button"
                  onClick={loadHealth}
                >
                  <RefreshCw size={15} />
                  Check system health
                </button>
              </div>

              <div className="sa-panel">
                <PanelTitle
                  title="Administrator summary"
                  subtitle="Current administrator status"
                />

                <SummaryRow
                  label="Approved"
                  value={stats.approved}
                  tone="green"
                />

                <SummaryRow
                  label="Pending"
                  value={stats.pending}
                  tone="orange"
                />

                <SummaryRow
                  label="Rejected"
                  value={stats.rejected}
                  tone="red"
                />

                <SummaryRow
                  label="Total"
                  value={stats.total}
                  tone="blue"
                />
              </div>

            </div>

          </section>
        )}

        {/* ADMINISTRATORS */}

        {activeTab === 'administrators' && (
          <section className="sa-content">

            <SectionTitle
              title="Administrator management"
              description="Invite, review, approve and manage administrator accounts."
            />

            <div className="sa-stat-grid sa-stat-grid-small">

              <StatCard
                icon={Users}
                label="Total"
                value={stats.total}
              />

              <StatCard
                icon={Clock3}
                label="Pending"
                value={stats.pending}
                tone="orange"
              />

              <StatCard
                icon={UserCheck}
                label="Approved"
                value={stats.approved}
                tone="green"
              />

              <StatCard
                icon={UserX}
                label="Rejected"
                value={stats.rejected}
                tone="red"
              />

            </div>

            <div className="sa-panel sa-invite-panel">

              <PanelTitle
                title="Invite an administrator"
                subtitle="Send an invitation using the administrator email and role."
              />

              <form
                className="sa-invite-form"
                onSubmit={inviteAdministrator}
              >

                <div className="sa-form-field">
                  <label htmlFor="sa-invite-email">
                    Email address
                  </label>

                  <input
                    id="sa-invite-email"
                    type="email"
                    value={inviteEmail}
                    onChange={event =>
                      setInviteEmail(event.target.value)
                    }
                    placeholder="administrator@example.com"
                    required
                  />
                </div>

                <div className="sa-form-field">
                  <label htmlFor="sa-invite-role">
                    Administrator role
                  </label>

                  <select
                    id="sa-invite-role"
                    value={inviteRole}
                    onChange={event =>
                      setInviteRole(event.target.value)
                    }
                  >
                    <option value="editor">Editor</option>
                    <option value="admin">Administrator</option>
                  </select>
                </div>

                <button
                  type="submit"
                  className="sa-primary-button"
                  disabled={saving}
                >
                  {saving
                    ? <Loader2 size={16} className="sa-spin" />
                    : <Plus size={16} />}

                  Send invitation
                </button>

              </form>

            </div>

            <div className="sa-panel">

              <div className="sa-table-heading">
                <PanelTitle
                  title="Administrator accounts"
                  subtitle={`${filteredAdmins.length} accounts displayed`}
                />

                <SearchBox
                  value={search}
                  onChange={setSearch}
                />
              </div>

              {loading ? (
                <Loading />
              ) : filteredAdmins.length === 0 ? (
                <EmptyState text="No administrator records found." />
              ) : (
                <div className="sa-table-wrap">
                  <table className="sa-table">
                    <thead>
                      <tr>
                        <th>Administrator</th>
                        <th>Role</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredAdmins.map(item => {
                        const id = getAdminId(item);
                        const status = item.status || 'unknown';

                        const processing =
                          processingAdminId === String(id);

                        return (
                          <tr key={id || item.email}>
                            <td>
                              <div className="sa-table-person">
                                <Avatar name={displayName(item)} />

                                <div>
                                  <strong>{displayName(item)}</strong>
                                  <small>
                                    {item.email || 'No email'}
                                  </small>
                                </div>
                              </div>
                            </td>

                            <td>
                              <span className={`sa-role-pill ${
                                item.role === 'owner' ? 'owner' : ''
                              }`}>
                                {item.role || 'admin'}
                              </span>
                            </td>

                            <td>
                              <StatusBadge status={status} />
                            </td>

                            <td>
                              {item.role !== 'owner' &&
                              status === 'pending' ? (
                                <div className="sa-row-actions">

                                  <button
                                    type="button"
                                    className="sa-approve-button"
                                    disabled={processing}
                                    onClick={() =>
                                      updateApproval(id, 'approve')
                                    }
                                  >
                                    <Check size={14} />
                                    Approve
                                  </button>

                                  <button
                                    type="button"
                                    className="sa-reject-button"
                                    disabled={processing}
                                    onClick={() =>
                                      updateApproval(id, 'reject')
                                    }
                                  >
                                    <X size={14} />
                                    Reject
                                  </button>

                                </div>
                              ) : item.role !== 'owner' ? (
                                <button
                                  type="button"
                                  className="sa-small-button"
                                  disabled={status !== 'approved'}
                                  onClick={() => {
                                    setSelectedAdminId(String(id));
                                    setActiveTab('permissions');
                                  }}
                                >
                                  <KeyRound size={14} />
                                  Permissions
                                </button>
                              ) : (
                                <span className="sa-owner-label">
                                  System owner
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

            </div>

          </section>
        )}

        {/* PRIVILEGE MANAGEMENT */}

        {activeTab === 'permissions' && (
          <section className="sa-content sa-privilege-page">

            <div className="sa-privilege-page-heading">

              <div className="sa-privilege-title-icon">
                <ShieldCheck size={31} />
              </div>

              <div className="sa-privilege-title-copy">
                <h2>Privilege</h2>

                <p>
                  Manage administrator roles, permissions, and access
                  control across the platform.
                </p>
              </div>

              <button
                type="button"
                className="sa-create-role-button"
                disabled
                title="Role creation requires a dedicated backend role-management endpoint."
              >
                <Plus size={18} />
                Create Role
              </button>

            </div>

            <div
              className="sa-privilege-tabs"
              role="tablist"
              aria-label="Privilege sections"
            >
              <button
                type="button"
                className="active"
                role="tab"
                aria-selected="true"
              >
                <BarChart3 size={18} />
                Overview
              </button>

              <button
                type="button"
                role="tab"
                aria-selected="false"
                onClick={() =>
                  setNotice(
                    'Role definitions are currently managed by the existing administrator account system.'
                  )
                }
              >
                <Shield size={18} />
                Roles
              </button>

              <button
                type="button"
                role="tab"
                aria-selected="false"
              >
                <KeyRound size={18} />
                Permissions
              </button>

              <button
                type="button"
                role="tab"
                aria-selected="false"
              >
                <LayoutDashboard size={18} />
                Access Matrix
              </button>

              <button
                type="button"
                role="tab"
                aria-selected="false"
                onClick={() =>
                  setNotice(
                    'Custom access policies are not yet exposed by the backend.'
                  )
                }
              >
                <FileText size={18} />
                Policies
              </button>
            </div>

            <div className="sa-privilege-kpis">

              <article className="sa-privilege-kpi">
                <span className="sa-kpi-icon purple">
                  <Users size={25} />
                </span>

                <div>
                  <strong>
                    {new Set(
                      admins.map(item => item.role).filter(Boolean)
                    ).size}
                  </strong>

                  <small>
                    Administrator roles
                    <ChevronDown size={14} />
                  </small>
                </div>
              </article>

              <article className="sa-privilege-kpi">
                <span className="sa-kpi-icon orange">
                  <KeyRound size={25} />
                </span>

                <div>
                  <strong>{ALL_PERMISSIONS.length}</strong>

                  <small>
                    Supported permissions
                    <ChevronDown size={14} />
                  </small>
                </div>
              </article>

              <article className="sa-privilege-kpi">
                <span className="sa-kpi-icon green">
                  <ShieldCheck size={25} />
                </span>

                <div>
                  <strong>{manageableAdmins.length}</strong>

                  <small>
                    Approved administrators
                    <ChevronDown size={14} />
                  </small>
                </div>
              </article>

              <article className="sa-privilege-kpi">
                <span className="sa-kpi-icon violet">
                  <LayoutDashboard size={25} />
                </span>

                <div>
                  <strong>{PERMISSION_GROUPS.length}</strong>

                  <small>
                    Protected modules
                    <ChevronDown size={14} />
                  </small>
                </div>
              </article>

            </div>

            <div className="sa-privilege-workspace">

              {/* ROLE PANEL */}

              <aside className="sa-role-panel">

                <div className="sa-role-panel-heading">
                  <h3>Roles & administrators</h3>

                  <p>
                    Select an administrator to view or edit their privileges.
                  </p>
                </div>

                <div className="sa-role-search">
                  <Search size={16} />

                  <input
                    aria-label="Search administrators"
                    value={search}
                    onChange={event => setSearch(event.target.value)}
                    placeholder="Search roles..."
                  />
                </div>

                <div className="sa-role-list">

                  {manageableAdmins
                    .filter(item =>
                      `${displayName(item)} ${item.role || ''} ${item.email || ''}`
                        .toLowerCase()
                        .includes(search.toLowerCase())
                    )
                    .map(item => {
                      const id = String(getAdminId(item));

                      const active =
                        id === String(selectedAdminId);

                      return (
                        <button
                          type="button"
                          key={id}
                          className={`sa-role-list-item ${
                            active ? 'active' : ''
                          }`}
                          onClick={() => setSelectedAdminId(id)}
                        >
                          <span className="sa-role-avatar">
                            <Users size={20} />
                          </span>

                          <span className="sa-role-item-copy">
                            <strong>{displayName(item)}</strong>

                            <small>
                              {item.role || 'Administrator'} · {item.email || 'No email'}
                            </small>
                          </span>
                        </button>
                      );
                    })}

                  {!manageableAdmins.length && (
                    <EmptyState text="No approved administrators available." />
                  )}

                </div>

                <div className="sa-role-panel-footer">
                  <ShieldCheck size={15} />
                  Changes apply to the selected administrator
                </div>

              </aside>

              {/* PERMISSION MATRIX */}

              <section className="sa-matrix-panel">

                <div className="sa-matrix-profile">

                  <div className="sa-matrix-profile-icon">
                    <Shield size={27} />
                  </div>

                  <div className="sa-matrix-profile-copy">

                    <div className="sa-matrix-name-line">
                      <h3>
                        {selectedAdmin
                          ? displayName(selectedAdmin)
                          : 'Select an administrator'}
                      </h3>

                      {selectedAdmin && (
                        <span className="sa-system-role-pill">
                          {selectedAdmin.role || 'Administrator'}
                        </span>
                      )}
                    </div>

                    <p>
                      {selectedAdmin
                        ? selectedAdmin.email || 'Administrator account'
                        : 'Choose an approved administrator from the roles panel.'}
                    </p>

                  </div>

                  <div className="sa-matrix-profile-actions">
                    <span className={`sa-save-state ${
                      permissionsChanged ? 'pending' : ''
                    }`}>
                      {permissionsChanged
                        ? 'Unsaved changes'
                        : 'Access settings'}
                    </span>
                  </div>

                </div>

                <div className="sa-matrix-tabs">
                  <span className="active">
                    <KeyRound size={17} />
                    Permissions
                  </span>

                  <span>
                    <Activity size={17} />
                    Role details
                  </span>

                  <span>
                    <Users size={17} />
                    Assigned users ({selectedAdmin ? 1 : 0})
                  </span>

                  <span>
                    <Clock3 size={17} />
                    Access logs
                  </span>
                </div>

                {!selectedAdminId ? (
                  <div className="sa-matrix-empty">
                    <EmptyState text="Select an approved administrator to manage permissions." />
                  </div>
                ) : permissionsLoading ? (
                  <Loading />
                ) : !selectedAdmin ? (
                  <div className="sa-matrix-empty">
                    <EmptyState text="Administrator not found." />
                  </div>
                ) : (
                  <>

                    <div className="sa-matrix-toolbar">

                      <div>
                        <h3>Module permissions</h3>

                        <p>
                          Toggle the access level allowed for each module and feature.
                        </p>
                      </div>

                      <div className="sa-matrix-actions">

                        <button
                          type="button"
                          onClick={() =>
                            setSelectedPermissions([...ALL_PERMISSIONS])
                          }
                        >
                          <Check size={15} />
                          Allow all
                        </button>

                        <button
                          type="button"
                          onClick={() => setSelectedPermissions([])}
                        >
                          <X size={15} />
                          Deny all
                        </button>

                        <button
                          type="button"
                          disabled={!permissionsChanged || saving}
                          onClick={() => {
                            setSelectedPermissions([...savedPermissions]);
                            setError('');
                            setNotice('Unsaved changes discarded.');
                          }}
                        >
                          <RefreshCw size={15} />
                          Reset
                        </button>

                      </div>

                    </div>

                    {/* UPDATED PERMISSION MATRIX */}

                    <div className="sa-matrix-scroll">

                      <table className="sa-permission-matrix">

                        <thead>
                          <tr>
                            <th className="sa-matrix-module-col">
                              Module / feature
                            </th>

                            <th>
                              <Eye size={15} />
                              View
                            </th>

                            <th>
                              <Plus size={16} />
                              Create
                            </th>

                            <th>
                              <FileText size={15} />
                              Edit
                            </th>

                            <th>
                              <Trash2 size={15} />
                              Delete
                            </th>

                            <th>
                              <Settings size={15} />
                              Manage
                            </th>

                            <th className="sa-publish-column">
                              <Send size={15} />
                              Publish / Send
                            </th>
                          </tr>
                        </thead>

                        <tbody>

                          {PERMISSION_GROUPS.map(group => {
                            const GroupIcon = group.icon;

                            const viewKey = group.permissions.find(
                              item => item.key.endsWith('.view')
                            )?.key;

                            const manageKey = group.permissions.find(
                              item => item.key.endsWith('.manage')
                            )?.key;

                            const deleteKey = group.permissions.find(
                              item => item.key.endsWith('.delete')
                            )?.key;

                            const publishKey = group.permissions.find(
                              item => item.key.endsWith('.publish')
                            )?.key;

                            const toggleCell = (key, label) => {
                              if (!key) {
                                return (
                                  <span
                                    className="sa-matrix-unavailable"
                                    title={`${label} permission is not supported by the current backend.`}
                                  >
                                    —
                                  </span>
                                );
                              }

                              return (
                                <label
                                  className="sa-matrix-switch"
                                  title={`${
                                    selectedPermissions.includes(key)
                                      ? 'Revoke'
                                      : 'Grant'
                                  } ${label}`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={selectedPermissions.includes(key)}
                                    onChange={() => togglePermission(key)}
                                  />

                                  <span />
                                </label>
                              );
                            };

                            return (
                              <tr key={group.title}>

                                <td>
                                  <div className="sa-matrix-module">

                                    <span>
                                      <GroupIcon size={20} />
                                    </span>

                                    <div>
                                      <strong>{group.title}</strong>
                                      <small>{group.description}</small>
                                    </div>

                                  </div>
                                </td>

                                <td>
                                  {toggleCell(
                                    viewKey,
                                    `${group.title} view`
                                  )}
                                </td>

                                <td>
                                  <span
                                    className="sa-matrix-unavailable"
                                    title="Create permission is not supported by the current backend."
                                  >
                                    —
                                  </span>
                                </td>

                                <td>
                                  <span
                                    className="sa-matrix-unavailable"
                                    title="Edit permission is not supported by the current backend."
                                  >
                                    —
                                  </span>
                                </td>

                                <td>
                                  {toggleCell(
                                    deleteKey,
                                    `${group.title} delete`
                                  )}
                                </td>

                                <td>
                                  {toggleCell(
                                    manageKey,
                                    `${group.title} manage`
                                  )}
                                </td>

                                <td className="sa-publish-column">
                                  {toggleCell(
                                    publishKey,
                                    `${group.title} publish and send`
                                  )}
                                </td>

                              </tr>
                            );
                          })}

                        </tbody>

                      </table>

                    </div>

                    <div className="sa-matrix-footnote">
                      <Lock size={14} />

                      Create and Edit remain disabled until separate
                      permissions are supported by the backend.
                      Publish / Send is available for modules with
                      an explicitly supported publishing permission.
                    </div>

                    <div className="sa-matrix-footer">

                      <div>
                        <strong>
                          {selectedPermissions.length} of {ALL_PERMISSIONS.length} permissions granted
                        </strong>

                        <small>
                          {permissionsChanged
                            ? 'Review and save your changes.'
                            : 'Permissions are currently up to date.'}
                        </small>
                      </div>

                      <div className="sa-matrix-footer-actions">

                        <button
                          type="button"
                          className="sa-matrix-cancel"
                          disabled={!permissionsChanged || saving}
                          onClick={() => {
                            setSelectedPermissions([...savedPermissions]);
                            setError('');
                            setNotice('Unsaved changes discarded.');
                          }}
                        >
                          Cancel
                        </button>

                        <button
                          type="button"
                          className="sa-matrix-save"
                          disabled={!permissionsChanged || saving}
                          onClick={savePermissions}
                        >
                          {saving
                            ? <Loader2 size={16} className="sa-spin" />
                            : <Check size={16} />}

                          Save permissions
                        </button>

                      </div>

                    </div>

                  </>
                )}

              </section>

            </div>

          </section>
        )}

        {/* TEAM */}

        {activeTab === 'team' && (
          <section className="sa-content">

            <SectionTitle
              title="Team management"
              description="Team records retrieved from your existing team API."
            />

            <div className="sa-panel">

              <div className="sa-table-heading">

                <PanelTitle
                  title="Team members"
                  subtitle={`${filteredTeam.length} records`}
                />

                <SearchBox
                  value={search}
                  onChange={setSearch}
                />

              </div>

              {filteredTeam.length ? (
                <RecordList records={filteredTeam} />
              ) : (
                <EmptyState text="No team records found." />
              )}

            </div>

          </section>
        )}

        {/* STRATEGIC PARTNERS */}

        {activeTab === 'partners' && (
          <section className="sa-content">

            <SectionTitle
              title="Strategic Partners"
              description="Manage partner organisations, profiles, logos, publication settings and strategic alliance information."
            />

            <div className="sa-stat-grid sa-stat-grid-small">

              <StatCard
                icon={Globe}
                label="Total partners"
                value={stats.partners}
                tone="blue"
              />

              <StatCard
                icon={Eye}
                label="Published"
                value={stats.publishedPartners}
                tone="green"
              />

              <StatCard
                icon={Clock3}
                label="Unpublished"
                value={stats.partners - stats.publishedPartners}
                tone="orange"
              />

            </div>

            <div className="sa-panel sa-partners-panel">

              <div className="sa-table-heading">

                <PanelTitle
                  title="Partner organisations"
                  subtitle="Create, edit, publish and manage strategic partner profiles."
                />

                <SearchBox
                  value={search}
                  onChange={setSearch}
                />

              </div>

              <div className="sa-partner-management-shell">

                <PartnerManagement
                  accessToken={partnerAccessToken}
                  apiUrl={API_URL}
                  canManage={Boolean(isOwner)}
                  canView={Boolean(isOwner)}
                />

              </div>

            </div>

            <div className="sa-information-note">
              <ShieldCheck size={19} />

              <p>
                Strategic partner records are managed through the
                protected partner API. Published records can be
                consumed by the public website while unpublished
                records remain available only inside administration.
              </p>
            </div>

          </section>
        )}

        {/* NEWSLETTER */}

        {activeTab === 'newsletter' && (
          <section className="sa-content">

            <SectionTitle
              title="Newsletter management"
              description="Review subscribers and campaigns from your newsletter backend."
            />

            <div className="sa-stat-grid sa-stat-grid-small">

              <StatCard
                icon={Mail}
                label="Subscribers"
                value={stats.subscribers}
                tone="blue"
              />

              <StatCard
                icon={Megaphone}
                label="Campaigns"
                value={stats.campaigns}
              />

              <StatCard
                icon={Check}
                label="Published / sent"
                value={stats.publishedCampaigns}
                tone="green"
              />

            </div>

            <div className="sa-panel">

              <div className="sa-table-heading">

                <PanelTitle
                  title="Subscribers"
                  subtitle="Newsletter subscriber records"
                />

                <SearchBox
                  value={search}
                  onChange={setSearch}
                />

              </div>

              {filteredSubscribers.length ? (
                <RecordList records={filteredSubscribers} />
              ) : (
                <EmptyState text="No newsletter subscribers found." />
              )}

            </div>

            <div className="sa-panel">

              <PanelTitle
                title="Campaigns"
                subtitle="Existing newsletter campaigns"
              />

              {filteredCampaigns.length ? (
                <RecordList records={filteredCampaigns} />
              ) : (
                <EmptyState text="No newsletter campaigns found." />
              )}

            </div>

            <div className="sa-information-note">
              <ShieldCheck size={19} />

              <p>
                Campaign creation, publishing and sending must continue
                through your protected newsletter API routes. This
                dashboard view does not bypass campaign permissions.
              </p>
            </div>

          </section>
        )}

        {/* DATABASE */}

        {activeTab === 'database' && (
          <section className="sa-content">

            <SectionTitle
              title="Database and backups"
              description="Connection information from the backend health endpoint."
            />

            <div className="sa-panel">

              <PanelTitle
                title="System connections"
                subtitle="Current connection checks"
              />

              <HealthRow
                icon={Server}
                label="Backend API"
                value={backendHealth ? 'Connected' : 'Unavailable'}
                online={Boolean(backendHealth)}
              />

              <HealthRow
                icon={Database}
                label="Database"
                value={String(databaseHealth)}
                online={Boolean(backendHealth)}
              />

              <button
                type="button"
                className="sa-primary-button"
                onClick={loadHealth}
              >
                <RefreshCw size={16} />
                Check connection
              </button>

            </div>

            <UnavailableFeature
              icon={HardDrive}
              title="Database backups"
              description="Backup creation, backup history and restoration require dedicated secure backend functionality. No backup action is simulated here."
            />

          </section>
        )}

        {/* OTHER MODULES */}

        {MODULE_DETAILS[activeTab] && (
          <ModuleWorkspace
            module={activeModule}
            config={MODULE_DETAILS[activeTab]}
          />
        )}

      </div>

    </main>
  );
}

/* =========================================================
   REUSABLE COMPONENTS
========================================================= */

function SectionTitle({ title, description }) {
  return (
    <div className="sa-section-title">
      <div>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
    </div>
  );
}

function PanelTitle({ title, subtitle }) {
  return (
    <div className="sa-panel-title">
      <div>
        <h3>{title}</h3>
        {subtitle && <p>{subtitle}</p>}
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  tone = 'gold',
}) {
  return (
    <article className={`sa-stat-card tone-${tone}`}>

      <div className="sa-stat-icon">
        <Icon size={20} />
      </div>

      <span>{label}</span>

      <strong>{value ?? '—'}</strong>

    </article>
  );
}

function QuickAction({
  icon: Icon,
  title,
  description,
  onClick,
}) {
  return (
    <button
      type="button"
      className="sa-quick-action"
      onClick={onClick}
    >
      <span className="sa-quick-icon">
        <Icon size={20} />
      </span>

      <span>
        <strong>{title}</strong>
        <small>{description}</small>
      </span>

      <ArrowUpRight size={17} />
    </button>
  );
}

function HealthRow({
  icon: Icon,
  label,
  value,
  online,
}) {
  return (
    <div className="sa-health-row">

      <span className="sa-health-icon">
        <Icon size={19} />
      </span>

      <span className="sa-health-label">
        {label}
      </span>

      <strong>{value}</strong>

      <span className={`sa-health-dot ${
        online ? 'online' : ''
      }`} />

    </div>
  );
}

function SummaryRow({ label, value, tone }) {
  return (
    <div className="sa-summary-row">

      <span>
        <i className={`sa-summary-dot ${tone}`} />
        {label}
      </span>

      <strong>{value}</strong>

    </div>
  );
}

function Avatar({ name }) {
  return (
    <div className="sa-avatar">
      {String(name || '?').charAt(0).toUpperCase()}
    </div>
  );
}

function StatusBadge({ status }) {
  const value = String(status || 'unknown').toLowerCase();

  return (
    <span className={`sa-status-badge ${value}`}>
      {value.replace(/_/g, ' ')}
    </span>
  );
}

function SearchBox({ value, onChange }) {
  return (
    <div className="sa-search">

      <Search size={16} />

      <input
        value={value}
        onChange={event => onChange(event.target.value)}
        placeholder="Search records..."
      />

      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
        >
          <X size={15} />
        </button>
      )}

    </div>
  );
}

function RecordList({ records }) {
  return (
    <div className="sa-record-list">

      {records.map((record, index) => {
        const id =
          record.id ||
          record.email ||
          index;

        const name =
          record.full_name ||
          record.name ||
          record.title ||
          record.email ||
          `Record ${index + 1}`;

        const secondary =
          record.email ||
          record.position ||
          record.category ||
          record.status ||
          'Record retrieved from backend';

        return (
          <article className="sa-record-row" key={id}>

            <Avatar name={name} />

            <div className="sa-record-identity">
              <strong>{name}</strong>
              <small>{secondary}</small>
            </div>

            {record.status && (
              <StatusBadge status={record.status} />
            )}

          </article>
        );
      })}

    </div>
  );
}

function ModuleWorkspace({ module, config }) {
  const Icon = config.icon || module?.icon || HardDrive;

  return (
    <section className="sa-content">

      <div className="sa-module-hero">

        <div className="sa-module-hero-icon">
          <Icon size={27} />
        </div>

        <div className="sa-module-hero-copy">
          <span>SUPER ADMIN MODULE</span>

          <h2>{module?.label}</h2>

          <p>{config.summary}</p>
        </div>

        <span className="sa-module-status">
          Backend integration required
        </span>

      </div>

      <div className="sa-module-layout">

        <div className="sa-panel">

          <PanelTitle
            title="Module privileges"
            subtitle="Intended access responsibilities"
          />

          <div className="sa-module-list">

            {config.privileges.map((privilege, index) => (
              <div
                className="sa-module-list-item"
                key={privilege}
              >
                <span>{index + 1}</span>
                <strong>{privilege}</strong>
              </div>
            ))}

          </div>

        </div>

        <div className="sa-panel">

          <PanelTitle
            title="Workspace capabilities"
            subtitle="Tools planned for this module"
          />

          <div className="sa-capability-grid">

            {config.tools.map((tool, index) => (
              <div
                className="sa-capability-card"
                key={tool}
              >
                <span>
                  {String(index + 1).padStart(2, '0')}
                </span>

                <strong>{tool}</strong>
              </div>
            ))}

          </div>

        </div>

      </div>

      <div className="sa-information-note">

        <HardDrive size={20} />

        <p>
          This module interface is prepared, but its management
          operations are not connected to backend routes yet.
          Create authenticated API routes, database operations
          and permission checks before enabling real actions.
        </p>

      </div>

    </section>
  );
}

function UnavailableFeature({
  title,
  description,
  icon: Icon = Database,
}) {
  return (
    <div className="sa-panel sa-unavailable">

      <Icon size={28} />

      <span>Not connected yet</span>

      <h3>{title}</h3>

      <p>{description}</p>

    </div>
  );
}

function Loading() {
  return (
    <div className="sa-loading">

      <Loader2 size={23} className="sa-spin" />

      <span>Loading dashboard data...</span>

    </div>
  );
}

function EmptyState({ text }) {
  return (
    <div className="sa-empty">

      <Database size={24} />

      <p>{text}</p>

    </div>
  );
}
