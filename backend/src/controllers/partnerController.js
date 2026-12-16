
import { supabase } from '../config/supabase.js';

const TABLE = 'partner_organizations';

const PARTNER_FIELDS = [
  'name',
  'slug',
  'tagline',
  'description',
  'logo_url',
  'website_url',
  'focus_areas',
  'key_programs',
  'responsibilities',
  'partner_type',
  'location',
  'domain',
  'logo_width',
  'logo_height',
  'logo_fill',
  'profile_areas',
  'alliance',
  'leadership',
  'display_on_partners_page',
  'display_on_responsibility_page',
  'is_featured',
  'is_published',
  'sort_order',
];

// Only fields intended for public website display.
const PUBLIC_PARTNER_FIELDS = [
  'id',
  'name',
  'slug',
  'tagline',
  'description',
  'logo_url',
  'website_url',
  'focus_areas',
  'partner_type',
  'location',
  'domain',
  'logo_width',
  'logo_height',
  'logo_fill',
  'profile_areas',
  'alliance',
  'leadership',
  'display_on_partners_page',
  'display_on_responsibility_page',
  'is_featured',
  'sort_order',
].join(', ');

const slugify = (value = '') =>
  String(value)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const sendError = (res, status, message, code = null) =>
  res.status(status).json({
    success: false,
    message,
    ...(code ? { code } : {}),
  });

const cleanPartner = (body = {}) =>
  Object.fromEntries(
    Object.entries(body).filter(([key]) =>
      PARTNER_FIELDS.includes(key)
    )
  );

const isValidId = (id) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    String(id || '')
  );

const handleDatabaseError = (res, error, operation) => {
  console.error(`${operation} failed:`, error);

  if (error?.code === '23505') {
    return sendError(
      res,
      409,
      'A partner with this slug already exists.',
      'DUPLICATE_PARTNER_SLUG'
    );
  }

  if (error?.code === '23503') {
    return sendError(
      res,
      400,
      'The partner record references invalid related data.'
    );
  }

  return sendError(
    res,
    500,
    'An unexpected database error occurred.'
  );
};

/**
 * PUBLIC WEBSITE
 * GET /api/partners
 *
 * Returns published partner records only.
 * Internal administrator fields are excluded.
 */
export const getPublishedPartners = async (_req, res) => {
  try {
    const { data, error } = await supabase
      .from(TABLE)
      .select(PUBLIC_PARTNER_FIELDS)
      .eq('is_published', true)
      .order('sort_order', { ascending: true })
      .order('name', { ascending: true });

    if (error) {
      return handleDatabaseError(
        res,
        error,
        'Public partner retrieval'
      );
    }

    return res.json({
      success: true,
      partners: data || [],
    });
  } catch (error) {
    console.error('Public partner retrieval failed:', error);

    return sendError(
      res,
      500,
      'Unable to load published partners.'
    );
  }
};

/**
 * ADMIN CMS
 * GET /api/admin/partners
 *
 * Returns all partner records, including unpublished records.
 * Must be protected by requireAdmin and partners.view.
 */
export const getPartnerOrganizations = async (_req, res) => {
  try {
    const { data, error } = await supabase
      .from(TABLE)
      .select('*')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false });

    if (error) {
      return handleDatabaseError(
        res,
        error,
        'Partner CMS retrieval'
      );
    }

    return res.json({
      success: true,
      partners: data || [],
    });
  } catch (error) {
    console.error('Partner CMS retrieval failed:', error);

    return sendError(
      res,
      500,
      'Unable to retrieve partner records.'
    );
  }
};

/**
 * CREATE PARTNER
 * POST /api/admin/partners
 *
 * Requires partners.manage permission.
 */
export const createPartner = async (req, res) => {
  try {
    const partner = cleanPartner(req.body);

    if (!String(partner.name || '').trim()) {
      return sendError(
        res,
        400,
        'Partner name is required.'
      );
    }

    partner.name = String(partner.name).trim();

    partner.slug = slugify(
      partner.slug || partner.name
    );

    if (!partner.slug) {
      return sendError(
        res,
        400,
        'A valid partner slug is required.'
      );
    }

    partner.created_by = req.admin?.id || null;
    partner.updated_by = req.admin?.id || null;

    const { data, error } = await supabase
      .from(TABLE)
      .insert(partner)
      .select('*')
      .single();

    if (error) {
      return handleDatabaseError(
        res,
        error,
        'Partner creation'
      );
    }

    return res.status(201).json({
      success: true,
      message: 'Partner created successfully.',
      partner: data,
    });
  } catch (error) {
    console.error('Partner creation failed:', error);

    return sendError(
      res,
      500,
      'Unable to create partner.'
    );
  }
};

/**
 * UPDATE PARTNER
 * PUT /api/admin/partners/:id
 *
 * Requires partners.manage permission.
 */
export const updatePartner = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return sendError(
        res,
        400,
        'Invalid partner ID.'
      );
    }

    const partner = cleanPartner(req.body);

    if (partner.name !== undefined) {
      partner.name = String(partner.name).trim();

      if (!partner.name) {
        return sendError(
          res,
          400,
          'Partner name cannot be empty.'
        );
      }
    }

    if (partner.slug !== undefined || partner.name !== undefined) {
      const newSlug = slugify(
        partner.slug !== undefined
          ? partner.slug
          : partner.name
      );

      if (!newSlug) {
        return sendError(
          res,
          400,
          'A valid partner slug is required.'
        );
      }

      partner.slug = newSlug;
    }

    if (Object.keys(partner).length === 0) {
      return sendError(
        res,
        400,
        'No valid partner fields were supplied.'
      );
    }

    partner.updated_by = req.admin?.id || null;

    const { data, error } = await supabase
      .from(TABLE)
      .update(partner)
      .eq('id', id)
      .select('*')
      .maybeSingle();

    if (error) {
      return handleDatabaseError(
        res,
        error,
        'Partner update'
      );
    }

    if (!data) {
      return sendError(
        res,
        404,
        'Partner record not found.',
        'PARTNER_NOT_FOUND'
      );
    }

    return res.json({
      success: true,
      message: 'Partner updated successfully.',
      partner: data,
    });
  } catch (error) {
    console.error('Partner update failed:', error);

    return sendError(
      res,
      500,
      'Unable to update partner.'
    );
  }
};

/**
 * DELETE PARTNER
 * DELETE /api/admin/partners/:id
 *
 * Requires partners.manage permission.
 */
export const deletePartner = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return sendError(
        res,
        400,
        'Invalid partner ID.'
      );
    }

    const { data, error } = await supabase
      .from(TABLE)
      .delete()
      .eq('id', id)
      .select('id')
      .maybeSingle();

    if (error) {
      return handleDatabaseError(
        res,
        error,
        'Partner deletion'
      );
    }

    if (!data) {
      return sendError(
        res,
        404,
        'Partner record not found.',
        'PARTNER_NOT_FOUND'
      );
    }

    return res.json({
      success: true,
      message: 'Partner deleted successfully.',
    });
  } catch (error) {
    console.error('Partner deletion failed:', error);

    return sendError(
      res,
      500,
      'Unable to delete partner.'
    );
  }
};
