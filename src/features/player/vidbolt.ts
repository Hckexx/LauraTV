import { VIDBOLT_ORIGIN } from '../../services/media-api/providers';

export type VidboltOption = {
  option: string;
  value: string;
  label: string;
  group?: string;
  selected?: boolean;
};

export type VidboltPanel = {
  options: VidboltOption[];
  initialGroup?: string;
};

export type VidboltTab = { name: string; rows: VidboltOption[] };

const PLAYER_FRAME_ID = 'vidbolt-player';

/** Adds the player flags the app relies on (autoplay + native settings sheet). */
export function withVidboltFlags(url: string): string {
  const separator = url.includes('?') ? '&' : '?';
  return `${url}${separator}autoPlay=true&mobileSheets=true`;
}

/**
 * Vidbolt is embedded exactly as documented (an <iframe> inside a host page) so
 * that `mobile-panel` / `mobile-option` messages travel between the player and
 * the app. The host page forwards every message to React Native through the
 * existing progress bridge.
 */
export function buildVidboltHtml(src: string): string {
  const safeSrc = src.replace(/"/g, '&quot;');
  return `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
<style>
  html, body { margin: 0; padding: 0; width: 100%; height: 100%; background: #000; overflow: hidden; }
  iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; }
</style>
</head>
<body>
<iframe
  id="${PLAYER_FRAME_ID}"
  src="${safeSrc}"
  width="100%"
  height="100%"
  frameborder="0"
  allowfullscreen
  allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
></iframe>
</body>
</html>`;
}

export const VIDBOLT_BASE_URL = VIDBOLT_ORIGIN;

/** Parses a raw bridge message; returns the panel payload for `mobile-panel` events. */
export function parseVidboltPanelMessage(raw: string, expectedHost = 'vidbolt.pro'): VidboltPanel | null {
  try {
    const envelope = JSON.parse(raw) as { kind?: string; origin?: string; data?: unknown };
    if (envelope?.kind !== 'lauratv-provider-message') return null;
    if (envelope.origin && new URL(envelope.origin).hostname !== expectedHost) return null;
    const data = (typeof envelope.data === 'string' ? JSON.parse(envelope.data) : envelope.data) as
      | { type?: string; options?: unknown; initialGroup?: string }
      | undefined;
    if (!data || typeof data !== 'object' || data.type !== 'mobile-panel') return null;
    if (!Array.isArray(data.options)) return null;
    const options = data.options.filter(
      (row): row is VidboltOption =>
        !!row && typeof row === 'object' &&
        typeof (row as VidboltOption).option === 'string' &&
        typeof (row as VidboltOption).label === 'string',
    ).map((row) => ({ ...row, value: String(row.value) }));
    return { options, initialGroup: typeof data.initialGroup === 'string' ? data.initialGroup : undefined };
  } catch {
    return null;
  }
}

export function groupVidboltOptions(options: VidboltOption[]): VidboltTab[] {
  const map = new Map<string, VidboltOption[]>();
  for (const row of options) {
    const name = row.group || 'Options';
    const list = map.get(name) ?? [];
    list.push(row);
    map.set(name, list);
  }
  return Array.from(map, ([name, rows]) => ({ name, rows }));
}

/** JS to inject into the host page: tells the player to apply the chosen row. */
export function buildVidboltOptionScript(row: Pick<VidboltOption, 'option' | 'value'>): string {
  const message = JSON.stringify({ type: 'mobile-option', option: row.option, value: row.value });
  return `(function(){try{var f=document.getElementById('${PLAYER_FRAME_ID}');if(f&&f.contentWindow){f.contentWindow.postMessage(${message},'${VIDBOLT_ORIGIN}');}}catch(e){}})();true;`;
}
