
import { randomUUID } from 'node:crypto';
import { supabase } from '../config/supabase.js';

// ==========================================
// CONFIGURATION
// ==========================================

const TEAM_MEDIA_BUCKET = 'team-media';

const allowedImageTypes = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const allowedRoles = ['owner', 'admin', 'editor'];

// ==========================================
// VERIFY APPROVED CMS ADMINISTRATOR
// ==========================================

const verifyAdmin = async (req) => {
  const authorization = req.headers.authorization;

  if (!authorization?.startsWith('Bearer ')) {
    return {
      error: 'Authentication token is missing.',
      status: 401,
    };
  }

  const token = authorization.split(' ')[1];

  const { data: authData, error: authError } =
    await supabase.auth.getUser(token);

  if (authError || !authData?.user) {
    return {
      error: 'Invalid or expired authentication token.',
      status: 401,
    };
  }

  const { data: admin, error: adminError } = await supabase
    .from('admin_users')
    .select('id, email, full_name, role, status')
    .eq('id', authData.user.id)
    .single();

  if (adminError || !admin || admin.status !== 'approved') {
    return {
      error: 'You are not an approved CMS administrator.',
      status: 403,
    };
  }

  if (!allowedRoles.includes(admin.role)) {
    return {
      error: 'You do not have CMS access.',
      status: 403,
    };
  }

  return { admin };
};

// ==========================================
// VALIDATE TEAM MEMBER DATA
// ==========================================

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
    (
      typeof data.social_links !== 'object' ||
      data.social_links === null ||
      Array.isArray(data.social_links)
    )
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

// ==========================================
// GET ALL TEAM MEMBERS
// ==========================================

export const getTeamMembers = async (req, res) => {
  try {
    const auth = await verifyAdmin(req);

    if (auth.error) {
      return res.status(auth.status).json({
        success: false,
        error: auth.error,
      });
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
      success: false,
      error: 'Failed to retrieve team members.',
      details: error.message,
    });
  }
};

// ==========================================
// GET ONE TEAM MEMBER
// ==========================================

export const getTeamMemberById = async (req, res) => {
  try {
    const auth = await verifyAdmin(req);

    if (auth.error) {
      return res.status(auth.status).json({
        success: false,
        error: auth.error,
      });
    }

    const { data, error } = await supabase
      .from('team_members')
      .select('*')
      .eq('id', req.params.id)
      .single();

    if (error) {
      return res.status(404).json({
        success: false,
        error: 'Team member not found.',
        details: error.message,
      });
    }

    return res.status(200).json({
      success: true,
      teamMember: data,
    });
  } catch (error) {
    console.error('Get team member error:', error);

    return res.status(500).json({
      success: false,
      error: 'Failed to retrieve team member.',
      details: error.message,
    });
  }
};

// ==========================================
// CREATE TEAM MEMBER
// ==========================================

export const createTeamMember = async (req, res) => {
  try {
    const auth = await verifyAdmin(req);

    if (auth.error) {
      return res.status(auth.status).json({
        success: false,
        error: auth.error,
      });
    }

    const validation = getTeamMemberData(req.body);

    if (validation.error) {
      return res.status(400).json({
        success: false,
        error: validation.error,
      });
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
      success: false,
      error: 'Failed to create team member.',
      details: error.message,
      code: error.code || null,
    });
  }
};

// ==========================================
// UPDATE TEAM MEMBER
// ==========================================

