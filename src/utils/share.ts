import { Share } from 'react-native';

/** The public LauraTV website. Links opened there work for everyone, with or without the app. */
export const SITE_URL = 'https://lauratv-web.vercel.app';

export type ShareKind = 'movie' | 'tv' | 'anime';

export function titleLink(kind: ShareKind, id: number | string): string {
  return `${SITE_URL}/${kind}/${id}`;
}

/** Opens the system share sheet with a link to the title. Never throws. */
export async function shareTitle(kind: ShareKind, id: number | string, title: string): Promise<void> {
  const url = titleLink(kind, id);
  try {
    await Share.share({
      title,
      message: `Watch "${title}" on LauraTV\n${url}`,
      url,
    });
  } catch {
    // dismissed or unavailable
  }
}
