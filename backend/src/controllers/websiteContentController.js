
import { randomUUID } from 'node:crypto';
import { supabase } from '../config/supabase.js';

const STORAGE_BUCKET = 'website-media';
const MAX_IMAGE_SIZE = 8 * 1024 * 1024;

const sendError = (res, status, message) =>
  res.status(status).json({ success: false, message });

const isValidKey = (key) =>
  /^[a-z0-9_-]{1,100}$/.test(String(key || ''));

const isValidContent = (content) =>
  content !== null &&
  typeof content === 'object' &&
  !Array.isArray(content);

const detectImageType = (buffer) => {
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return { mime: 'image/jpeg', extension: 'jpg' };
  }

  if (
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
    )
  ) {
    return { mime: 'image/png', extension: 'png' };
  }

  if (
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return { mime: 'image/webp', extension: 'webp' };
  }

  if (
    buffer.length >= 6 &&
    ['GIF87a', 'GIF89a'].includes(buffer.toString('ascii', 0, 6))
  ) {
    return { mime: 'image/gif', extension: 'gif' };
  }

  return null;
};

// PUBLIC: retrieve published website content.
export const getPublicWebsiteContent = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('website_content')
      .select('content_key,title,published_content,published_at')
      .eq('is_published', true)
      .order('content_key');

    if (error) throw error;

    const content = {};

    for (const item of data || []) {
      content[item.content_key] = {
        title: item.title,
        content: item.published_content,
        published_at: item.published_at,
      };
    }

    return res.json({ success: true, content });
  } catch (error) {
    console.error('Public website content error:', error);
    return sendError(res, 500, 'Unable to load website content.');
  }
};

// ADMIN: retrieve all content, including drafts.
export const getAdminWebsiteContent = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('website_content')
      .select('*')
      .order('content_key');

    if (error) throw error;

    return res.json({
      success: true,
      content: data || [],
    });
  } catch (error) {
    console.error('Admin website content error:', error);
    return sendError(res, 500, 'Unable to load content.');
  }
};

// ADMIN: create or update a draft.
export const saveWebsiteContent = async (req, res) => {
  try {
    const { key } = req.params;
    const { title, content } = req.body || {};

    if (!isValidKey(key)) {
      return sendError(res, 400, 'Invalid content section key.');
    }

    if (!title || typeof title !== 'string' || !title.trim()) {
      return sendError(res, 400, 'A section title is required.');
    }

    if (!isValidContent(content)) {
      return sendError(res, 400, 'Content must be a valid JSON object.');
    }

    const userId = req.user?.id || null;

    const { data: existing, error: findError } = await supabase
      .from('website_content')
      .select('id')
      .eq('content_key', key)
      .maybeSingle();

    if (findError) throw findError;

    let result;

    if (existing) {
      result = await supabase
        .from('website_content')
        .update({
          title: title.trim(),
          content,
          updated_by: userId,
          updated_at: new Date().toISOString(),
        })
        .eq('content_key', key)
        .select()
        .single();
    } else {
      result = await supabase
        .from('website_content')
        .insert({
          content_key: key,
          title: title.trim(),
          content,
          published_content: null,
          is_published: false,
          created_by: userId,
          updated_by: userId,
        })
        .select()
        .single();
    }

    if (result.error) throw result.error;

    return res.json({
      success: true,
      message: 'Draft saved successfully.',
      item: result.data,
    });
  } catch (error) {
    console.error('Save website content error:', error);
    return sendError(res, 500, 'Unable to save website content.');
  }
};

// ADMIN: publish the current draft.
export const publishWebsiteContent = async (req, res) => {
  try {
    const { key } = req.params;

    if (!isValidKey(key)) {
      return sendError(res, 400, 'Invalid content section key.');
    }

    const { data: existing, error: findError } = await supabase
      .from('website_content')
      .select('*')
      .eq('content_key', key)
      .maybeSingle();

    if (findError) throw findError;

    if (!existing) {
      return sendError(res, 404, 'Content section not found.');
    }

    if (!isValidContent(existing.content)) {
      return sendError(res, 400, 'The draft content is invalid.');
    }

    const { data, error } = await supabase
      .from('website_content')
      .update({
        published_content: existing.content,
        is_published: true,
        published_at: new Date().toISOString(),
        published_by: req.user?.id || null,
        updated_by: req.user?.id || null,
        updated_at: new Date().toISOString(),
      })
      .eq('content_key', key)
      .select()
      .single();

    if (error) throw error;

    return res.json({
      success: true,
      message: 'Content published successfully.',
      item: data,
    });
  } catch (error) {
    console.error('Publish website content error:', error);
    return sendError(res, 500, 'Unable to publish content.');
  }
};

// ADMIN: unpublish a section.
export const unpublishWebsiteContent = async (req, res) => {
  try {
    const { key } = req.params;

    if (!isValidKey(key)) {
      return sendError(res, 400, 'Invalid content section key.');
    }

    const { data, error } = await supabase
      .from('website_content')
      .update({
        is_published: false,
        updated_by: req.user?.id || null,
        updated_at: new Date().toISOString(),
      })
      .eq('content_key', key)
      .select()
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      return sendError(res, 404, 'Content section not found.');
    }

    return res.json({
      success: true,
      message: 'Content unpublished successfully.',
      item: data,
    });
  } catch (error) {
    console.error('Unpublish website content error:', error);
    return sendError(res, 500, 'Unable to unpublish content.');
  }
};

// ADMIN: upload an image to Supabase Storage.
export const uploadWebsiteImage = async (req, res) => {
  try {
    const section = String(req.body?.section || '').trim();

    if (!isValidKey(section)) {
      return sendError(res, 400, 'A valid content section is required.');
    }

    if (!req.file?.buffer) {
      return sendError(res, 400, 'Please select an image to upload.');
    }

    if (req.file.size > MAX_IMAGE_SIZE) {
      return sendError(res, 413, 'Image exceeds the 8MB upload limit.');
    }

    const imageType = detectImageType(req.file.buffer);

    if (!imageType) {
      return sendError(
        res,
        400,
        'Invalid image. Upload a JPG, PNG, WEBP or GIF file.'
      );
    }

    const now = new Date();
    const year = now.getUTCFullYear();
    const month = String(now.getUTCMonth() + 1).padStart(2, '0');

    const filePath =
      `${section}/${year}/${month}/${randomUUID()}.${imageType.extension}`;

    const { data, error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(filePath, req.file.buffer, {
        contentType: imageType.mime,
        cacheControl: '31536000',
        upsert: false,
      });

    if (error) throw error;

    const { data: publicData } = supabase.storage
      .from(STORAGE_BUCKET)
      .getPublicUrl(data.path);

    return res.status(201).json({
      success: true,
      message: 'Image uploaded successfully.',
      imageUrl: publicData.publicUrl,
      path: data.path,
      section,
    });
  } catch (error) {
    console.error('Website image upload error:', error);
    return sendError(res, 500, 'Unable to upload image.');
  }
};
