import type { Provider, ProviderId } from '../../types/provider';

const isValidSeason = (s: number | undefined | null): s is number =>
  s !== undefined && s !== null && Number.isInteger(s) && s >= 0;

const isValidEpisode = (e: number | undefined | null): e is number =>
  e !== undefined && e !== null && Number.isInteger(e) && e >= 1;

export const VIDBOLT_ORIGIN = 'https://vidbolt.pro';
// Player accent follows the app theme (amber), without the leading '#'.
export const VIDBOLT_THEME = 'e5b869';

/** Every server the app has ever known (old saved ids stay valid). Not all of them are shown. */
export const allProviders: Provider[] = [
  {
    id: 'bingeapi',
    name: 'Selene',
    baseDomain: 'bingeapi.st',
    getUrl: (id, type, season, episode) => {
      // Takes TMDB ids. The app owns "Next episode", so no autonext handling is needed here.
      const q = 'color=e5b869';
      if (type === 'movie') return `https://bingeapi.st/embed/movie/${id}?${q}`;
      if (type === 'tv' && isValidSeason(season) && isValidEpisode(episode)) return `https://bingeapi.st/embed/tv/${id}/${season}/${episode}?${q}`;
      return `https://bingeapi.st/embed/tv/${id}?${q}`;
    },
  },
  {
    id: 'cinesrc',
    name: 'Nyx',
    baseDomain: 'cinesrc.st',
    getUrl: (id, type, season, episode) => {
      // autonext=false: the app owns "Next episode", so the player must not navigate by itself.
      const q = 'color=%23e5b869&autonext=false&continueprompt=false';
      if (type === 'movie') return `https://cinesrc.st/embed/movie/${id}?${q}`;
      if (type === 'tv' && isValidSeason(season) && isValidEpisode(episode)) return `https://cinesrc.st/embed/tv/${id}?s=${season}&e=${episode}&${q}`;
      return `https://cinesrc.st/embed/tv/${id}?${q}`;
    },
  },
  {
    id: 'vidbolt',
    name: 'Helios',
    baseDomain: 'vidbolt.pro',
    getUrl: (id, type, season, episode) => {
      const theme = `theme=${VIDBOLT_THEME}`;
      // MAL (anime) ids: https://vidbolt.pro/anime/mal/{malId}/{episode}
      if (type === 'mal' || type === 'anime') {
        const ep = isValidEpisode(episode) ? episode : 1;
        return `${VIDBOLT_ORIGIN}/anime/mal/${id}/${ep}?${theme}`;
      }
      if (type === 'movie') return `${VIDBOLT_ORIGIN}/movie/${id}?${theme}`;
      if (type === 'tv' && isValidSeason(season) && isValidEpisode(episode)) {
        return `${VIDBOLT_ORIGIN}/tv/${id}/${season}/${episode}?${theme}`;
      }
      return `${VIDBOLT_ORIGIN}/tv/${id}?${theme}`;
    },
    animeUrl: (malId, episode) => `${VIDBOLT_ORIGIN}/anime/mal/${malId}/${isValidEpisode(episode) ? episode : 1}?theme=${VIDBOLT_THEME}`,
  },
  {
    id: 'embedmaster',
    name: 'Apollo',
    baseDomain: 'embedmaster.link',
    getUrl: (id, type, season, episode) => {
      if (type === 'movie') return `https://embedmaster.link/movie/${id}`;
      if (type === 'tv' && isValidSeason(season) && isValidEpisode(episode)) return `https://embedmaster.link/tv/${id}/${season}/${episode}`;
      return `https://embedmaster.link/tv/${id}`;
    },
  },
  {
    id: 'erebus',
    name: 'Erebus',
    baseDomain: 'vidcore.org',
    getUrl: (id, type, season, episode) => {
      const q = `theme=${VIDBOLT_THEME}&autoplay=true`;
      if (type === 'movie') return `https://vidcore.org/movie/${id}?${q}`;
      if (type === 'tv' && isValidSeason(season) && isValidEpisode(episode)) return `https://vidcore.org/tv/${id}/${season}/${episode}?${q}`;
      return `https://vidcore.org/tv/${id}?${q}`;
    },
  },
  {
    id: 'vidlink',
    name: 'Hermes',
    baseDomain: 'vidlink.pro',
    getUrl: (id, type, season, episode) => {
      if (type === 'movie') return `https://vidlink.pro/movie/${id}`;
      if (type === 'tv' && isValidSeason(season) && isValidEpisode(episode)) return `https://vidlink.pro/tv/${id}/${season}/${episode}`;
      return `https://vidlink.pro/tv/${id}`;
    },
  },
  {
    id: 'poseidon',
    name: 'Poseidon',
    baseDomain: 'vidking.net',
    getUrl: (id, type, season, episode) => {
      if (type === 'movie') return `https://www.vidking.net/embed/movie/${id}`;
      if (type === 'tv' && isValidSeason(season) && isValidEpisode(episode)) return `https://www.vidking.net/embed/tv/${id}/${season}/${episode}`;
      return `https://www.vidking.net/embed/tv/${id}`;
    },
  },
  {
    id: 'zeus',
    name: 'Zeus',
    baseDomain: 'vidsrc.sbs',
    getUrl: (id, type, season, episode) => {
      if (type === 'movie') return `https://vidsrc.sbs/embed/movie/${id}`;
      if (type === 'tv' && isValidSeason(season) && isValidEpisode(episode)) return `https://vidsrc.sbs/embed/tv/${id}/${season}/${episode}`;
      return `https://vidsrc.sbs/embed/tv/${id}`;
    },
  },
  {
    id: 'hades',
    name: 'Hades',
    baseDomain: 'vidnest.fun',
    getUrl: (id, type, season, episode) => {
      if (type === 'movie') return `https://vidnest.fun/movie/${id}?server=gama`;
      if (type === 'tv' && isValidSeason(season) && isValidEpisode(episode)) return `https://vidnest.fun/tv/${id}/${season}/${episode}?server=gama`;
      return `https://vidnest.fun/tv/${id}?server=gama`;
    },
  },
];

/** Hidden from the server list. The code stays so saved history and sync rows keep working. */
const RETIRED_SERVERS = new Set<string>(['poseidon', 'zeus', 'hades']);
/** Shown order: Selene first, then Helios, then the rest. */
const SERVER_ORDER = ['bingeapi', 'vidbolt', 'cinesrc', 'embedmaster', 'erebus', 'vidlink'];
const rank = (id: string) => {
  const i = SERVER_ORDER.indexOf(id);
  return i < 0 ? SERVER_ORDER.length : i;
};

export const providers: Provider[] = allProviders
  .filter((p) => !RETIRED_SERVERS.has(p.id))
  .sort((a, b) => rank(a.id) - rank(b.id));

/**
 * Anime: Helios plays straight from the MAL id (no mapping needed). The other servers play through TMDB ids
 * (the LauraTV server maps MAL -> TMDB). Same order as everything else. Iris was removed from the app (it detects the sandbox
 * and shows ads when Shield is off).
 */
export const animeProviders: Provider[] = providers;

export const defaultProvider = providers[0];

export function getProvider(id: ProviderId): Provider {
  return allProviders.find((p) => p.id === id) || defaultProvider;
}
