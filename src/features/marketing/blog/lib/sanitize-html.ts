import DOMPurify from 'dompurify';

/**
 * Blog content is HTML written by the platform owner. Before it is rendered publicly it goes through
 * DOMPurify: scripts, embeds, forms, inline styles, `on*` handlers and `javascript:`/`data:` URLs
 * (except `data:image/*` in `src`) are removed. DOMPurify needs a DOM, so on the server (SSR of
 * the client page) the HTML is reduced to plain text; the browser re-renders the sanitized HTML.
 */
const FORBID_TAGS = [
  'script', 'style', 'iframe', 'object', 'embed', 'link', 'meta', 'base', 'form', 'input', 'button',
  'textarea', 'select', 'frame', 'frameset', 'noscript', 'template', 'svg', 'math',
];
const FORBID_ATTR = ['style', 'srcset', 'action', 'formaction', 'xlink:href'];
/** http(s), mailto, tel, relative URLs and anchors; `data:` only on media tags (DOMPurify's DATA_URI_TAGS). */
const ALLOWED_URI_REGEXP = /^(?:(?:https?|mailto|tel):|[^a-z]|[a-z+.-]+(?:[^a-z+.\-:]|$))/i;

let hooked = false;
function purifier(): typeof DOMPurify {
  if (!hooked) {
    DOMPurify.addHook('afterSanitizeAttributes', (node) => {
      if (node.tagName === 'A') {
        node.setAttribute('rel', 'noopener noreferrer nofollow');
        if (/^https?:/i.test(node.getAttribute('href') ?? '')) node.setAttribute('target', '_blank');
        else if (node.getAttribute('target') === '_blank') node.removeAttribute('target');
      }
    });
    hooked = true;
  }
  return DOMPurify;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Posts written as plain text (no tags) become paragraphs; HTML posts are sanitized. */
export function blogContentHtml(content: string): string {
  if (/<[a-z][\s\S]*>/i.test(content)) return sanitizeHtml(content);
  return content
    .split(/\r?\n\s*\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${escapeHtml(p).replace(/\r?\n/g, '<br>')}</p>`)
    .join('');
}

export function sanitizeHtml(html: string): string {
  if (typeof window === 'undefined' || !DOMPurify.isSupported) {
    return escapeHtml(html.replace(/<[^>]*>/g, ''));
  }
  return purifier().sanitize(html, {
    USE_PROFILES: { html: true },
    FORBID_TAGS,
    FORBID_ATTR,
    ALLOWED_URI_REGEXP,
    ALLOW_UNKNOWN_PROTOCOLS: false,
  });
}
