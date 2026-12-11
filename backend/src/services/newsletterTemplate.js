const escapeHtml = (value = '') => {
  return String(value ?? '').replace(/[&<>"']/g, (character) => {
    const entities = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };

    return entities[character];
  });
};

// ==========================================
// URL VALIDATION
// ==========================================

const getSafeUrl = (value) => {
  if (typeof value !== 'string' || !value.trim()) {
    return '';
  }

  try {
    const parsed = new URL(value.trim());

    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return '';
    }

    // Reject URLs containing embedded credentials.
    if (parsed.username || parsed.password) {
      return '';
    }

    return parsed.toString();
  } catch {
    return '';
  }
};

// ==========================================
// BRAND ASSETS
// ==========================================

// Email images must load from a public web address. The globe GIF lives in
// the website's public/images/email folder, so it is served by the live site.
// Set PUBLIC_SITE_URL (e.g. http://localhost:5173 while developing) to change
// where it is loaded from.
const SITE_URL = (
  process.env.PUBLIC_SITE_URL?.trim() || 'https://www.alkebulan-global.com'
).replace(/\/+$/, '');

const GLOBE_IMAGE_URL = getSafeUrl(`${SITE_URL}/images/email/globe.gif`);

// Rotating gold globe beside the brand name. Animated GIFs play in Gmail,
// Apple Mail and Outlook on the web; Outlook desktop shows the first frame.
const renderHeaderGlobe = () =>
  GLOBE_IMAGE_URL
    ? `
      <td
        width="72"
        valign="middle"
        style="width:72px;padding:0 18px 0 0;"
      >
        <img
          src="${escapeHtml(GLOBE_IMAGE_URL)}"
          alt=""
          width="72"
          height="72"
          style="
            display:block;
            width:72px;
            height:72px;
            border:0;
            outline:none;
            text-decoration:none;
          "
        />
      </td>
    `
    : '';

// ==========================================
// TEXT FORMATTING
// ==========================================

const formatTextAsHtml = (value = '') => {
  return String(value ?? '')
    .split(/\n{2,}/)
    .map((paragraph) => {
      const safeParagraph = escapeHtml(
        paragraph.trim()
      ).replace(/\n/g, '<br>');

      if (!safeParagraph) return '';

      return `
        <p style="margin:0 0 16px;line-height:1.7;">
          ${safeParagraph}
        </p>
      `;
    })
    .filter(Boolean)
    .join('');
};

const formatTextAsPlainText = (value = '') => {
  return String(value ?? '')
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .join('\n\n');
};

// ==========================================
// IMAGE HANDLING
// ==========================================

const getImageUrl = (image) => {
  if (typeof image === 'string') {
    return getSafeUrl(image);
  }

  if (!image || typeof image !== 'object') {
    return '';
  }

  return getSafeUrl(
    image.url ||
    image.src ||
    image.image_url ||
    ''
  );
};

const renderImages = (images = []) => {
  if (!Array.isArray(images)) return '';

  return images
    .map((image) => {
      const imageUrl = getImageUrl(image);

      if (!imageUrl) return '';

      const alt =
        typeof image === 'object'
          ? image.alt || image.caption || 'Newsletter image'
          : 'Newsletter image';

      const caption =
        typeof image === 'object'
          ? image.caption || ''
          : '';

      return `
        <div style="margin:0 0 24px;">

          <img
            src="${escapeHtml(imageUrl)}"
            alt="${escapeHtml(alt)}"
            width="540"
            style="
              display:block;
              width:100%;
              max-width:540px;
              height:auto;
              border:0;
              border-radius:6px;
            "
          />

          ${
            caption
              ? `
                <p style="
                  margin:8px 0 0;
                  color:#777;
                  font-size:12px;
                  line-height:1.5;
                ">
                  ${escapeHtml(caption)}
                </p>
              `
              : ''
          }

        </div>
      `;
    })
    .filter(Boolean)
    .join('');
};

const formatImagesAsPlainText = (images = []) => {
  if (!Array.isArray(images)) return '';

  return images
    .map((image) => {
      const url = getImageUrl(image);

      if (!url) return '';

      const caption =
        typeof image === 'object'
          ? image.caption || ''
          : '';

      return caption
        ? `${String(caption)}\n${url}`
        : url;
    })
    .filter(Boolean)
    .join('\n\n');
};

