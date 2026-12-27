import { allProviders as providers } from '../media-api/providers';
import type { ProviderId } from '../../types/provider';
import type { CowatchMedia, CowatchPlayback, CowatchPlayerEvent } from './types';

export type ProviderCapabilities = {
  syncStrategy: 'direct-control' | 'event-assisted' | 'timestamp-sync';
  syncQuality: 'direct' | 'best-effort' | 'limited';
  canObservePlayPause: boolean;
  canObserveSeek: boolean;
  canObserveTime: boolean;
  canStartAtTimestamp: boolean;
  canAutoplay: boolean;
  canReceiveDirectCommands: boolean;
  origin: string;
};

export type ProviderCommand = {
  message: unknown;
  targetOrigin: string;
};

export type ProviderPlaybackCommand =
  | { command: 'play' | 'pause' }
  | { command: 'seek' | 'volume'; value: number };

type Adapter = ProviderCapabilities & {
  startParameter?: 'progress' | 't' | 'startAt';
  autoplayParameter?: 'autoPlay' | 'autoplay';
  autoplayValue?: (playing: boolean) => string;
  createCommand?: (command: ProviderPlaybackCommand) => ProviderCommand;
};

const createEmbedMasterCommand = (command: ProviderPlaybackCommand): ProviderCommand => ({
  message: {
    source: 'embedmaster_player_command',
    command: command.command,
    ...('value' in command ? { value: command.value } : {}),
  },
  targetOrigin: '*',
});

/**
 * Generic "video driver": the page-side bridge in CowatchPlayer finds the real <video> element
 * (also inside same-origin frames) and reports its events, and obeys these commands.
 */
const createVideoDriverCommand = (command: ProviderPlaybackCommand): ProviderCommand => ({
  message: {
    source: 'lt_video_command',
    command: command.command,
    ...('value' in command ? { value: command.value } : {}),
  },
  targetOrigin: '*',
});

const adapterDefinitions: Record<ProviderId, Adapter> = {
  vidbolt: {
    syncStrategy: 'event-assisted',
    syncQuality: 'best-effort',
    canObservePlayPause: true,
    canObserveSeek: false,
    canObserveTime: true,
    canStartAtTimestamp: true,
    canAutoplay: true,
    canReceiveDirectCommands: false,
    origin: 'https://vidbolt.pro',
    startParameter: 'startAt',
    autoplayParameter: 'autoPlay',
    autoplayValue: String,
  },
  poseidon: {
    syncStrategy: 'event-assisted',
    syncQuality: 'best-effort',
    canObservePlayPause: true,
    canObserveSeek: true,
    canObserveTime: true,
    canStartAtTimestamp: true,
    canAutoplay: true,
    canReceiveDirectCommands: false,
    origin: 'https://www.vidking.net',
    startParameter: 'progress',
    autoplayParameter: 'autoPlay',
    autoplayValue: String,
  },
  zeus: {
    syncStrategy: 'timestamp-sync',
    syncQuality: 'best-effort',
    canObservePlayPause: false,
    canObserveSeek: false,
    canObserveTime: false,
    canStartAtTimestamp: true,
    canAutoplay: true,
    canReceiveDirectCommands: false,
    origin: 'https://vidsrc.sbs',
    startParameter: 't',
    autoplayParameter: 'autoplay',
    autoplayValue: (playing) => (playing ? '1' : '0'),
  },
  hades: {
    syncStrategy: 'timestamp-sync',
    syncQuality: 'best-effort',
    canObservePlayPause: false,
    canObserveSeek: false,
    canObserveTime: false,
    canStartAtTimestamp: true,
    canAutoplay: false,
    canReceiveDirectCommands: false,
    origin: 'https://vidnest.fun',
    startParameter: 'startAt',
  },
  erebus: {
    syncStrategy: 'event-assisted',
    syncQuality: 'best-effort',
    canObservePlayPause: true,
    canObserveSeek: false,
    canObserveTime: false,
    canStartAtTimestamp: true,
    canAutoplay: true,
    canReceiveDirectCommands: false,
    origin: 'https://vidcore.org',
    startParameter: 'startAt',
    autoplayParameter: 'autoplay',
    autoplayValue: String,
  },
  cinesrc: {
    syncStrategy: 'direct-control',
    syncQuality: 'best-effort',
    canObservePlayPause: true,
    canObserveSeek: true,
    canObserveTime: true,
    canStartAtTimestamp: true,
    canAutoplay: true,
    canReceiveDirectCommands: true,
    origin: 'https://cinesrc.st',
    startParameter: 't',
    autoplayParameter: 'autoplay',
    autoplayValue: String,
    createCommand: createVideoDriverCommand,
  },
  bingeapi: {
    syncStrategy: 'direct-control',
    syncQuality: 'best-effort',
    canObservePlayPause: true,
    canObserveSeek: true,
    canObserveTime: true,
    canStartAtTimestamp: false,
    canAutoplay: false,
    canReceiveDirectCommands: true,
    origin: 'https://bingeapi.st',
    createCommand: createVideoDriverCommand,
  },
  iris: {
    syncStrategy: 'timestamp-sync',
    syncQuality: 'best-effort',
    canObservePlayPause: false,
    canObserveSeek: false,
    canObserveTime: false,
    canStartAtTimestamp: false,
    canAutoplay: false,
    canReceiveDirectCommands: false,
    origin: 'https://vidly.pro',
  },
  embedmaster: {
    syncStrategy: 'direct-control',
    syncQuality: 'direct',
    canObservePlayPause: true,
    canObserveSeek: true,
    canObserveTime: true,
    canStartAtTimestamp: false,
    canAutoplay: false,
    canReceiveDirectCommands: true,
    origin: 'https://embdmstrplayer.com',
    createCommand: createEmbedMasterCommand,
  },
  vidlink: {
    syncStrategy: 'event-assisted',
    syncQuality: 'best-effort',
    canObservePlayPause: true,
    canObserveSeek: true,
    canObserveTime: true,
    canStartAtTimestamp: true,
    canAutoplay: true,
    canReceiveDirectCommands: false,
    origin: 'https://vidlink.pro',
    startParameter: 'startAt',
    autoplayParameter: 'autoplay',
    autoplayValue: String,
  },
};

