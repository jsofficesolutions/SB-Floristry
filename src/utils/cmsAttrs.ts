export interface CmsAttrs {
  'data-cms-doc': string;
  'data-cms-path': string;
  'data-cms-kind': 'text' | 'image' | 'link';
  'data-cms-label'?: string;
}

export function cmsText(docId: string, path: string, label?: string): CmsAttrs {
  return {
    'data-cms-doc': docId,
    'data-cms-path': path,
    'data-cms-kind': 'text',
    ...(label ? { 'data-cms-label': label } : {}),
  };
}

export function cmsImage(docId: string, path: string, label?: string): CmsAttrs {
  return {
    'data-cms-doc': docId,
    'data-cms-path': path,
    'data-cms-kind': 'image',
    ...(label ? { 'data-cms-label': label } : {}),
  };
}

export function cmsLink(docId: string, path: string, label?: string): CmsAttrs {
  return {
    'data-cms-doc': docId,
    'data-cms-path': path,
    'data-cms-kind': 'link',
    ...(label ? { 'data-cms-label': label } : {}),
  };
}

/**
 * Replace `{key}` placeholders in location templates safely.
 */
export function resolveTemplate(str: string, vars: Record<string, string>): string {
  if (typeof str !== 'string') return '';
  return str.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, key) =>
    Object.prototype.hasOwnProperty.call(vars, key) ? vars[key] : match
  );
}