// ==========================================
// SECTION HANDLING
// ==========================================

const getSectionContent = (section) => {
  return (
    section?.content ||
    section?.text ||
    section?.html ||
    ''
  );
};

// Brand colours
const NAVY = '#071426';
const NAVY_INK = '#10213a';
const GOLD = '#d8b66a';
const GOLD_DARK = '#a47e3c';

// Width of the content column inside the 600px email (600 - 2 x 30 padding).
const CONTENT_WIDTH = 540;
const GALLERY_GAP = 12;

const renderImageTag = (image, width) => `
  <img
    src="${escapeHtml(image.url)}"
    alt="${escapeHtml(image.alt || image.caption || 'Newsletter image')}"
    width="${width}"
    style="
      display:block;
      width:100%;
      max-width:${width}px;
      height:auto;
      border:0;
      border-radius:6px;
    "
  />
`;

const renderCaption = (caption) =>
  caption
    ? `
      <p style="margin:8px 0 0;color:#777;font-size:12px;line-height:1.5;">
        ${escapeHtml(caption)}
      </p>
    `
    : '';

const renderImageSection = (section) => {
  const url = getSafeUrl(section.url);
  if (!url) return '';

  const image = { ...section, url };
  const link = getSafeUrl(section.link);
  const tag = renderImageTag(image, CONTENT_WIDTH);

  return `
    <div style="margin:0 0 24px;">
      ${link ? `<a href="${escapeHtml(link)}" target="_blank">${tag}</a>` : tag}
      ${renderCaption(section.caption)}
    </div>
  `;
};

// Email clients ignore CSS grid/flex, so galleries are built as tables.
const renderGallerySection = (section) => {
  const images = (Array.isArray(section.images) ? section.images : [])
    .map((image) => ({ ...image, url: getSafeUrl(image?.url) }))
    .filter((image) => image.url);

  if (!images.length) return '';

  const columns = [1, 2, 3].includes(Number(section.columns))
    ? Number(section.columns)
    : 2;

  const cellWidth = Math.floor(
    (CONTENT_WIDTH - GALLERY_GAP * (columns - 1)) / columns
  );

  const rows = [];

  for (let start = 0; start < images.length; start += columns) {
    const cells = images.slice(start, start + columns).map((image, index) => `
      <td
        width="${cellWidth}"
        valign="top"
        style="
          width:${cellWidth}px;
          padding:0 0 ${GALLERY_GAP}px ${index === 0 ? 0 : GALLERY_GAP}px;
        "
      >
        ${renderImageTag(image, cellWidth)}
        ${renderCaption(image.caption)}
      </td>
    `);

    // Pad the last row so images keep the same width.
    while (cells.length < columns) {
      cells.push(`<td width="${cellWidth}" style="width:${cellWidth}px;padding-left:${GALLERY_GAP}px;"></td>`);
    }

    rows.push(`<tr>${cells.join('')}</tr>`);
  }

  return `
    <table
      role="presentation"
      width="100%"
      cellspacing="0"
      cellpadding="0"
      border="0"
      style="margin:0 0 ${24 - GALLERY_GAP}px;border-collapse:collapse;"
    >
      ${rows.join('')}
    </table>
  `;
};

// "Bulletproof" button: a table cell, so Outlook shows the background.
const renderButtonSection = (section) => {
  const url = getSafeUrl(section.url);
  const label = String(section.label || '').trim();
  if (!url || !label) return '';

  return `
    <table
      role="presentation"
      cellspacing="0"
      cellpadding="0"
      border="0"
      style="margin:4px 0 28px;"
    >
      <tr>
        <td
          align="center"
          bgcolor="${GOLD}"
          style="border-radius:6px;background:${GOLD};"
        >
          <a
            href="${escapeHtml(url)}"
            target="_blank"
            style="
              display:inline-block;
              padding:13px 26px;
              color:${NAVY};
              font-size:15px;
              font-weight:700;
              text-decoration:none;
              border-radius:6px;
            "
          >
            ${escapeHtml(label)}
          </a>
        </td>
      </tr>
    </table>
  `;
};

const renderDividerSection = () => `
  <hr style="margin:8px 0 28px;border:0;border-top:1px solid #e3e3e3;" />
`;