export const providerAdapters = Object.fromEntries(
  providers.map(({ id }) => [id, adapterDefinitions[id]]),
) as Record<ProviderId, Adapter>;

export const ESTIMATED_BRIDGE_LATENCY_SECONDS = 0.35;

export const DRIFT_THRESHOLDS = {
  // Every correction is a seek, and every seek makes the video buffer (which then causes new drift).
  // So small differences between phones are left alone and only real drift is corrected.
  IN_SYNC: 2.0, // Below 2s: leave it alone
  SOFT_DRIFT: 3.5, // 2s - 3.5s: one gentle seek
  HARD_DRIFT: 6.0, // Above 3.5s: strong convergence
} as const;

export type DriftClassification = 'in-sync' | 'soft-correction' | 'hard-correction';

export const classifyDrift = (driftSeconds: number): DriftClassification => {
  const absDrift = Math.abs(driftSeconds);
  if (absDrift < DRIFT_THRESHOLDS.IN_SYNC) return 'in-sync';
  if (absDrift < DRIFT_THRESHOLDS.SOFT_DRIFT) return 'soft-correction';
  return 'hard-correction';
};

export const estimateClientTime = (
  playback: CowatchPlayback,
  now = Date.now(),
  applyLatencyCompensation = false,
): number => {
  if (!playback.playing) return playback.currentTime;
  const elapsed = Math.max(0, now - playback.updatedAt) / 1_000;
  const compensation = applyLatencyCompensation ? ESTIMATED_BRIDGE_LATENCY_SECONDS : 0;
  return playback.currentTime + elapsed + compensation;
};

export const buildCowatchEmbedUrl = (
  media: CowatchMedia,
  playback: CowatchPlayback,
): string => {
  const provider = providers.find(({ id }) => id === media.providerId) ?? providers[0];
  const adapter = providerAdapters[media.providerId];
  const baseUrl = provider.getUrl(media.id, media.type, media.season, media.episode);

  const parsedUrl = new URL(baseUrl);
  if (adapter.startParameter) {
    parsedUrl.searchParams.set(
      adapter.startParameter,
      estimateClientTime(playback, Date.now(), false).toFixed(1),
    );
  }
  if (adapter.autoplayParameter && adapter.autoplayValue) {
    parsedUrl.searchParams.set(
      adapter.autoplayParameter,
      adapter.autoplayValue(playback.playing),
    );
  }
  return parsedUrl.toString();
};

export const createProviderCommand = (
  providerId: ProviderId,
  command: ProviderPlaybackCommand,
): ProviderCommand | undefined => providerAdapters[providerId]?.createCommand?.(command);

export const shouldReloadForPlaybackAction = (
  playback: CowatchPlayback,
  participantId: string,
  locallyAppliedActionIds: ReadonlySet<string>,
): boolean =>
  Boolean(
    playback.action &&
      playback.actionId &&
      !(
        playback.actorId === participantId &&
        playback.sourceActionId &&
        locallyAppliedActionIds.has(playback.sourceActionId)
      ),
  );

export const getPlaybackActionMode = (
  providerId: ProviderId,
  playback: CowatchPlayback,
  participantId: string,
  locallyAppliedActionIds: ReadonlySet<string>,
): 'none' | 'direct' | 'reload' => {
  if (!shouldReloadForPlaybackAction(playback, participantId, locallyAppliedActionIds)) {
    return 'none';
  }
  const adapter = providerAdapters[providerId];
  if (adapter?.canReceiveDirectCommands) return 'direct';
  return adapter?.canStartAtTimestamp ? 'reload' : 'none';
};

