let domPurifyPromise: Promise<typeof import('dompurify')['default']> | null = null;

function loadDOMPurify() {
  domPurifyPromise ??= import('dompurify').then((mod) => mod.default);
  return domPurifyPromise;
}

const ALLOWED_ELEMENTS = ['p', 'b', 'i', 'strong', 'em', 'ul', 'ol', 'li', 'br', 'span'];
const ALLOWED_ATTRS = ['title', 'class'];

export async function safeSetHTML(el: HTMLElement, html: string): Promise<void> {
  if ('setHTML' in Element.prototype) {
    (el as HTMLElement & { setHTML: (h: string, opts?: unknown) => void }).setHTML(html, {
      sanitizer: { elements: ALLOWED_ELEMENTS, attributes: ALLOWED_ATTRS },
    });
  } else {
    const DOMPurify = await loadDOMPurify();
    el.innerHTML = DOMPurify.sanitize(html, {
      ALLOWED_TAGS: [...ALLOWED_ELEMENTS, '#text'],
      ALLOWED_ATTR: ALLOWED_ATTRS,
      ALLOW_ARIA_ATTR: false,
      ALLOW_DATA_ATTR: false,
      KEEP_CONTENT: false,
    });
  }
}