const renderSections = (sections = []) => {
  if (!Array.isArray(sections)) return '';

  return sections
    .map((section) => {
      if (!section || typeof section !== 'object') {
        return '';
      }

      switch (section.type) {
        case 'image':
          return renderImageSection(section);
        case 'gallery':
          return renderGallerySection(section);
        case 'button':
          return renderButtonSection(section);
        case 'divider':
          return renderDividerSection();
        default:
          break;
      }

      const title = String(
        section.title || ''
      ).trim();

      // Section HTML is deliberately treated as text.
      // Raw HTML supplied through the editor is never rendered.

      const sectionContent = getSectionContent(section);

      if (
        !title &&
        !String(sectionContent).trim()
      ) {
        return '';
      }

      return `
        <div style="margin:0 0 26px;">

          ${
            title
              ? `
                <h3 style="
                  margin:0 0 12px;
                  color:${NAVY_INK};
                  font-size:18px;
                  line-height:1.4;
                ">
                  ${escapeHtml(title)}
                </h3>
              `
              : ''
          }

          <div style="
            color:#444;
            font-size:15px;
            line-height:1.7;
          ">
            ${formatTextAsHtml(sectionContent)}
          </div>

        </div>
      `;
    })
    .filter(Boolean)
    .join('');
};

const formatSectionsAsPlainText = (sections = []) => {
  if (!Array.isArray(sections)) return '';

  return sections
    .map((section) => {
      if (!section || typeof section !== 'object') {
        return '';
      }

      switch (section.type) {
        case 'image':
          return formatImagesAsPlainText([section]);
        case 'gallery':
          return formatImagesAsPlainText(section.images);
        case 'button': {
          const url = getSafeUrl(section.url);
          return url && section.label ? `${String(section.label).trim()}: ${url}` : '';
        }
        case 'divider':
          return '----------';
        default:
          break;
      }

      const sectionTitle = String(
        section.title || ''
      ).trim();

      const sectionContent = formatTextAsPlainText(
        getSectionContent(section)
      );

      return [sectionTitle, sectionContent]
        .filter(Boolean)
        .join('\n\n');
    })
    .filter(Boolean)
    .join('\n\n');
};

// ==========================================
// MAIN NEWSLETTER EMAIL BUILDER
// ==========================================

