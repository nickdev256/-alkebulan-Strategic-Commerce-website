
import { supabase } from '../config/supabase.js';

// Verify that the request belongs to an approved CMS administrator.
const verifyAdmin = async (req) => {
  const authorization = req.headers.authorization;

  if (!authorization?.startsWith('Bearer ')) {
    return { error: 'Authentication token is missing.', status: 401 };
  }

  const token = authorization.split(' ')[1];

  const { data: authData, error: authError } =
    await supabase.auth.getUser(token);

  if (authError || !authData?.user) {
    return { error: 'Invalid or expired authentication token.', status: 401 };
  }

  const { data: admin, error: adminError } = await supabase
    .from('admin_users')
    .select('id, email, full_name, role, status')
    .eq('id', authData.user.id)
    .single();

  if (adminError || !admin || admin.status !== 'approved') {
    return { error: 'You are not an approved CMS administrator.', status: 403 };
  }

  const allowedRoles = ['owner', 'admin', 'editor'];

  if (!allowedRoles.includes(admin.role)) {
    return { error: 'You do not have CMS access.', status: 403 };
  }

  return { admin };
};

// Validate and select permitted team-member fields.
const getTeamMemberData = (body, isUpdate = false) => {
  const allowedFields = [
    'name',
    'slug',
    'role',
    'organization_id',
    'display_group',
    'photo_url',
    'email',
    'bio',
    'remit_title',
    'responsibilities',
    'social_links',
    'is_ceo',
    'is_published',
    'sort_order',
  ];

  const data = {};

  for (const field of allowedFields) {
    if (Object.prototype.hasOwnProperty.call(body, field)) {
      data[field] = body[field];
    }
  }

  if (!isUpdate && (!data.name || !data.slug || !data.role)) {
    return {
      error: 'Name, slug and role are required.',
    };
  }

  if (data.name !== undefined && typeof data.name !== 'string') {
    return { error: 'Name must be text.' };
  }

  if (data.slug !== undefined && typeof data.slug !== 'string') {
    return { error: 'Slug must be text.' };
  }

  if (data.role !== undefined && typeof data.role !== 'string') {
    return { error: 'Role must be text.' };
  }

  if (
    data.organization_id !== undefined &&
    data.organization_id !== null &&
    typeof data.organization_id !== 'string'
  ) {
    return { error: 'Invalid organization ID.' };
  }

  if (
    data.responsibilities !== undefined &&
    !Array.isArray(data.responsibilities)
  ) {
    return { error: 'Responsibilities must be an array.' };
  }

  if (
    data.social_links !== undefined &&
    (typeof data.social_links !== 'object' ||
      data.social_links === null ||
      Array.isArray(data.social_links))
  ) {
    return { error: 'Social links must be an object.' };
  }

  if (
    data.is_ceo !== undefined &&
    typeof data.is_ceo !== 'boolean'
  ) {
    return { error: 'is_ceo must be true or false.' };
  }

  if (
    data.is_published !== undefined &&
    typeof data.is_published !== 'boolean'
  ) {
    return { error: 'is_published must be true or false.' };
  }

  if (
    data.sort_order !== undefined &&
    !Number.isInteger(Number(data.sort_order))
  ) {
    return { error: 'Sort order must be a whole number.' };
  }

  if (data.sort_order !== undefined) {
    data.sort_order = Number(data.sort_order);
  }

  return { data };
};

// GET: List all team members.
export const getTeamMembers = async (req, res) => {
  try {
    const auth = await verifyAdmin(req);

    if (auth.error) {
      return res.status(auth.status).json({ error: auth.error });
    }

    const { data, error } = await supabase
      .from('team_members')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true });

    if (error) throw error;

    return res.status(200).json({
      success: true,
      count: data.length,
      teamMembers: data,
    });
  } catch (error) {
    console.error('Get team members error:', error);

    return res.status(500).json({
      error: 'Failed to retrieve team members.',
    });
  }
};

// GET: Retrieve one team member.
export const getTeamMemberById = async (req, res) => {
  try {
    const auth = await verifyAdmin(req);

    if (auth.error) {
      return res.status(auth.status).json({ error: auth.error });
    }

    const { data, error } = await supabase
      .from('team_members')
      .select('*')
      .eq('id', req.params.id)
      .single();

    if (error) {
      return res.status(404).json({
        error: 'Team member not found.',
      });
    }

    return res.status(200).json({
      success: true,
      teamMember: data,
    });
  } catch (error) {
    console.error('Get team member error:', error);

    return res.status(500).json({
      error: 'Failed to retrieve team member.',
    });
  }
};

// POST: Create a team member.
export const createTeamMember = async (req, res) => {
  try {
    const auth = await verifyAdmin(req);

    if (auth.error) {
      return res.status(auth.status).json({ error: auth.error });
    }

    const validation = getTeamMemberData(req.body);

    if (validation.error) {
      return res.status(400).json({ error: validation.error });
    }

    const newMember = {
      ...validation.data,
      created_by: auth.admin.id,
      updated_by: auth.admin.id,
    };

    const { data, error } = await supabase
      .from('team_members')
      .insert(newMember)
      .select()
      .single();

    if (error) throw error;

    return res.status(201).json({
      success: true,
      message: 'Team member created successfully.',
      teamMember: data,
    });
  } catch (error) {
    console.error('Create team member error:', error);

    return res.status(500).json({
      error: 'Failed to create team member.',
      details: error.message,
    });
  }
};

// PUT: Update an existing team member.
export const updateTeamMember = async (req, res) => {
  try {
    const auth = await verifyAdmin(req);

    if (auth.error) {
      return res.status(auth.status).json({ error: auth.error });
    }

    const validation = getTeamMemberData(req.body, true);

    if (validation.error) {
      return res.status(400).json({ error: validation.error });
    }

    if (Object.keys(validation.data).length === 0) {
      return res.status(400).json({
        error: 'Provide at least one field to update.',
      });
    }

    const updates = {
      ...validation.data,
      updated_by: auth.admin.id,
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from('team_members')
      .update(updates)
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) {
      return res.status(404).json({
        error: 'Team member not found or could not be updated.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Team member updated successfully.',
      teamMember: data,
    });
  } catch (error) {
    console.error('Update team member error:', error);

    return res.status(500).json({
      error: 'Failed to update team member.',
      details: error.message,
    });
  }
};

// DELETE: Delete a team member.
export const deleteTeamMember = async (req, res) => {
  try {
    const auth = await verifyAdmin(req);

    if (auth.error) {
      return res.status(auth.status).json({ error: auth.error });
    }

    // Temporary restriction: only Owner and Admin can delete.
    if (!['owner', 'admin'].includes(auth.admin.role)) {
      return res.status(403).json({
        error: 'Only the Owner or Administrator can delete team members.',
      });
    }

    const { data, error } = await supabase
      .from('team_members')
      .delete()
      .eq('id', req.params.id)
      .select('id')
      .single();

    if (error || !data) {
      return res.status(404).json({
        error: 'Team member not found.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Team member deleted successfully.',
    });
  } catch (error) {
    console.error('Delete team member error:', error);

    return res.status(500).json({
      error: 'Failed to delete team member.',
    });
  }
};
