import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import {
  Activity,
  ArrowUpRight,
  BarChart3,
  Check,
  ChevronDown,
  Clock3,
  Database,
  FileText,
  Globe,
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
  Server,
  Settings,
  Shield,
  ShieldCheck,
  Users,
  UserCheck,
  UserPlus,
  UserX,
  BriefcaseBusiness,
  X,
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import { supabase } from '../../lib/supabase';

import './SuperAdminDashboard.css';

// ==================================================
// CONFIGURATION
// ==================================================

const API_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:5000'
).replace(/\/$/, '');

const MODULES = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'administrators', label: 'Administrators', icon: Users },
  { id: 'permissions', label: 'Roles & Permissions', icon: KeyRound },
  { id: 'content', label: 'Website Content', icon: Globe },
  { id: 'services', label: 'Services', icon: BriefcaseBusiness },
  { id: 'portfolio', label: 'Portfolio', icon: FileText },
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

// Sidebar grouping (presentation only)
const MODULE_GROUPS = [
  { label: 'Control', ids: ['overview', 'administrators', 'permissions'] },
  { label: 'Website', ids: ['content', 'services', 'portfolio', 'team', 'media'] },
  { label: 'Engagement', ids: ['messages', 'newsletter'] },
  { label: 'System', ids: ['audit', 'security', 'settings', 'database', 'reports'] },
];

const DATA_SOURCES = {
  team: '/api/team',
  subscribers: '/api/newsletter/admin/subscribers',
  campaigns: '/api/newsletter/admin/campaigns',
};

const PERMISSION_GROUPS = [
  {
    title: 'Dashboard',
    permissions: [
      { key: 'dashboard.view', label: 'View dashboard' },
    ],
  },
  {
    title: 'Website Content',
    permissions: [
      { key: 'website.view', label: 'View website content' },
      { key: 'website.manage', label: 'Manage website content' },
    ],
  },
  {
    title: 'Services',
    permissions: [
      { key: 'services.view', label: 'View services' },
      { key: 'services.manage', label: 'Manage services' },
    ],
  },
  {
    title: 'Portfolio',
    permissions: [
      { key: 'portfolio.view', label: 'View portfolio' },
      { key: 'portfolio.manage', label: 'Manage portfolio' },
    ],
  },
  {
    title: 'Team',
    permissions: [
      { key: 'team.view', label: 'View team' },
      { key: 'team.manage', label: 'Manage team' },
      { key: 'team.delete', label: 'Delete team members' },
    ],
  },
  {
    title: 'Messages',
    permissions: [
      { key: 'messages.view', label: 'View messages' },
    ],
  },
  {
    title: 'Newsletter',
    permissions: [
      { key: 'newsletter.view', label: 'View newsletter' },
      { key: 'newsletter.manage', label: 'Manage newsletter' },
    ],
  },
  {
    title: 'Media',
    permissions: [
      { key: 'media.view', label: 'View media' },
      { key: 'media.manage', label: 'Manage media' },
      { key: 'media.delete', label: 'Delete media' },
    ],
  },
  {
    title: 'Audit Logs',
    permissions: [
      { key: 'audit.view', label: 'View audit logs' },
    ],
  },
  {
    title: 'Security',
    permissions: [
      { key: 'security.view', label: 'View security' },
      { key: 'security.manage', label: 'Manage security' },
    ],
  },
  {
    title: 'Settings',
    permissions: [
      { key: 'settings.view', label: 'View settings' },
      { key: 'settings.manage', label: 'Manage settings' },
    ],
  },
  {
    title: 'Reports',
    permissions: [
      { key: 'reports.view', label: 'View reports' },
    ],
  },
];

const ALL_PERMISSIONS = PERMISSION_GROUPS.flatMap(group =>
  group.permissions.map(permission => permission.key)
);

// ==================================================
// API HELPERS
// ==================================================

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