export const shouldForwardProviderEvent = (
  event: CowatchPlayerEvent,
  playback: CowatchPlayback,
  isHost: boolean,
  suppressed: boolean,
): boolean => {
  if (suppressed) return false;
  if (!isHost) return false; // only the host's player drives the room
  if (event.type === 'play') return !playback.playing;
  if (event.type === 'pause' || event.type === 'ended') return playback.playing;
  return event.type === 'seek' && isHost && event.currentTime !== undefined;
};

const knownPlayerEvents = new Set(['play', 'pause', 'ended', 'seeked', 'timeupdate']);

const parsePlayerEventMessage = (value: unknown): CowatchPlayerEvent | undefined => {
  if (!value || typeof value !== 'object') return undefined;
  const message = value as { type?: unknown; data?: unknown };
  if (message.type !== 'PLAYER_EVENT' || !message.data || typeof message.data !== 'object') return undefined;
  const data = message.data as { event?: unknown; currentTime?: unknown };
  if (typeof data.event !== 'string' || !knownPlayerEvents.has(data.event)) return undefined;
  if (
    data.currentTime !== undefined &&
    (typeof data.currentTime !== 'number' || !Number.isFinite(data.currentTime) || data.currentTime < 0)
  ) {
    return undefined;
  }
  return {
    type: data.event === 'seeked' ? 'seek' : (data.event as CowatchPlayerEvent['type']),
    ...(typeof data.currentTime === 'number' ? { currentTime: data.currentTime } : {}),
  };
};

// Vidbolt posts flat messages: { type: 'play' | 'pause' | 'timeupdate' | 'ended', time? }
const parseVidboltMessage = (value: unknown): CowatchPlayerEvent | undefined => {
  let parsed = value;
  if (typeof value === 'string') {
    try {
      parsed = JSON.parse(value);
    } catch {
      return undefined;
    }
  }
  if (!parsed || typeof parsed !== 'object') return undefined;
  const message = parsed as { type?: unknown; time?: unknown };
  if (message.type === 'play' || message.type === 'pause' || message.type === 'ended') {
    return { type: message.type };
  }
  if (message.type !== 'timeupdate') return undefined;
  if (typeof message.time !== 'number' || !Number.isFinite(message.time) || message.time < 0) {
    return undefined;
  }
  return { type: 'timeupdate', currentTime: message.time };
};

const embedMasterTime = (info: unknown) => {
  if (typeof info === 'number') return info;
  if (!info || typeof info !== 'object') return undefined;
  const value = (info as { currentTime?: unknown }).currentTime;
  return typeof value === 'number' ? value : undefined;
};

const parseEmbedMasterMessage = (value: unknown): CowatchPlayerEvent | undefined => {
  if (!value || typeof value !== 'object') return undefined;
  const message = value as { source?: unknown; event?: unknown; info?: unknown };
  if (message.source !== 'embedmaster_player' || typeof message.event !== 'string') return undefined;
  if (message.event === 'play' || message.event === 'pause') return { type: message.event };
  if (message.event !== 'seek' && message.event !== 'time') return undefined;
  const currentTime = embedMasterTime(message.info);
  if (currentTime === undefined || !Number.isFinite(currentTime) || currentTime < 0) return undefined;
  return { type: message.event === 'seek' ? 'seek' : 'timeupdate', currentTime };
};

export const parseProviderMessage = (
  providerId: ProviderId,
  origin: string,
  value: unknown,
): CowatchPlayerEvent | undefined => {
  const adapter = providerAdapters[providerId];
  // Origin check with wildcard tolerance for mobile WebView bridging if empty
  if (origin && adapter && origin !== adapter.origin) {
    // Check if origin matches host/domain
    try {
      const parsedOrigin = new URL(origin).hostname;
      const expectedHost = new URL(adapter.origin).hostname;
      if (!parsedOrigin.includes(expectedHost) && !expectedHost.includes(parsedOrigin)) {
        return undefined;
      }
    } catch {
      return undefined;
    }
  }

  if (providerId === 'erebus' && typeof value === 'string' && /^vidcore:(play|pause|ended)$/.test(value)) {
    return { type: value.slice('vidcore:'.length) as CowatchPlayerEvent['type'] };
  }
  if (providerId === 'vidbolt') return parseVidboltMessage(value);
  if (providerId === 'embedmaster') return parseEmbedMasterMessage(value);
  if (providerId === 'vidlink') return parsePlayerEventMessage(value);
  if (providerId !== 'poseidon') return undefined;

  let parsed = value;
  if (typeof value === 'string') {
    try {
      parsed = JSON.parse(value);
    } catch {
      return undefined;
    }
  }
  return parsePlayerEventMessage(parsed);
};
