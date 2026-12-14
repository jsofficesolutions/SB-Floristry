(function () {
  if (window.self === window.top) return;

  try {
    window.sessionStorage.setItem('sb_studio_visual', '1');
  } catch {
    // ignore storage access issues
  }

  let currentMode = 'edit';
  let activeHoverEl = null;
  let activeSelectedEl = null;
  let badgeEl = null;
  let latestDrafts = null;
  let latestPreviewBlobs = null;

  function extractOrigin(candidate) {
    try {
      return Origin.from(candidate);
    } catch (err) {
      if (typeof MessageEvent !== 'undefined' && candidate instanceof MessageEvent) {
        return Origin.from(candidate.origin);
      }
      throw err;
    }
  }

  function isSameOriginMessage(event) {
    try {
      if ('Origin' in globalThis) {
        return extractOrigin(event).isSameOrigin(Origin.from(self));
      }
      const eventUrl = new URL(event.origin);
      const selfUrl = new URL(window.location.href);
      return eventUrl.origin !== 'null' && eventUrl.origin === selfUrl.origin;
    } catch {
      return false;
    }
  }

  function postToParent(payload) {
    try {
      window.parent.postMessage(payload, window.location.origin);
    } catch {
      // ignore if parent window is unavailable
    }
  }

  function ensureStyles() {
    if (document.getElementById('sb-studio-bridge-styles')) return;
    const style = document.createElement('style');
    style.id = 'sb-studio-bridge-styles';
    style.textContent = `
      .reveal,
      .reveal-image,
      .reveal-gothic-image,
      .reveal-gothic-title {
        opacity: 1 !important;
        clip-path: none !important;
        transform: none !important;
        filter: none !important;
        letter-spacing: normal !important;
        transition: none !important;
      }
      html[data-cms-edit-mode="edit"] [data-cms-doc]:hover {
        outline: 2px dashed #C5A059 !important;
        outline-offset: 3px !important;
        cursor: pointer !important;
      }
      html[data-cms-edit-mode="edit"] [data-cms-selected="true"] {
        outline: 2px solid #D4AF37 !important;
        outline-offset: 3px !important;
        box-shadow: 0 0 0 4px rgba(197, 160, 89, 0.22) !important;
      }
      html[data-cms-edit-mode="edit"] [data-cms-editing="true"] {
        outline: 2px solid #D4AF37 !important;
        outline-offset: 4px !important;
        background-color: rgba(212, 175, 55, 0.12) !important;
        cursor: text !important;
      }
      #sb-studio-hover-badge {
        position: fixed;
        z-index: 2147483647;
        pointer-events: none;
        background: #0D0D0D;
        color: #F9F8F6;
        border: 1px solid #C5A059;
        padding: 4px 10px;
        font-family: 'Lato', system-ui, sans-serif;
        font-size: 11px;
        letter-spacing: 0.04em;
        line-height: 1.3;
        box-shadow: 0 6px 20px rgba(0, 0, 0, 0.35);
        display: none;
        white-space: nowrap;
      }
      #sb-studio-hover-badge .sb-badge-hint {
        color: #C5A059;
        margin-left: 6px;
        font-weight: 700;
      }
    `;
    document.head.appendChild(style);
  }

  function ensureBadge() {
    if (badgeEl && document.body.contains(badgeEl)) return badgeEl;
    badgeEl = document.createElement('div');
    badgeEl.id = 'sb-studio-hover-badge';
    document.body.appendChild(badgeEl);
    return badgeEl;
  }

  function hideBadge() {
    if (badgeEl) badgeEl.style.display = 'none';
  }

  function showBadgeFor(el) {
    if (currentMode !== 'edit' || !el) {
      hideBadge();
      return;
    }
    const badge = ensureBadge();
    const label = el.getAttribute('data-cms-label') || el.getAttribute('data-cms-path') || 'Editable';
    const kind = el.getAttribute('data-cms-kind') || 'text';
    const hint =
      kind === 'image'
        ? 'Click to change photo'
        : kind === 'link'
          ? 'Click to edit button'
          : 'Click to edit text';

    badge.textContent = '';
    const titleSpan = document.createElement('span');
    titleSpan.textContent = label;
    const hintSpan = document.createElement('span');
    hintSpan.className = 'sb-badge-hint';
    hintSpan.textContent = `• ${hint}`;
    badge.appendChild(titleSpan);
    badge.appendChild(hintSpan);
    badge.style.display = 'block';

    const rect = el.getBoundingClientRect();
    const top = Math.max(8, rect.top - 28);
    const left = Math.min(Math.max(8, rect.left), Math.max(8, window.innerWidth - 260));
    badge.style.top = `${top}px`;
    badge.style.left = `${left}px`;
  }

  function setMode(mode) {
    currentMode = mode === 'browse' ? 'browse' : 'edit';
    document.documentElement.dataset.cmsEditMode = currentMode;
    if (currentMode === 'browse') {
      hideBadge();
      clearSelection();
    }
  }

  function clearSelection() {
    document.querySelectorAll('[data-cms-selected="true"]').forEach((node) => {
      node.removeAttribute('data-cms-selected');
    });
    activeSelectedEl = null;
  }

  function selectElement(el) {
    clearSelection();
    if (!el) return;
    el.setAttribute('data-cms-selected', 'true');
    activeSelectedEl = el;
  }

  function getByPath(obj, dotPath) {
    if (!obj || typeof dotPath !== 'string') return undefined;
    const parts = dotPath.split('.');
    let cur = obj;
    for (const part of parts) {
      if (cur == null || typeof cur !== 'object') return undefined;
      cur = cur[part];
    }
    return cur;
  }

  function resolveLocationTokens(str, drafts) {
    if (typeof str !== 'string') return '';
    const locMatch = window.location.pathname.match(/^\/locations\/([^/]+)/);
    if (!locMatch) return str;
    const slug = locMatch[1];
    const towns = drafts?.['pages/locations']?.towns;
    const townObj = Array.isArray(towns) ? towns.find((t) => t.slug === slug) : null;
    if (!townObj) return str;
    return str
      .replace(/\{town\}/g, townObj.town || '')
      .replace(/\{countyOrRegion\}/g, townObj.countyOrRegion || '')
      .replace(/\{postcodes\}/g, townObj.postcodes || '');
  }

  function applyDrafts(drafts, previewBlobs) {
    latestDrafts = drafts || latestDrafts;
    latestPreviewBlobs = previewBlobs || latestPreviewBlobs;
    if (!latestDrafts) return;

    const nodes = document.querySelectorAll('[data-cms-doc][data-cms-path]');
    nodes.forEach((el) => {
      const docId = el.getAttribute('data-cms-doc');
      const dotPath = el.getAttribute('data-cms-path');
      const kind = el.getAttribute('data-cms-kind') || 'text';
      if (!docId || !dotPath) return;

      const docData = latestDrafts[docId];
      if (!docData) return;
      const val = getByPath(docData, dotPath);
      if (val === undefined) return;

      if (kind === 'text') {
        if (el === document.activeElement && el.isContentEditable) return;
        let nextText = String(val ?? '');
        if (docId === 'pages/locations' && dotPath.startsWith('template.')) {
          nextText = resolveLocationTokens(nextText, latestDrafts);
        }
        if (el.textContent !== nextText) {
          el.textContent = nextText;
        }
      } else if (kind === 'image' && val && typeof val === 'object') {
        const rawSrc = typeof val.src === 'string' ? val.src : '';
        const previewSrc =
          latestPreviewBlobs && rawSrc && latestPreviewBlobs[rawSrc]
            ? latestPreviewBlobs[rawSrc]
            : rawSrc;
        if (previewSrc && el.getAttribute('src') !== previewSrc) {
          el.setAttribute('src', previewSrc);
        }
        if (typeof val.alt === 'string') {
          el.setAttribute('alt', val.alt);
        }
        if (typeof val.position === 'string' && val.position.trim()) {
          el.style.objectPosition = val.position.trim();
        }
      } else if (kind === 'link' && val && typeof val === 'object') {
        if (typeof val.href === 'string' && el.tagName === 'A') {
          el.setAttribute('href', val.href);
        }
        if (typeof val.label === 'string' && el.children.length === 0) {
          el.textContent = val.label;
        }
      }
    });
  }

  function bindDocumentListeners() {
    if (document.documentElement.dataset.sbBridgeBound === 'true') return;
    document.documentElement.dataset.sbBridgeBound = 'true';

    document.addEventListener(
      'pointermove',
      (e) => {
        if (currentMode !== 'edit') return;
        const target = e.target instanceof Element ? e.target.closest('[data-cms-doc]') : null;
        if (target !== activeHoverEl) {
          activeHoverEl = target;
          if (target) showBadgeFor(target);
          else hideBadge();
        }
      },
      true
    );

    document.addEventListener('scroll', () => {
      if (activeHoverEl && currentMode === 'edit') {
        showBadgeFor(activeHoverEl);
      }
    }, true);

    document.addEventListener(
      'click',
      (e) => {
        if (currentMode !== 'edit') return;
        const target = e.target instanceof Element ? e.target : null;
        if (!target) return;

        const cmsEl = target.closest('[data-cms-doc]');
        if (cmsEl) {
          if (cmsEl.isContentEditable) return;
          e.preventDefault();
          e.stopPropagation();
          selectElement(cmsEl);
          postToParent({
            type: 'CMS_SELECT',
            docId: cmsEl.getAttribute('data-cms-doc'),
            path: cmsEl.getAttribute('data-cms-path'),
            kind: cmsEl.getAttribute('data-cms-kind') || 'text',
            label: cmsEl.getAttribute('data-cms-label') || cmsEl.getAttribute('data-cms-path'),
          });
          return;
        }

        // Prevent accidental navigation or form submission in edit mode
        if (target.closest('a') || target.closest('button[type="submit"]')) {
          e.preventDefault();
          e.stopPropagation();
        }
      },
      true
    );

    document.addEventListener(
      'submit',
      (e) => {
        if (currentMode === 'edit') {
          e.preventDefault();
          e.stopPropagation();
        }
      },
      true
    );

    document.addEventListener(
      'dblclick',
      (e) => {
        if (currentMode !== 'edit') return;
        const target = e.target instanceof Element ? e.target.closest('[data-cms-doc]') : null;
        if (!target) return;
        if ((target.getAttribute('data-cms-kind') || 'text') !== 'text') return;
        if (target.children.length > 0) return;

        e.preventDefault();
        e.stopPropagation();

        try {
          target.contentEditable = 'plaintext-only';
        } catch {
          target.contentEditable = 'true';
        }
        target.setAttribute('data-cms-editing', 'true');
        target.focus();

        const onPaste = (pe) => {
          pe.preventDefault();
          const text = pe.clipboardData ? pe.clipboardData.getData('text/plain') : '';
          document.execCommand('insertText', false, text);
        };

        const onInput = () => {
          postToParent({
            type: 'CMS_INLINE_EDIT',
            docId: target.getAttribute('data-cms-doc'),
            path: target.getAttribute('data-cms-path'),
            value: target.textContent || '',
          });
        };

        const onKeyDown = (ke) => {
          if (ke.key === 'Escape') {
            target.blur();
          } else if (ke.key === 'Enter' && /^H[1-6]|SPAN|A|BUTTON$/.test(target.tagName)) {
            ke.preventDefault();
            target.blur();
          }
        };

        const onBlur = () => {
          target.removeAttribute('contenteditable');
          target.removeAttribute('data-cms-editing');
          target.removeEventListener('paste', onPaste);
          target.removeEventListener('input', onInput);
          target.removeEventListener('keydown', onKeyDown);
          target.removeEventListener('blur', onBlur);
        };

        target.addEventListener('paste', onPaste);
        target.addEventListener('input', onInput);
        target.addEventListener('keydown', onKeyDown);
        target.addEventListener('blur', onBlur);
      },
      true
    );

    window.addEventListener('message', (event) => {
      if (!isSameOriginMessage(event)) return;
      const msg = event.data;
      if (!msg || typeof msg !== 'object') return;

      if (msg.type === 'CMS_SET_MODE') {
        setMode(msg.mode);
      } else if (msg.type === 'CMS_APPLY_DRAFTS') {
        applyDrafts(msg.drafts, msg.previewBlobs);
      } else if (msg.type === 'CMS_HIGHLIGHT') {
        const selector = `[data-cms-doc="${CSS.escape(String(msg.docId || ''))}"][data-cms-path="${CSS.escape(String(msg.path || ''))}"]`;
        const match = document.querySelector(selector);
        if (match) {
          selectElement(match);
          match.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
    });
  }

  function initOnPage() {
    ensureStyles();
    ensureBadge();
    setMode(currentMode);
    bindDocumentListeners();
    if (latestDrafts) {
      applyDrafts(latestDrafts, latestPreviewBlobs);
    }
    postToParent({
      type: 'CMS_BRIDGE_READY',
      pathname: window.location.pathname,
    });
  }

  document.addEventListener('astro:page-load', initOnPage);
  if (document.readyState === 'complete' || document.readyState === 'interactive') {
    initOnPage();
  } else {
    document.addEventListener('DOMContentLoaded', initOnPage);
  }
})();