export const updateTeamMember = async (req, res) => {
  try {
    const auth = await verifyAdmin(req);

    if (auth.error) {
      return res.status(auth.status).json({
        success: false,
        error: auth.error,
      });
    }

    const validation = getTeamMemberData(req.body, true);

    if (validation.error) {
      return res.status(400).json({
        success: false,
        error: validation.error,
      });
    }

    if (Object.keys(validation.data).length === 0) {
      return res.status(400).json({
        success: false,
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
      console.error('Supabase team update error:', error);

      return res.status(404).json({
        success: false,
        error: 'Team member not found or could not be updated.',
        details: error.message,
        code: error.code || null,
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
      success: false,
      error: 'Failed to update team member.',
      details: error.message,
    });
  }
};

// ==========================================
// DELETE TEAM MEMBER
// ==========================================

export const deleteTeamMember = async (req, res) => {
  try {
    const auth = await verifyAdmin(req);

    if (auth.error) {
      return res.status(auth.status).json({
        success: false,
        error: auth.error,
      });
    }

    // Only Owner and Administrator can delete profiles.
    if (!['owner', 'admin'].includes(auth.admin.role)) {
      return res.status(403).json({
        success: false,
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
        success: false,
        error: 'Team member not found.',
        details: error?.message,
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Team member deleted successfully.',
    });
  } catch (error) {
    console.error('Delete team member error:', error);

    return res.status(500).json({
      success: false,
      error: 'Failed to delete team member.',
      details: error.message,
    });
  }
};

// ==========================================
// UPLOAD TEAM PHOTOGRAPHS AND ORGANIZATION LOGOS
// ==========================================

export const uploadTeamImage = async (req, res) => {
  let uploadedFilePath = null;

  try {
    // Verify administrator before uploading anything.
    const auth = await verifyAdmin(req);

    if (auth.error) {
      return res.status(auth.status).json({
        success: false,
        error: auth.error,
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please select an image to upload.',
      });
    }

    const extension = allowedImageTypes[req.file.mimetype];

    if (!extension) {
      return res.status(400).json({
        success: false,
        message: 'Only JPEG, PNG and WebP images are allowed.',
      });
    }

    const uploadType = req.body.type || 'profile';

    if (!['profile', 'organization-logo'].includes(uploadType)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid image upload type.',
      });
    }

    const isOrganizationLogo = uploadType === 'organization-logo';
    const organizationId = req.body.organization_id;

    if (isOrganizationLogo && !organizationId) {
      return res.status(400).json({
        success: false,
        message: 'An organization ID is required for logo uploads.',
      });
    }

    // Confirm that the organization exists before uploading its logo.
    if (isOrganizationLogo) {
      const { data: organization, error: organizationLookupError } =
        await supabase
          .from('partner_organizations')
          .select('id')
          .eq('id', organizationId)
          .single();

      if (organizationLookupError || !organization) {
        return res.status(404).json({
          success: false,
          message: 'The selected organization could not be found.',
          details: organizationLookupError?.message,
        });
      }
    }

    const folder = isOrganizationLogo
      ? 'organization-logos'
      : 'team-members';

    const filePath = `${folder}/${randomUUID()}.${extension}`;

    // Upload image to Supabase Storage.
    const { error: uploadError } = await supabase.storage
      .from(TEAM_MEDIA_BUCKET)
      .upload(filePath, req.file.buffer, {
        contentType: req.file.mimetype,
        cacheControl: '3600',
        upsert: false,
      });

    if (uploadError) {
      console.error('Supabase Storage upload error:', uploadError);
      throw uploadError;
    }

    uploadedFilePath = filePath;

    const { data: publicUrlData } = supabase.storage
      .from(TEAM_MEDIA_BUCKET)
      .getPublicUrl(filePath);

    const publicUrl = publicUrlData?.publicUrl;

    if (!publicUrl) {
      throw new Error('Unable to generate the uploaded image URL.');
    }

    // Save organization logo URL in partner_organizations.
    if (isOrganizationLogo) {
      const { data: organization, error: organizationUpdateError } =
        await supabase
          .from('partner_organizations')
          .update({
            logo_url: publicUrl,
            updated_by: auth.admin.id,
            updated_at: new Date().toISOString(),
          })
          .eq('id', organizationId)
          .select('id, name, logo_url')
          .single();

      if (organizationUpdateError || !organization) {
        console.error(
          'Organization logo database update error:',
          organizationUpdateError
        );

        // Remove the newly uploaded file if the database update fails.
        await supabase.storage
          .from(TEAM_MEDIA_BUCKET)
          .remove([filePath]);

        uploadedFilePath = null;

        return res.status(400).json({
          success: false,
          message: 'Image uploaded, but the organization record could not be updated.',
          details: organizationUpdateError?.message,
        });
      }

      return res.status(200).json({
        success: true,
        message: 'Organization logo uploaded successfully.',
        url: publicUrl,
        logo_url: publicUrl,
        filePath,
        organization,
      });
    }

    // Team photographs are saved to the team_members table
    // when the CMS submits the profile using photo_url.
    return res.status(200).json({
      success: true,
      message: 'Team photograph uploaded successfully.',
      url: publicUrl,
      photo_url: publicUrl,
      filePath,
    });
  } catch (error) {
    console.error('Team image upload error:', error);

    // Clean up an uploaded file if a later operation fails.
    if (uploadedFilePath) {
      const { error: cleanupError } = await supabase.storage
        .from(TEAM_MEDIA_BUCKET)
        .remove([uploadedFilePath]);

      if (cleanupError) {
        console.error('Uploaded image cleanup error:', cleanupError);
      }
    }

    return res.status(500).json({
      success: false,
      message: 'Failed to upload image.',
      details: error.message,
    });
  }
};