async function apiRequest(path, options = {}) {
  const token = await getAccessToken();

  const headers = {
    Authorization: `Bearer ${token}`,
    ...(options.headers || {}),
  };

  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  let result = {};

  try {
    result = await response.json();
  } catch {
    result = {};
  }

  if (!response.ok || result.success === false) {
    if (response.status === 401) {
      throw new Error('Your session has expired. Sign in again.');
    }

    if (response.status === 403) {
      throw new Error('You do not have permission to perform this action.');
    }

    throw new Error(
      result.message ||
      result.error ||
      `Request failed (${response.status})`
    );
  }

  return result;
}

// ==================================================
// DATA HELPERS
// ==================================================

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

function getPermissionArray(result) {
  const values =
    result?.permissions ||
    result?.data?.permissions ||
    [];

  if (!Array.isArray(values)) return [];

  return values
    .map(item =>
      typeof item === 'string' ? item : item?.permission
    )
    .filter(item => ALL_PERMISSIONS.includes(item));
}

// ==================================================
// MAIN COMPONENT
// ==================================================

export default function SuperAdminDashboard() {
  const {
    admin,
    isOwner,
    loading: authLoading,
  } = useAuth();

  const [activeTab, setActiveTab] = useState('overview');

  const [admins, setAdmins] = useState([]);
  const [selectedAdminId, setSelectedAdminId] = useState('');
  const [selectedPermissions, setSelectedPermissions] = useState([]);

  const [team, setTeam] = useState([]);
  const [subscribers, setSubscribers] = useState([]);
  const [campaigns, setCampaigns] = useState([]);

  const [backendHealth, setBackendHealth] = useState(null);
  const [databaseHealth, setDatabaseHealth] = useState('Not checked');

  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    team: 0,
    subscribers: 0,
    campaigns: 0,
    publishedCampaigns: 0,
  });

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [permissionsLoading, setPermissionsLoading] = useState(false);
  const [processingAdminId, setProcessingAdminId] = useState('');

  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');

  // Invitation form: ONLY email and role.
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('editor');

  const permissionRequestId = useRef(0);

  const selectedAdmin = useMemo(
    () => admins.find(
      item => String(getAdminId(item)) === String(selectedAdminId)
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

  const notifyError = message => {
    setError(message || 'Something went wrong.');
    setNotice('');
  };

  const notifySuccess = message => {
    setNotice(message);
    setError('');
  };

  // ==================================================
  // ADMINISTRATORS
  // ==================================================

  const loadAdministrators = useCallback(async () => {
    if (!isOwner) return;

    setLoading(true);

    try {
      const result = await apiRequest('/api/admin/users');

      const rows = extractRows(result, [
        'administrators',
        'users',
      ]);

      setAdmins(rows);

      setStats(current => ({
        ...current,
        total: rows.length,
        pending: rows.filter(item => item.status === 'pending').length,
        approved: rows.filter(item => item.status === 'approved').length,
        rejected: rows.filter(item => item.status === 'rejected').length,
      }));

      setSelectedAdminId(current => {
        const available = rows.filter(
          item =>
            item.role !== 'owner' &&
            item.status === 'approved'
        );

        if (
          current &&
          available.some(
            item => String(getAdminId(item)) === String(current)
          )
        ) {
          return current;
        }

        return available[0]
          ? String(getAdminId(available[0]))
          : '';
      });
    } catch (err) {
      notifyError(err.message);
    } finally {
      setLoading(false);
    }
  }, [isOwner]);

  // ==================================================
  // TEAM
  // ==================================================

  const loadTeam = useCallback(async () => {
    try {
      const result = await apiRequest(DATA_SOURCES.team);

      const rows = extractRows(result, [
        'team',
        'teamMembers',
        'members',
      ]);

      setTeam(rows);

      setStats(current => ({
        ...current,
        team: rows.length,
      }));
    } catch (err) {
      setTeam([]);
      notifyError(`Team: ${err.message}`);
    }
  }, []);

  // ==================================================
  // NEWSLETTER SUBSCRIBERS
  // ==================================================

  const loadSubscribers = useCallback(async () => {
    try {
      const result = await apiRequest(DATA_SOURCES.subscribers);

      const rows = extractRows(result, [
        'subscribers',
        'items',
      ]);

      setSubscribers(rows);

      setStats(current => ({
        ...current,
        subscribers: result.total ?? rows.length,
      }));
    } catch (err) {
      setSubscribers([]);
      notifyError(`Subscribers: ${err.message}`);
    }
  }, []);

  // ==================================================
  // NEWSLETTER CAMPAIGNS
  // ==================================================

  const loadCampaigns = useCallback(async () => {
    try {
      const result = await apiRequest(DATA_SOURCES.campaigns);

      const rows = extractRows(result, [
        'campaigns',
        'items',
      ]);

      setCampaigns(rows);

      setStats(current => ({
        ...current,
        campaigns: rows.length,
        publishedCampaigns: rows.filter(item =>
          item.is_published === true ||
          item.status === 'published' ||
          item.status === 'sent'
        ).length,
      }));
    } catch (err) {
      setCampaigns([]);
      notifyError(`Campaigns: ${err.message}`);
    }
  }, []);

  // ==================================================
  // BACKEND HEALTH
  // ==================================================

  const loadHealth = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/api/health`);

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
    } catch {
      setBackendHealth(null);
      setDatabaseHealth('Connection unavailable');
    }
  }, []);

  // ==================================================
  // REFRESH ALL
  // ==================================================

  const refreshAll = useCallback(async () => {
    if (!isOwner) return;

    setError('');
    setNotice('');

    await Promise.allSettled([
      loadAdministrators(),
      loadTeam(),
      loadSubscribers(),
      loadCampaigns(),
      loadHealth(),
    ]);
  }, [
    isOwner,
    loadAdministrators,
    loadTeam,
    loadSubscribers,
    loadCampaigns,
    loadHealth,
  ]);

  useEffect(() => {
    if (authLoading || !isOwner) return;

    refreshAll();
  }, [authLoading, isOwner, refreshAll]);

  // ==================================================
  // PERMISSIONS
  // ==================================================

  const loadPermissions = useCallback(async adminId => {
    const requestId = ++permissionRequestId.current;

    if (!adminId) {
      setSelectedPermissions([]);
      setPermissionsLoading(false);
      return;
    }

    setPermissionsLoading(true);

    try {
      const result = await apiRequest(
        `/api/admin/users/${encodeURIComponent(adminId)}/permissions`
      );

      if (requestId !== permissionRequestId.current) return;

      setSelectedPermissions(getPermissionArray(result));
    } catch (err) {
      if (requestId !== permissionRequestId.current) return;

      setSelectedPermissions([]);
      notifyError(err.message);
    } finally {
      if (requestId === permissionRequestId.current) {
        setPermissionsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!isOwner || !selectedAdminId) {
      setSelectedPermissions([]);
      return;
    }

    loadPermissions(selectedAdminId);
  }, [isOwner, selectedAdminId, loadPermissions]);

  const togglePermission = permission => {
    setSelectedPermissions(current =>
      current.includes(permission)
        ? current.filter(item => item !== permission)
        : [...current, permission]
    );
  };

  const togglePermissionGroup = group => {
    const keys = group.permissions.map(item => item.key);

    const allSelected = keys.every(key =>
      selectedPermissions.includes(key)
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
      notifyError('Only approved non-owner administrators can receive permissions.');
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

      notifySuccess('Permissions saved successfully.');
    } catch (err) {
      notifyError(err.message);
    } finally {
      setSaving(false);
    }
  };

  // ==================================================
  // INVITE ADMINISTRATOR
  // ONLY EMAIL AND ROLE ARE SENT
  // ==================================================

  const inviteAdministrator = async event => {
    event.preventDefault();

    const email = inviteEmail.trim().toLowerCase();

    if (!email) {
      notifyError('Please enter an email address.');
      return;
    }

    if (!['admin', 'editor'].includes(inviteRole)) {
      notifyError('Please select a valid role.');
      return;
    }

    setSaving(true);
    setError('');
    setNotice('');

    try {
      await apiRequest('/api/admin/invitations', {
        method: 'POST',
        body: JSON.stringify({
          email,
          role: inviteRole,
        }),
      });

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

  // ==================================================
  // APPROVE / REJECT
  // ==================================================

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

  // ==================================================
  // ACCESS CONTROL
  // ==================================================

  if (authLoading) {
    return (
      <main className="super-admin-page">
        <Loading />
      </main>
    );
  }

  if (!isOwner) {
    return (
      <main className="super-admin-page">
        <section className="sa-access-denied">
          <Shield size={34} />
          <h2>Super Admin access required</h2>
          <p>This area is restricted to the system owner.</p>
        </section>
      </main>
    );
  }

  // ==================================================
  // MAIN DASHBOARD
  // ==================================================

  const activeModule = MODULES.find(item => item.id === activeTab);
  const ActiveIcon = activeModule?.icon || LayoutDashboard;
  const today = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  const quickActions = [
    { id: 'administrators', icon: UserPlus, title: 'Invite administrator', hint: 'Send an invitation' },
    { id: 'permissions', icon: KeyRound, title: 'Edit permissions', hint: 'Control access levels' },
    { id: 'newsletter', icon: Megaphone, title: 'Newsletter', hint: 'Subscribers & campaigns' },
    { id: 'team', icon: Users, title: 'Team members', hint: 'View your team' },
  ];

  return (
    <main className="super-admin-page">

      {/* SIDEBAR */}

      <aside className="sa-sidebar">
        <div className="sa-brand">
          <div className="sa-brand-mark">
            <ShieldCheck size={22} />
          </div>
          <div>
            <strong>ALKEBULAN</strong>
            <small>Owner control centre</small>
          </div>
        </div>

        <nav className="sa-tabs sa-full-navigation">
          {MODULE_GROUPS.map(group => (
            <React.Fragment key={group.label}>
              <span className="sa-nav-label">{group.label}</span>

              {group.ids.map(id => {
                const module = MODULES.find(item => item.id === id);
                const Icon = module.icon;

                return (
                  <button
                    key={module.id}
                    className={activeTab === module.id ? 'active' : ''}
                    onClick={() => {
                      setActiveTab(module.id);
                      setError('');
                      setNotice('');
                      setSearch('');
                    }}
                  >
                    <Icon size={16} />
                    {module.label}
                  </button>
                );
              })}
            </React.Fragment>
          ))}
        </nav>

        <div className="sa-owner-card">
          <div className="sa-avatar">
            {(admin?.full_name || 'O').charAt(0).toUpperCase()}
          </div>
          <div>
            <strong>{admin?.full_name || 'System owner'}</strong>
            <small>Owner</small>
          </div>
        </div>
      </aside>

      {/* HEADER */}

      <header className="sa-header">
        <div>
          <div className="sa-eyebrow">
            <ActiveIcon size={15} />
            {activeModule?.label}
          </div>

          <h1>Super Admin Dashboard</h1>

          <p>
            Welcome back
            {admin?.full_name ? `, ${admin.full_name}` : ''}.
            Manage your website and administrators.
          </p>
        </div>

        <div className="sa-header-meta">
          <span className={`sa-chip ${backendHealth ? 'ok' : ''}`}>
            <i className="sa-dot" />
            {backendHealth ? 'Backend online' : 'Backend offline'}
          </span>

          <span className="sa-chip">
            <Clock3 size={15} />
            {today}
          </span>

          <button
            className="sa-refresh"
            onClick={refreshAll}
            disabled={loading}
          >
            <RefreshCw size={16} className={loading ? 'sa-spin' : ''} />
            Refresh data
          </button>
        </div>
      </header>

      {error && (
        <div className="sa-alert error" role="alert">
          <X size={17} />
          {error}
        </div>
      )}

      {notice && (
        <div className="sa-alert success" role="status">
          <Check size={17} />
          {notice}
        </div>
      )}

      {/* OVERVIEW */}

      {activeTab === 'overview' && (
        <section className="sa-content">

          <div className="sa-welcome">
            <div>
              <span>System owner</span>
              <h2>Welcome back</h2>
              <p>
                Live statistics retrieved from your connected backend.
              </p>
            </div>
            <ShieldCheck size={42} />
          </div>

          <div className="sa-stat-grid">
            <StatCard icon={<Users />} label="Total administrators" value={stats.total} />
            <StatCard icon={<Clock3 />} tone="amber" label="Pending approval" value={stats.pending} />
            <StatCard icon={<UserCheck />} tone="green" label="Approved" value={stats.approved} />
            <StatCard icon={<UserX />} tone="red" label="Rejected" value={stats.rejected} />
            <StatCard icon={<Users />} tone="blue" label="Team members" value={stats.team} />
            <StatCard icon={<Mail />} tone="blue" label="Newsletter subscribers" value={stats.subscribers} />
            <StatCard icon={<Megaphone />} label="Newsletter campaigns" value={stats.campaigns} />
            <StatCard icon={<Check />} tone="green" label="Published / sent campaigns" value={stats.publishedCampaigns} />
          </div>

          <div className="sa-quick-grid">
            {quickActions.map(action => {
              const Icon = action.icon;

              return (
                <button
                  key={action.id}
                  className="sa-quick"
                  onClick={() => setActiveTab(action.id)}
                >
                  <Icon size={20} />
                  <span>
                    <strong>{action.title}</strong>
                    <small>{action.hint}</small>
                  </span>
                  <ArrowUpRight size={17} />
                </button>
              );
            })}
          </div>

          <div className="sa-panel">
            <div className="sa-panel-heading">
              <div>
                <h3>Recent administrators</h3>
                <p>Accounts retrieved from your administrator API.</p>
              </div>

              <button
                className="sa-text-button"
                onClick={() => setActiveTab('administrators')}
              >
                Manage administrators
                <ArrowUpRight size={15} />
              </button>
            </div>

            {loading ? (
              <Loading />
            ) : admins.length === 0 ? (
              <EmptyState text="No administrator records found." />
            ) : (
              <div className="sa-admin-list">
                {admins.slice(0, 5).map(item => (
                  <AdminRow key={getAdminId(item)} item={item} />
                ))}
              </div>
            )}
          </div>

          <div className="sa-panel">
            <h3><Activity size={18} /> System connection</h3>

            <div className="sa-health-grid">
              <div className="sa-health-item">
                <Server size={22} />
                <div>
                  <span>Backend</span>
                  <strong>{backendHealth ? 'Connected' : 'Not connected'}</strong>
                </div>
                <i className={`sa-dot ${backendHealth ? 'ok' : ''}`} />
              </div>

              <div className="sa-health-item">
                <Database size={22} />
                <div>
                  <span>Database</span>
                  <strong>{String(databaseHealth)}</strong>
                </div>
                <i className={`sa-dot ${backendHealth ? 'ok' : ''}`} />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ADMINISTRATORS */}

      {activeTab === 'administrators' && (
        <section className="sa-content">

          <ModuleHeading
            title="Administrator management"
            description="Invite and manage administrator accounts."
          />

          <div className="sa-panel">
            <h3><UserPlus size={18} /> Invite administrator</h3>

            <p>
              Enter the person's email address and select their role.
            </p>

            {/* ONLY TWO FIELDS: EMAIL AND ROLE */}

            <form
              onSubmit={inviteAdministrator}
              className="sa-invite-form"
            >
              <label className="sa-field">
                <span>Email address</span>
                <input
                  type="email"
                  value={inviteEmail}
                  onChange={event => setInviteEmail(event.target.value)}
                  placeholder="person@example.com"
                  autoComplete="email"
                  required
                />
              </label>

              <label className="sa-field">
                <span>Role</span>
                <select
                  value={inviteRole}
                  onChange={event => setInviteRole(event.target.value)}
                >
                  <option value="editor">Editor</option>
                  <option value="admin">Administrator</option>
                </select>
              </label>

              <button
                className="sa-primary-button"
                type="submit"
                disabled={saving}
              >
                {saving
                  ? <Loader2 className="sa-spin" size={16} />
                  : <Plus size={16} />}
                Send invitation
              </button>
            </form>

            <p className="sa-muted">
              The invitation request sends only the email address and selected role.
            </p>
          </div>

          <div className="sa-panel">
            <div className="sa-panel-heading">
              <div>
                <h3>All administrators</h3>
                <p>{admins.length} administrator records.</p>
              </div>
            </div>

            <SearchBox value={search} onChange={setSearch} />

            {loading ? (
              <Loading />
            ) : filteredAdmins.length === 0 ? (
              <EmptyState text="No administrators found." />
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
                        <tr key={id}>
                          <td>
                            <div className="sa-cell-identity">
                              <div className="sa-avatar">
                                {displayName(item).charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <strong>{displayName(item)}</strong>
                                <small>{item.email || 'No email'}</small>
                              </div>
                            </div>
                          </td>

                          <td>
                            <span className={`sa-role ${item.role === 'owner' ? 'owner' : ''}`}>
                              {item.role || 'admin'}
                            </span>
                          </td>

                          <td>
                            <span className={`sa-status ${status}`}>
                              {status}
                            </span>
                          </td>

                          <td>
                            {item.role === 'owner' ? (
                              <span className="sa-muted">Protected owner</span>
                            ) : status === 'pending' ? (
                              <div className="sa-actions">
                                <button
                                  className="sa-approve"
                                  disabled={processing}
                                  onClick={() => updateApproval(id, 'approve')}
                                >
                                  {processing
                                    ? <Loader2 className="sa-spin" size={14} />
                                    : <Check size={14} />}
                                  Approve
                                </button>

                                <button
                                  className="sa-reject"
                                  disabled={processing}
                                  onClick={() => updateApproval(id, 'reject')}
                                >
                                  <X size={14} />
                                  Reject
                                </button>
                              </div>
                            ) : (
                              <button
                                className="sa-small-button"
                                disabled={status !== 'approved'}
                                onClick={() => {
                                  setSelectedAdminId(String(id));
                                  setActiveTab('permissions');
                                }}
                              >
                                <KeyRound size={14} />
                                Manage permissions
                              </button>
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

      {/* PERMISSIONS */}

      {activeTab === 'permissions' && (
        <section className="sa-content">
          <ModuleHeading
            title="Roles and permissions"
            description="Manage access for approved administrators."
          />

          <div className="sa-panel sa-permission-panel">
            <label className="sa-field-label" htmlFor="sa-admin-select">
              Select administrator
            </label>

            <div className="sa-select-wrap">
              <select
                id="sa-admin-select"
                value={selectedAdminId}
                onChange={event => setSelectedAdminId(event.target.value)}
              >
                <option value="">Choose an administrator</option>

                {manageableAdmins.map(item => (
                  <option
                    key={getAdminId(item)}
                    value={String(getAdminId(item))}
                  >
                    {displayName(item)} — {item.role}
                  </option>
                ))}
              </select>
              <ChevronDown size={17} />
            </div>

            {selectedAdmin && (
              <div className="sa-selected-admin">
                <div className="sa-avatar">
                  {displayName(selectedAdmin).charAt(0).toUpperCase()}
                </div>

                <div>
                  <strong>{displayName(selectedAdmin)}</strong>
                  <small>{selectedAdmin.email}</small>
                </div>
              </div>
            )}

            {!selectedAdminId ? (
              <EmptyState text="Select an approved administrator." />
            ) : permissionsLoading ? (
              <Loading />
            ) : !selectedAdmin ? (
              <EmptyState text="Administrator not found." />
            ) : (
              <>
                <div className="sa-permission-groups">
                  {PERMISSION_GROUPS.map(group => {
                    const allSelected = group.permissions.every(
                      item => selectedPermissions.includes(item.key)
                    );

                    return (
                      <div className="sa-permission-group" key={group.title}>
                        <div className="sa-permission-heading">
                          <h3>{group.title}</h3>

                          <button
                            type="button"
                            className="sa-small-button"
                            onClick={() => togglePermissionGroup(group)}
                          >
                            {allSelected ? 'Clear group' : 'Select group'}
                          </button>
                        </div>

                        {group.permissions.map(permission => (
                          <label
                            className="sa-permission-option"
                            key={permission.key}
                          >
                            <span>
                              <strong>{permission.label}</strong>
                              <small>{permission.key}</small>
                            </span>

                            <input
                              type="checkbox"
                              checked={selectedPermissions.includes(permission.key)}
                              onChange={() => togglePermission(permission.key)}
                            />
                          </label>
                        ))}
                      </div>
                    );
                  })}
                </div>

                <div className="sa-permission-footer">
                  <span>
                    {selectedPermissions.length} permissions selected
                  </span>

                  <button
                    className="sa-primary-button"
                    onClick={savePermissions}
                    disabled={saving || permissionsLoading}
                  >
                    {saving
                      ? <Loader2 className="sa-spin" size={16} />
                      : <Check size={16} />}
                    Save permissions
                  </button>
                </div>
              </>
            )}
          </div>
        </section>
      )}

      {/* TEAM */}

      {activeTab === 'team' && (
        <section className="sa-content">
          <ModuleHeading
            title="Team management"
            description="Team records from your existing backend."
          />

          <SearchBox value={search} onChange={setSearch} />

          {filteredTeam.length === 0 ? (
            <EmptyState text="No team records returned by the team API." />
          ) : (
            <RecordList records={filteredTeam} />
          )}
        </section>
      )}

      {/* NEWSLETTER */}

      {activeTab === 'newsletter' && (
        <section className="sa-content">
          <ModuleHeading
            title="Newsletter management"
            description="Subscribers and campaigns from your newsletter backend."
          />

          <div className="sa-stat-grid">
            <StatCard icon={<Mail />} tone="blue" label="Subscribers" value={stats.subscribers} />
            <StatCard icon={<Megaphone />} label="Campaigns" value={stats.campaigns} />
            <StatCard icon={<Check />} tone="green" label="Published / sent" value={stats.publishedCampaigns} />
          </div>

          <div className="sa-panel">
            <h3>Subscribers</h3>
            <SearchBox value={search} onChange={setSearch} />

            {filteredSubscribers.length === 0 ? (
              <EmptyState text="No subscribers found." />
            ) : (
              <RecordList records={filteredSubscribers} />
            )}
          </div>

          <div className="sa-panel">
            <h3>Campaigns</h3>

            {filteredCampaigns.length === 0 ? (
              <EmptyState text="No campaigns found." />
            ) : (
              <RecordList records={filteredCampaigns} />
            )}
          </div>
        </section>
      )}

      {/* DATABASE */}

      {activeTab === 'database' && (
        <section className="sa-content">
          <ModuleHeading
            title="Database and backups"
            description="Connection information from your backend health endpoint."
          />

          <div className="sa-panel">
            <h3>Backend connection</h3>

            <div className="sa-health-grid">
              <div className="sa-health-item">
                <Server size={22} />
                <div>
                  <span>Backend</span>
                  <strong>{backendHealth ? 'Connected' : 'Not connected'}</strong>
                </div>
                <i className={`sa-dot ${backendHealth ? 'ok' : ''}`} />
              </div>

              <div className="sa-health-item">
                <Database size={22} />
                <div>
                  <span>Database</span>
                  <strong>{String(databaseHealth)}</strong>
                </div>
                <i className={`sa-dot ${backendHealth ? 'ok' : ''}`} />
              </div>
            </div>

            <p className="sa-muted">
              <button className="sa-primary-button" onClick={loadHealth}>
                <RefreshCw size={16} />
                Check connection
              </button>
            </p>
          </div>

          <UnavailableFeature
            title="Database backups"
            description="Backup creation, backup history and restoration require dedicated secure backend functionality."
          />
        </section>
      )}

      {/* REMAINING MODULES */}

      {[
        'content',
        'services',
        'portfolio',
        'messages',
        'media',
        'audit',
        'security',
        'settings',
        'reports',
      ].includes(activeTab) && (
        <section className="sa-content">
          <ModuleHeading
            title={activeModule?.label}
            description="Super Admin management section."
          />

          <UnavailableFeature
            icon={ActiveIcon}
            title="Backend connection required"
            description="The exact backend endpoint and response structure for this module have not yet been connected in this component. The section is ready for integration with your existing CMS routes."
          />
        </section>
      )}

    </main>
  );
}

// ==================================================
// REUSABLE COMPONENTS
// ==================================================

function StatCard({ icon, label, value, tone = 'gold' }) {
  return (
    <article className={`sa-stat-card tone-${tone}`}>
      <div className="sa-stat-icon">{icon}</div>
      <span>{label}</span>
      <strong>{value ?? '—'}</strong>
    </article>
  );
}

function AdminRow({ item }) {
  const status = item.status || 'unknown';

  return (
    <div className="sa-admin-row">
      <div className="sa-avatar">
        {displayName(item).charAt(0).toUpperCase()}
      </div>

      <div className="sa-admin-identity">
        <strong>{displayName(item)}</strong>
        <small>{item.email || 'No email provided'}</small>
      </div>

      <span className={`sa-role ${item.role === 'owner' ? 'owner' : ''}`}>
        {item.role || 'admin'}
      </span>

      <span className={`sa-status ${status}`}>
        {status}
      </span>
    </div>
  );
}

function SearchBox({ value, onChange }) {
  return (
    <div className="sa-search">
      <Search size={17} />

      <input
        value={value}
        onChange={event => onChange(event.target.value)}
        placeholder="Search records..."
      />
    </div>
  );
}

function ModuleHeading({ title, description }) {
  return (
    <div className="sa-section-title">
      <div>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
    </div>
  );
}

function RecordList({ records }) {
  return (
    <div className="sa-panel sa-record-list">
      {records.map((record, index) => {
        const id = record.id || record.email || index;
        const name =
          record.full_name ||
          record.name ||
          record.title ||
          record.email ||
          `Record ${index + 1}`;

        return (
          <article className="sa-record-row" key={id}>
            <div className="sa-avatar">
              {String(name).charAt(0).toUpperCase()}
            </div>

            <div className="sa-admin-identity">
              <strong>{name}</strong>

              <small>
                {record.email ||
                  record.position ||
                  record.category ||
                  record.status ||
                  'Record retrieved from backend'}
              </small>
            </div>

            {record.status && (
              <span className={`sa-status ${record.status}`}>
                {record.status}
              </span>
            )}
          </article>
        );
      })}
    </div>
  );
}

function UnavailableFeature({ title, description, icon: Icon = Database }) {
  return (
    <div className="sa-panel sa-unavailable">
      <Icon size={26} />
      <span className="sa-unavailable-badge">Not connected yet</span>
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  );
}

function Loading() {
  return (
    <div className="sa-loading">
      <Loader2 className="sa-spin" size={22} />
      Loading...
    </div>
  );
}

function EmptyState({ text }) {
  return <div className="sa-empty">{text}</div>;
}