export const buildCampaignEmail = ({
  subject = '',
  content = '',
  title = '',
  preview_text = '',
  previewText = '',
  images = [],
  sections = [],
  unsubscribeUrl = '',
} = {}) => {
  const cleanSubject = String(
    subject || ''
  ).trim();

  const cleanTitle = String(
    title || cleanSubject
  ).trim();

  const cleanContent = String(
    content ?? ''
  );

  const cleanPreview = String(
    preview_text || previewText || ''
  ).trim();

  const safeTitle = escapeHtml(cleanTitle);
  const safePreview = escapeHtml(cleanPreview);

  const safeUnsubscribeUrl = getSafeUrl(
    unsubscribeUrl
  );

  // Generate HTML content.

  const formattedContent = formatTextAsHtml(
    cleanContent
  );

  const formattedImages = renderImages(images);

  const formattedSections = renderSections(
    sections
  );

  // Generate plain-text content.

  const plainTextContent = formatTextAsPlainText(
    cleanContent
  );

  const plainTextImages = formatImagesAsPlainText(
    images
  );

  const plainTextSections = formatSectionsAsPlainText(
    sections
  );

  // ==========================================
  // PLAIN-TEXT EMAIL
  // ==========================================

  const textParts = [
    cleanTitle,
    plainTextContent,
    plainTextImages,
    plainTextSections,
    'Alkebulan Global LLC',
    'Strategic Commerce & Development',
    'Global Partners. Real Impact.',
  ].filter(Boolean);

  if (safeUnsubscribeUrl) {
    textParts.push(
      'Unsubscribe from Alkebulan Global updates:',
      safeUnsubscribeUrl
    );
  }

  const text = textParts.join('\n\n');

  // ==========================================
  // HTML EMAIL
  // ==========================================

  const html = `
    <!DOCTYPE html>
    <html lang="en">

      <head>
        <meta charset="UTF-8" />

        <meta
          name="viewport"
          content="width=device-width, initial-scale=1.0"
        />

        <meta
          name="color-scheme"
          content="light"
        />

        <title>${safeTitle}</title>
      </head>

      <body style="
        margin:0;
        padding:0;
        background:#eef1f5;
        font-family:Arial,Helvetica,sans-serif;
        color:#222;
      ">

        <!-- Preview text -->

        <div style="
          display:none;
          max-height:0;
          overflow:hidden;
          opacity:0;
          color:transparent;
          visibility:hidden;
          mso-hide:all;
        ">
          ${safePreview}
        </div>

        <table
          role="presentation"
          width="100%"
          cellspacing="0"
          cellpadding="0"
          border="0"
          style="
            background:#eef1f5;
            padding:30px 12px;
          "
        >

          <tr>
            <td align="center">

              <table
                role="presentation"
                width="600"
                cellspacing="0"
                cellpadding="0"
                border="0"
                style="
                  max-width:600px;
                  width:100%;
                  background:#ffffff;
                  border-collapse:collapse;
                "
              >

                <!-- HEADER -->

                <tr>
                  <td
                    bgcolor="${NAVY}"
                    style="
                      padding:28px 30px;
                      background:${NAVY};
                      color:#ffffff;
                    "
                  >

                    <table
                      role="presentation"
                      cellspacing="0"
                      cellpadding="0"
                      border="0"
                    >
                      <tr>

                        ${renderHeaderGlobe()}

                        <td valign="middle">

                          <h1 style="
                            margin:0;
                            font-size:24px;
                            font-weight:700;
                            color:#ffffff;
                          ">
                            Alkebulan Global
                          </h1>

                          <p style="
                            margin:8px 0 0;
                            font-size:13px;
                            color:${GOLD};
                            letter-spacing:0.5px;
                          ">
                            Strategic Commerce &amp; Development
                          </p>

                        </td>

                      </tr>
                    </table>

                  </td>
                </tr>

                <!-- GOLD ACCENT LINE -->

                <tr>
                  <td
                    height="4"
                    bgcolor="${GOLD}"
                    style="height:4px;line-height:4px;font-size:0;background:${GOLD};"
                  >&nbsp;</td>
                </tr>

                <!-- MAIN CONTENT -->

                <tr>
                  <td style="
                    padding:35px 30px;
                    color:#263247;
                  ">

                    <h2 style="
                      margin:0 0 20px;
                      font-size:22px;
                      line-height:1.4;
                      color:${NAVY_INK};
                    ">
                      ${safeTitle}
                    </h2>

                    <div style="
                      font-size:15px;
                      line-height:1.7;
                      color:#444;
                    ">
                      ${formattedContent}
                    </div>

                    ${formattedImages}

                    ${formattedSections}

                  </td>
                </tr>

                <!-- FOOTER -->

                <tr>
                  <td style="
                    padding:24px 30px;
                    background:#f7f7f7;
                    font-size:12px;
                    line-height:1.6;
                    color:#666;
                  ">

                    <p style="margin:0 0 10px;">
                      You are receiving this email because you subscribed
                      to Alkebulan Global updates.
                    </p>

                    ${
                      safeUnsubscribeUrl
                        ? `
                          <p style="margin:0 0 12px;">

                            <a
                              href="${escapeHtml(safeUnsubscribeUrl)}"
                              style="
                                color:${NAVY};
                                text-decoration:underline;
                              "
                            >
                              Unsubscribe from these updates
                            </a>

                          </p>
                        `
                        : ''
                    }

                    <p style="margin:0 0 8px;">
                      <strong>Alkebulan Global LLC</strong>
                    </p>

                    <p style="margin:0 0 8px;">
                      Strategic Commerce &amp; Development
                    </p>

                    <p style="margin:0 0 8px;">
                      Global Partners. Real Impact.
                    </p>

                    <p style="margin:0 0 8px;">

                      <a
                        href="https://alkebulan-global.com"
                        style="color:${GOLD_DARK};font-weight:bold;"
                      >
                        www.alkebulan-global.com
                      </a>

                    </p>

                    <p style="margin:12px 0 0;">
                      &copy; ${new Date().getFullYear()}
                      Alkebulan Global LLC. All rights reserved.
                    </p>

                  </td>
                </tr>

              </table>

            </td>
          </tr>

        </table>

      </body>
    </html>
  `;

  return {
    subject: cleanSubject,
    html,
    text,
  };
}; 