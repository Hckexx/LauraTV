import React, { useCallback, useMemo, useState, useEffect, useRef } from 'react';
import { getAutoSwitch, orderByHealth, reportServer } from '../../src/features/player/shared-health';
import {
  AppState,
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  BackHandler,
  StatusBar,
  Alert,
  Platform,
  ToastAndroid,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import {
  buildVidboltHtml,
  buildVidboltOptionScript,
  parseVidboltPanelMessage,
  VIDBOLT_BASE_URL,
  withVidboltFlags,
  type VidboltOption,
  type VidboltPanel,
} from '../../src/features/player/vidbolt';
import { VidboltMobileSheet } from '../../src/features/player/VidboltMobileSheet';
import { Ionicons } from '@expo/vector-icons';
import { fetchAnimeDetails, fetchAnimeTmdb } from '../../src/services/jikan';
import { Icon } from '../../src/components/common/Icon';
import { haptic } from '../../src/utils/haptics';
import {
  safeLockOrientation,
  safeSetImmersiveFullscreen,
  OrientationLock,
} from '../../src/utils/orientation';
import {
  fetchMovieDetails,
  fetchTVDetails,
  fetchTVSeason,
  providers,
  animeProviders,
} from '../../src/services/media-api';
import type { ProviderId } from '../../src/types/provider';
import { providerAdapters } from '../../src/services/cowatch/player-adapters';
import { colors } from '../../src/theme/colors';
import {
  buildResumableProviderUrl,
  NORMAL_PLAYER_PROGRESS_BRIDGE,
  parseNormalPlaybackMessage,
} from '../../src/features/progress/provider-progress';
import {
  getContinueWatching,
  isCompletedProgress,
  removeContinueWatching,
  upsertContinueWatching,
} from '../../src/features/progress/storage';
import type { ContinueWatchingRecord } from '../../src/features/progress/types';
import { useAdShieldScript } from '../../src/features/player/adblock-pref';
import { AudioSwitch } from '../../src/features/player/AudioSwitch';
import { setAnimeAudio, useAnimeAudio } from '../../src/features/player/audio-pref';
import { PLAYER_SECURITY_BRIDGE, shouldAllowPlayerNavigation } from '../../src/features/player/player-security';
import { PlayerErrorState } from '../../src/features/player/PlayerErrorState';
import { AnimeUnavailableState } from '../../src/features/player/AnimeUnavailableState';
import { ServerPicker } from '../../src/features/player/ServerPicker';
import { ReportProblem } from '../../src/features/report/ReportProblem';
import { setPipAutoEnter } from '../../src/features/player/pip';
import { playerLog, playerLogReset, playerLogText } from '../../src/features/player/player-log';
import { useOnline } from '../../src/features/network/connectivity';
import { getRememberedServer, rememberServer } from '../../src/features/player/server-memory';
import { applyProviderConfig, useRemoteConfig } from '../../src/features/config/remote-config';
import { noteWatch } from '../../src/features/presence/watch-time';
import { themedStyles } from '../../src/theme/themed';


export default function WatchScreen() {
  const router = useRouter();
  const { mediaId, type = 'movie', season, episode } = useLocalSearchParams<{
    mediaId: string;
    type?: string;
    season?: string;
    episode?: string;
  }>();

  const [activeProviderId, setActiveProviderId] = useState<ProviderId>(type === 'mal' ? animeProviders[0].id : providers[0].id);
  const [webViewError, setWebViewError] = useState(false);
  const [failReason, setFailReason] = useState<string | undefined>();
  const online = useOnline();
  const [webKey, setWebKey] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [historyReady, setHistoryReady] = useState(false);
  const [episodeEnded, setEpisodeEnded] = useState(false);
  const [resumePositionSeconds, setResumePositionSeconds] = useState<number | undefined>();
  const [vidboltPanel, setVidboltPanel] = useState<VidboltPanel | null>(null);
  const webViewRef = useRef<WebView>(null);
  const isMountedRef = useRef(true);
  const playbackProgressRef = useRef<{ positionSeconds?: number; durationSeconds?: number }>({});
  const lastPersistedAtRef = useRef(0);
  const lastPersistedPositionRef = useRef<number | undefined>(undefined);
  const completedRef = useRef(false);
  const persistLatestRef = useRef<() => Promise<void>>(async () => {});
  const loadStartedAtRef = useRef(Date.now());
  const failedRef = useRef(false);
  const autoTriedRef = useRef<Set<string>>(new Set());

  const id = Number(mediaId);
  const mediaType: 'movie' | 'tv' | 'mal' = type === 'tv' || type === 'mal' ? type : 'movie';
  const parsedSeason = season !== undefined && season !== '' ? Number(season) : undefined;
  const parsedEpisode = episode !== undefined && episode !== '' ? Number(episode) : undefined;
  const seasonNum = parsedSeason !== undefined && Number.isInteger(parsedSeason) && parsedSeason >= 0
    ? parsedSeason
    : undefined;
  const episodeNum = parsedEpisode !== undefined && Number.isInteger(parsedEpisode) && parsedEpisode >= 1
    ? parsedEpisode
    : undefined;

  // Queries for title metadata
  const { data: movie } = useQuery({
    queryKey: ['movieDetails', id],
    queryFn: () => fetchMovieDetails(id),
    enabled: mediaType === 'movie' && !!id,
  });

  const { data: show } = useQuery({
    queryKey: ['tvDetails', id],
    queryFn: () => fetchTVDetails(id),
    enabled: mediaType === 'tv' && !!id,
  });

  const { data: seasonData } = useQuery({
    queryKey: ['tvSeason', id, seasonNum],
    queryFn: () => fetchTVSeason(id, seasonNum!),
    enabled: mediaType === 'tv' && !!id && seasonNum !== undefined && Number.isInteger(seasonNum) && seasonNum >= 0,
  });

  const { data: anime } = useQuery({
    queryKey: ['anime', 'detail', id],
    queryFn: () => fetchAnimeDetails(id),
    enabled: mediaType === 'mal' && !!id,
    staleTime: 1000 * 60 * 30,
  });

  const currentEpisode = seasonData?.episodes?.find((ep) => ep.episode_number === episodeNum);

  const nextEpisode = useMemo(() => {
    if (mediaType === 'mal') {
      const total = anime?.episodes;
      return episodeNum !== undefined && total && episodeNum < total
        ? { season: 0, episode: episodeNum + 1, name: undefined }
        : null;
    }
    if (mediaType !== 'tv' || seasonNum === undefined || episodeNum === undefined || !seasonData) {
      return null;
    }
    const laterInSeason = (seasonData.episodes ?? [])
      .filter((ep) => ep.episode_number > episodeNum)
      .sort((a, b) => a.episode_number - b.episode_number)[0];
    if (laterInSeason) {
      return { season: seasonNum, episode: laterInSeason.episode_number, name: laterInSeason.name };
    }
    const laterSeason = (show?.seasons ?? [])
      .filter((s) => s.season_number > seasonNum && s.season_number >= 1 && s.episode_count > 0)
      .sort((a, b) => a.season_number - b.season_number)[0];
    return laterSeason ? { season: laterSeason.season_number, episode: 1, name: undefined } : null;
  }, [anime?.episodes, episodeNum, mediaType, seasonData, seasonNum, show?.seasons]);

  const title =
    mediaType === 'movie' ? movie?.title || 'Movie'
    : mediaType === 'mal' ? anime?.title || 'Anime'
    : show?.name || 'TV Show';
  const subtitle =
    mediaType === 'mal' && episodeNum !== undefined
      ? `Episode ${episodeNum}`
      : mediaType === 'tv' && episodeNum !== undefined
      ? `S${seasonNum} E${episodeNum}${currentEpisode?.name ? ` · ${currentEpisode.name}` : ''}`
      : null;
  // MAL ids are only understood by Helios, so other mirrors are hidden for anime.
  const remoteConfig = useRemoteConfig();
  // Servers failing for several people right now go to the end. The order is fixed while this screen is open.
  const availableProviders = useMemo(
    () => orderByHealth(applyProviderConfig(mediaType === 'mal' ? animeProviders : providers, remoteConfig)),
    [mediaType, remoteConfig],
  );

  // Anime is browsed by MAL id, but every server here takes TMDB ids, so the LauraTV server translates
  // (and refuses anything it cannot confirm) before we build the embed URL.
  const animeMap = useQuery({
    queryKey: ['anime', 'tmdb', id, episodeNum ?? 1],
    queryFn: () => fetchAnimeTmdb(id, episodeNum ?? 1),
    enabled: mediaType === 'mal' && !!id,
    // A failed answer must not stick: only successful matches are kept fresh.
    staleTime: (query) => (query.state.data?.ok ? 1000 * 60 * 30 : 0),
    retry: 1,
    // The server answers MAPPING_UNAVAILABLE while its index is still loading (cold start). Ask again quietly.
    refetchInterval: (query) => {
      const d = query.state.data;
      return d && !d.ok && d.code === 'MAPPING_UNAVAILABLE' && query.state.dataUpdateCount < 8 ? 6000 : false;
    },
  });
  const [animeUpdateCount, setAnimeUpdateCount] = useState(0);
  useEffect(() => {
    setAnimeUpdateCount(animeMap.dataUpdatedAt ? n => n + 1 : 0);
  }, [animeMap.dataUpdatedAt]);
  const animeWarmingUp =
    mediaType === 'mal' &&
    !!animeMap.data &&
    !animeMap.data.ok &&
    animeMap.data.code === 'MAPPING_UNAVAILABLE' &&
    animeUpdateCount < 8;
  const animePlayback = animeMap.data?.ok ? animeMap.data.playback : undefined;
  const audio = useAnimeAudio();
  const animeMessage = !online
    ? "You're offline. Reconnect, then retry."
    : animeMap.data && !animeMap.data.ok
      ? animeMap.data.message
      : "Couldn't reach the LauraTV server. Check your connection and retry.";
  const animeRetryable = !animeMap.data || (!animeMap.data.ok && animeMap.data.retryable);

  // Picture-in-picture: only while the video is fullscreen, so the floating window shows just the video.
  useEffect(() => {
    setPipAutoEnter(isFullscreen);
    return () => setPipAutoEnter(false);
  }, [isFullscreen]);

  const currentProvider = availableProviders.find((p) => p.id === activeProviderId) || availableProviders[0];
  // Iris and Helios take the MAL id directly, so they skip the TMDB lookup (and its cold start) entirely.
  const viaMal = mediaType === 'mal' && !!currentProvider.animeUrl;
  const animeUnavailable = mediaType === 'mal' && !viaMal && !animeMap.isLoading && !animeWarmingUp && !animePlayback;
  const embedTarget = mediaType === 'mal'
    ? animePlayback && { id: animePlayback.tmdbId, type: animePlayback.mediaType as string, season: animePlayback.season, episode: animePlayback.episode }
    : { id, type: mediaType as string, season: seasonNum, episode: episodeNum };
  const baseEmbedUrl = viaMal
    ? currentProvider.animeUrl!(id, episodeNum ?? 1, audio)
    : embedTarget
    ? currentProvider.getUrl(embedTarget.id, embedTarget.type, embedTarget.season, embedTarget.episode)
    : 'about:blank';
  const resumableUrl = buildResumableProviderUrl(
    baseEmbedUrl,
    activeProviderId,
    resumePositionSeconds,
  );
  const isVidbolt = activeProviderId === 'vidbolt';
  const adShield = useAdShieldScript();
  const embedUrl = isVidbolt ? withVidboltFlags(resumableUrl) : resumableUrl;
  const webSource = useMemo(
    () => (isVidbolt
      ? { html: buildVidboltHtml(embedUrl), baseUrl: VIDBOLT_BASE_URL }
      : { uri: embedUrl }),
    [embedUrl, isVidbolt],
  );

  useEffect(() => {
    let active = true;
    completedRef.current = false;
    autoTriedRef.current = new Set();
    setEpisodeEnded(false);
    setWebViewError(false);
    setFailReason(undefined);
    setWebKey((prev) => prev + 1);
    setHistoryReady(false);
    setResumePositionSeconds(undefined);
    playbackProgressRef.current = {};

    void Promise.all([getContinueWatching(), getRememberedServer(mediaType, id)]).then(([records, remembered]) => {
      if (!active) return;
      const preferred = remembered && availableProviders.some((p) => p.id === remembered)
        ? remembered
        : availableProviders[0].id;
      setActiveProviderId(preferred);
      const exactRecord = records.find(
        (record) =>
          record.mediaId === id &&
          record.mediaType === mediaType &&
          record.season === seasonNum &&
          record.episode === episodeNum,
      );
      if (exactRecord) {
        setResumePositionSeconds(exactRecord.positionSeconds);
        playbackProgressRef.current = {
          positionSeconds: exactRecord.positionSeconds,
          durationSeconds: exactRecord.durationSeconds,
        };
      }
      setHistoryReady(true);
    });

    return () => {
      active = false;
    };
  }, [availableProviders, episodeNum, id, mediaType, seasonNum]);

  const buildProgressRecord = useCallback((): ContinueWatchingRecord | null => {
    const media = mediaType === 'movie' ? movie : mediaType === 'tv' ? show : anime;
    if (!media || !Number.isInteger(id) || id <= 0 || completedRef.current) return null;
    return {
      mediaId: id,
      mediaType,
      title: mediaType === 'movie' ? movie?.title || 'Movie' : mediaType === 'mal' ? anime?.title || 'Anime' : show?.name || 'TV Show',
      posterPath: mediaType === 'mal' ? anime?.posterUrl ?? null : (media as { poster_path: string | null }).poster_path,
      providerId: activeProviderId,
      updatedAt: Date.now(),
      ...(seasonNum !== undefined ? { season: seasonNum } : {}),
      ...(episodeNum !== undefined ? { episode: episodeNum } : {}),
      ...(currentEpisode?.name ? { episodeName: currentEpisode.name } : {}),
      ...(playbackProgressRef.current.positionSeconds !== undefined
        ? { positionSeconds: playbackProgressRef.current.positionSeconds }
        : {}),
      ...(playbackProgressRef.current.durationSeconds !== undefined
        ? { durationSeconds: playbackProgressRef.current.durationSeconds }
        : {}),
    };
  }, [activeProviderId, anime, currentEpisode?.name, episodeNum, id, mediaType, movie, seasonNum, show]);

  const persistLatest = useCallback(async () => {
    const record = buildProgressRecord();
    if (!record) return;
    if (isCompletedProgress(record.positionSeconds, record.durationSeconds)) {
      completedRef.current = true;
      await removeContinueWatching(id, mediaType);
      return;
    }
    await upsertContinueWatching(record);
    lastPersistedAtRef.current = Date.now();
    lastPersistedPositionRef.current = record.positionSeconds;
  }, [buildProgressRecord, id, mediaType]);

  persistLatestRef.current = persistLatest;

  useEffect(() => {
    if (historyReady && (movie || show || anime)) void persistLatest();
  }, [anime, historyReady, movie, persistLatest, show]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState !== 'active') void persistLatestRef.current();
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => () => {
    void persistLatestRef.current();
  }, []);

  const handleVidboltOption = useCallback((row: VidboltOption) => {
    webViewRef.current?.injectJavaScript(buildVidboltOptionScript(row));
    setVidboltPanel(null);
  }, []);

  const handleProgressMessage = useCallback((event: WebViewMessageEvent) => {
    if (activeProviderId === 'vidbolt') {
      const panel = parseVidboltPanelMessage(event.nativeEvent.data);
      if (panel) {
            haptic.tap();
        setVidboltPanel(panel);
        return;
      }
    }
    const update = parseNormalPlaybackMessage(activeProviderId, event.nativeEvent.data);
    if (!update) return;
    if (update.kind === 'ready') return;

    if (update.positionSeconds !== undefined) {
      if (update.kind === 'progress') noteWatch(update.positionSeconds);
      playbackProgressRef.current.positionSeconds = update.positionSeconds;
    }
    if (update.durationSeconds !== undefined) {
      playbackProgressRef.current.durationSeconds = update.durationSeconds;
    }

    if (
      update.kind === 'ended' ||
      isCompletedProgress(
        playbackProgressRef.current.positionSeconds,
        playbackProgressRef.current.durationSeconds,
      )
    ) {
      completedRef.current = true;
      setEpisodeEnded(true);
      void removeContinueWatching(id, mediaType);
      return;
    }

    const position = playbackProgressRef.current.positionSeconds;
    const elapsed = Date.now() - lastPersistedAtRef.current;
    const advanced =
      position !== undefined &&
      (lastPersistedPositionRef.current === undefined ||
        Math.abs(position - lastPersistedPositionRef.current) >= 5);
    if (update.kind === 'pause' || (update.kind === 'progress' && elapsed >= 10_000 && advanced)) {
      void persistLatest();
    }
  }, [activeProviderId, id, mediaType, persistLatest]);

  const toggleFullscreen = async () => {
    if (!isFullscreen) {
      setIsFullscreen(true);
      await safeSetImmersiveFullscreen(true, () => isMountedRef.current);
      await safeLockOrientation(OrientationLock.LANDSCAPE, () => isMountedRef.current);
    } else {
      setIsFullscreen(false);
      await safeSetImmersiveFullscreen(false, () => isMountedRef.current);
      await safeLockOrientation(OrientationLock.PORTRAIT_UP, () => isMountedRef.current);
    }
  };

  // Safe portrait & navbar restore on unmount
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      safeSetImmersiveFullscreen(false);
      safeLockOrientation(OrientationLock.PORTRAIT_UP);
    };
  }, []);

  useEffect(() => {
    const onBackPress = () => {
      if (isFullscreen) {
        toggleFullscreen();
        return true;
      }
      return false;
    };

    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => {
      sub.remove();
    };
  }, [isFullscreen]);

  const reloadPlayer = useCallback(() => {
    void persistLatestRef.current();
    setResumePositionSeconds(playbackProgressRef.current.positionSeconds);
    setVidboltPanel(null);
    setWebViewError(false);
    setFailReason(undefined);
    setWebKey((prev) => prev + 1);
  }, []);

  useEffect(() => {
    if (!historyReady) return;
    playerLogReset(`load #${webKey} ${currentProvider.name} ${currentProvider.baseDomain}`);
    loadStartedAtRef.current = Date.now();
    failedRef.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [webKey, historyReady]);

  // Refs so failPlayback (created once) always sees the current server and list.
  const activeProviderRef = useRef(activeProviderId);
  activeProviderRef.current = activeProviderId;
  const availableProvidersRef = useRef(availableProviders);
  availableProvidersRef.current = availableProviders;

  const failPlayback = useCallback((reason?: string) => {
    playerLog(`FAILED: ${reason ?? 'unknown'}`);
    failedRef.current = true;
    const failedId = activeProviderRef.current;
    reportServer(failedId, false);

    // Switch servers by itself (up to 2 times per title), unless the person turned that off.
    if (getAutoSwitch() && autoTriedRef.current.size < 2) {
      autoTriedRef.current.add(failedId);
      const next = availableProvidersRef.current.find((p) => p.id !== failedId && !autoTriedRef.current.has(p.id));
      if (next) {
        const failedName = availableProvidersRef.current.find((p) => p.id === failedId)?.name ?? 'This server';
        if (Platform.OS === 'android') ToastAndroid.show(`${failedName} did not load. Trying ${next.name}…`, ToastAndroid.SHORT);
        setActiveProviderId(next.id);
        reloadPlayer();
        return;
      }
    }
    setFailReason(reason);
    setWebViewError(true);
  }, [reloadPlayer]);

  const showPlayerLog = useCallback(() => {
    Alert.alert('Player log', playerLogText());
  }, []);

  const switchProvider = (providerId: ProviderId) => {
    void rememberServer(mediaType, id, providerId);
    setActiveProviderId(providerId);
    reloadPlayer();
  };

  const handleProviderSelect = (providerId: ProviderId) => {
    if (providerId === activeProviderId && !webViewError) return;
    switchProvider(providerId);
  };

  const otherProvider = availableProviders.find((p) => p.id !== activeProviderId);

  // When an episode ends, count down and play the next one. Tap the cross to stay.
  const [nextIn, setNextIn] = useState<number | null>(null);
  const nextKey = nextEpisode ? `${nextEpisode.season ?? ''}:${nextEpisode.episode}` : '';
  useEffect(() => {
    setNextIn(episodeEnded && nextEpisode ? 8 : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [episodeEnded, nextKey]);
  useEffect(() => {
    if (nextIn === null) return;
    if (nextIn <= 0) {
      setNextIn(null);
      handleNextEpisode();
      return;
    }
    const t = setTimeout(() => setNextIn((n) => (n === null ? n : n - 1)), 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nextIn]);

  const handleNextEpisode = () => {
    if (!nextEpisode) return;
    // The viewer is moving on, so don't write this episode back as "in progress".
    completedRef.current = true;
    router.replace(
      (mediaType === 'mal'
        ? `/watch/${id}?type=mal&episode=${nextEpisode.episode}`
        : `/watch/${id}?type=tv&season=${nextEpisode.season}&episode=${nextEpisode.episode}`) as never,
    );
  };

  const handleWatchTogether = () => {
    const targetUrl =
      mediaType === 'tv'
        ? `/cowatch?type=tv&id=${id}&season=${seasonNum ?? 1}&episode=${episodeNum ?? 1}`
        : `/cowatch?type=movie&id=${id}`;
    router.push(targetUrl as any);
  };

  return (
    <View style={[styles.rootContainer, isFullscreen && styles.fullscreenRoot]}>
      <StatusBar
        hidden={isFullscreen}
        barStyle="light-content"
        backgroundColor={colors.bg.base}
      />

      {/* Top Bar (Portrait Only) */}
      {!isFullscreen && (
        <SafeAreaView style={styles.topSafeArea} edges={['top']}>
          <View style={styles.topBar}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => router.back()}
              activeOpacity={0.7}
            >
              <Ionicons name="chevron-back" size={22} color={colors.text.primary} />
              <Text style={styles.backText}>Back</Text>
            </TouchableOpacity>

            <View style={styles.titleWrapper}>
              <Text style={styles.topTitle} numberOfLines={1}>
                {title}
              </Text>
              {subtitle && (
                <Text style={styles.topSubtitle} numberOfLines={1}>
                  {subtitle}
                </Text>
              )}
            </View>

            {mediaType !== 'mal' ? (
              <TouchableOpacity
                style={styles.cowatchPill}
                onPress={() => { haptic.tap(); handleWatchTogether(); }}
                activeOpacity={0.7}
              >
                <Icon name="users" size={15} color={colors.accent.primary} />
                <Text style={styles.cowatchPillText}>Together</Text>
              </TouchableOpacity>
            ) : <View style={{ width: 8 }} />}
          </View>
        </SafeAreaView>
      )}

      {/* Persistent Single Playback Surface - NEVER unmounted across fullscreen transitions */}
      <View
        style={
          isFullscreen
            ? styles.fullscreenPlayerContainer
            : styles.playerContainer
        }
      >
        {!historyReady ? (
          <View style={styles.webLoading}>
            <ActivityIndicator size="large" color={colors.accent.primary} />
            <Text style={styles.loadingText}>Preparing your stream...</Text>
          </View>
        ) : mediaType === 'mal' && !viaMal && (animeMap.isLoading || animeWarmingUp) ? (
          <View style={styles.webLoading}>
            <ActivityIndicator size="large" color={colors.accent.primary} />
            <Text style={styles.loadingText}>
              {animeWarmingUp ? 'Waking up the anime index...' : 'Matching this episode...'}
            </Text>
          </View>
        ) : animeUnavailable ? (
          <AnimeUnavailableState
            message={animeMessage}
            onRetry={animeRetryable ? () => void animeMap.refetch() : undefined}
          />
        ) : !webViewError ? (
          <>
            <WebView
              key={webKey}
              ref={webViewRef}
              source={webSource}
              style={styles.webView}
              javaScriptEnabled={true}
              domStorageEnabled={true}
              allowsFullscreenVideo={true}
              mediaPlaybackRequiresUserAction={false}
              allowsInlineMediaPlayback={true}
              setSupportMultipleWindows={false}
              javaScriptCanOpenWindowsAutomatically={false}
              onOpenWindow={() => {}}
              onShouldStartLoadWithRequest={(request) => {
                const allowed = shouldAllowPlayerNavigation(
                  request.url,
                  currentProvider.baseDomain,
                  providerAdapters[activeProviderId]?.origin,
                );
                playerLog(`${allowed ? 'allow' : 'BLOCK'} ${request.isTopFrame === false ? 'frame' : 'top'} ${request.navigationType ?? ''} ${request.url}`);
                return allowed;
              }}
              onLoadStart={() => playerLog('load start')}
              onNavigationStateChange={(nav) => playerLog(`nav loading=${nav.loading} ${nav.url}`)}
              injectedJavaScriptBeforeContentLoaded={isVidbolt ? undefined : `${PLAYER_SECURITY_BRIDGE}\n${adShield}`}
              injectedJavaScript={
                isVidbolt
                  ? NORMAL_PLAYER_PROGRESS_BRIDGE
                  : `${PLAYER_SECURITY_BRIDGE}\n${adShield}\n${NORMAL_PLAYER_PROGRESS_BRIDGE}`
              }
              onMessage={handleProgressMessage}
              onLoadEnd={() => {
                playerLog('load end');
                void persistLatest();
                const startedAt = loadStartedAtRef.current;
                const serverId = activeProviderRef.current;
                setTimeout(() => {
                  if (!failedRef.current && isMountedRef.current && activeProviderRef.current === serverId) {
                    reportServer(serverId, true, Date.now() - startedAt);
                  }
                }, 1500);
              }}
              onError={(e) => failPlayback(e.nativeEvent.description || 'load error')}
              onHttpError={(e) => {
                if (e.nativeEvent.statusCode >= 400) failPlayback(`HTTP ${e.nativeEvent.statusCode}`);
              }}
              renderLoading={() => (
                <View style={styles.webLoading}>
                  <ActivityIndicator size="large" color={colors.accent.primary} />
                  <Text style={styles.loadingText}>Connecting to {currentProvider.name}...</Text>
                </View>
              )}
              startInLoadingState={true}
            />
            {episodeEnded && nextEpisode ? (
              <TouchableOpacity
                style={isFullscreen ? styles.nextPillFullscreen : styles.nextPill}
                onPress={handleNextEpisode}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel="Play next episode"
              >
                <Text style={styles.nextPillText}>{nextIn !== null ? `Next episode in ${nextIn}s` : 'Next episode'}</Text>
                <Ionicons name="play-skip-forward" size={14} color={colors.bg.base} />
                {nextIn !== null ? (
                  <Ionicons
                    name="close-circle"
                    size={16}
                    color={colors.bg.base}
                    onPress={() => setNextIn(null)}
                    accessibilityLabel="Stay on this episode"
                    style={{ marginLeft: 4 }}
                  />
                ) : null}
              </TouchableOpacity>
            ) : null}
            <TouchableOpacity
              style={isFullscreen ? styles.refreshBtnFullscreen : styles.refreshBtn}
              onPress={reloadPlayer}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={`Refresh ${currentProvider.name}`}
            >
              <Ionicons name="refresh" size={isFullscreen ? 20 : 16} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity
              style={isFullscreen ? styles.exitFullscreenBtn : styles.fullscreenBtn}
              onPress={toggleFullscreen}
              activeOpacity={0.7}
            >
              <Ionicons
                name={isFullscreen ? 'contract' : 'expand'}
                size={isFullscreen ? 20 : 16}
                color="#fff"
              />
            </TouchableOpacity>
          </>
        ) : (
          <PlayerErrorState
            serverName={currentProvider.name}
            onRetry={reloadPlayer}
            onTryAnother={otherProvider ? () => switchProvider(otherProvider.id) : undefined}
            nextServerName={otherProvider?.name}
            reason={failReason}
            offline={!online}
          />
        )}
      </View>

      <VidboltMobileSheet
        panel={vidboltPanel}
        landscape={isFullscreen}
        onSelect={handleVidboltOption}
        onClose={() => setVidboltPanel(null)}
      />

      {/* Portrait Scrollable Content */}
      {!isFullscreen && (
        <ScrollView
          style={styles.container}
          contentContainerStyle={styles.contentContainer}
          showsVerticalScrollIndicator={false}
        >
          <ServerPicker
            options={availableProviders}
            activeId={activeProviderId}
            onSelect={handleProviderSelect}
            onRefresh={reloadPlayer}
            onLabelLongPress={showPlayerLog}
          />

          {viaMal && activeProviderId === 'iris' ? <AudioSwitch value={audio} onChange={setAnimeAudio} /> : null}

          {/* TV Episode Info Box */}
          {mediaType === 'tv' && currentEpisode && (
            <View style={styles.episodeCard}>
              <Text style={styles.episodeCardNumber}>
                SEASON {seasonNum} · EPISODE {episodeNum}
              </Text>
              <Text style={styles.episodeCardTitle}>{currentEpisode.name}</Text>
              {currentEpisode.overview ? (
                <Text style={styles.episodeCardOverview}>{currentEpisode.overview}</Text>
              ) : null}
            </View>
          )}

          {nextEpisode ? (
            <TouchableOpacity
              style={[styles.nextCard, episodeEnded && styles.nextCardActive]}
              onPress={handleNextEpisode}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Play next episode"
            >
              <View style={styles.nextCardText}>
                <Text style={styles.nextCardLabel}>Up next</Text>
                <Text style={styles.nextCardTitle} numberOfLines={1}>
                  {mediaType === 'mal'
                    ? `Episode ${nextEpisode.episode}`
                    : `S${nextEpisode.season} E${nextEpisode.episode}${nextEpisode.name ? ` · ${nextEpisode.name}` : ''}`}
                </Text>
              </View>
              <Ionicons name="play-skip-forward" size={20} color={colors.accent.primary} />
            </TouchableOpacity>
          ) : null}

          <ReportProblem
            context={{
              title,
              subtitle,
              mediaType,
              mediaId: id,
              server: currentProvider.name,
            }}
          />

          {/* Mirror disclaimer */}
          <View style={styles.disclaimerBox}>
            <Ionicons name="information-circle-outline" size={14} color={colors.text.faint} />
            <Text style={styles.disclaimerText}>
              Third-party streaming. Helios is the default. If a server doesn't load, tap Retry or pick another server above.
            </Text>
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const styles = themedStyles(() => StyleSheet.create({
  rootContainer: {
    flex: 1,
    backgroundColor: colors.bg.base,
  },
  fullscreenRoot: {
    backgroundColor: '#000',
  },
  topSafeArea: {
    backgroundColor: colors.bg.surface,
  },
  playerContainer: {
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: '#000',
    position: 'relative',
    zIndex: 5,
  },
  fullscreenPlayerContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
    backgroundColor: '#000',
    zIndex: 10,
  },
  webView: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: '#000',
  },
  exitFullscreenBtn: {
    position: 'absolute',
    top: 16,
    right: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    padding: 8,
    borderRadius: 8,
    zIndex: 15,
  },
  refreshBtn: {
    position: 'absolute',
    bottom: 10,
    right: 44,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    padding: 6,
    borderRadius: 6,
    zIndex: 15,
  },
  refreshBtnFullscreen: {
    position: 'absolute',
    top: 16,
    right: 64,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    padding: 8,
    borderRadius: 8,
    zIndex: 15,
  },
  fullscreenBtn: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    padding: 6,
    borderRadius: 6,
    zIndex: 15,
  },
  nextPill: {
    position: 'absolute',
    bottom: 10,
    right: 82,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    backgroundColor: colors.accent.primary,
    zIndex: 15,
  },
  nextPillFullscreen: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 6,
    backgroundColor: colors.accent.primary,
    zIndex: 15,
  },
  nextPillText: {
    color: colors.bg.base,
    fontSize: 13,
    fontWeight: '800',
  },
  nextCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 8,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.bg.surface,
    gap: 12,
  },
  nextCardActive: {
    borderWidth: 1,
    borderColor: colors.accent.border,
    backgroundColor: colors.accent.muted,
  },
  nextCardText: {
    flex: 1,
    gap: 2,
  },
  nextCardLabel: {
    color: colors.text.faint,
    fontSize: 11,
    fontWeight: '600',
  },
  nextCardTitle: {
    color: colors.text.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  container: {
    flex: 1,
  },
  contentContainer: {
    paddingBottom: 40,
  },
  topBar: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    backgroundColor: colors.bg.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    padding: 4,
  },
  backText: {
    fontSize: 13,
    color: colors.text.primary,
    fontWeight: '600',
  },
  titleWrapper: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  topTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text.primary,
  },
  topSubtitle: {
    fontSize: 10,
    color: colors.text.secondary,
  },
  cowatchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.accent.muted,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.accent.border,
    gap: 4,
  },
  cowatchPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.accent.primary,
  },
  webLoading: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.bg.card,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  loadingText: {
    fontSize: 12,
    color: colors.text.secondary,
  },
  episodeCard: {
    margin: 16,
    marginBottom: 12,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.bg.surface,
    gap: 6,
  },
  episodeCardNumber: {
    fontSize: 9,
    fontWeight: '800',
    color: colors.accent.primary,
    letterSpacing: 1.2,
  },
  episodeCardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text.primary,
  },
  episodeCardOverview: {
    fontSize: 12,
    color: colors.text.secondary,
    lineHeight: 18,
  },
  disclaimerBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    marginTop: 8,
  },
  disclaimerText: {
    fontSize: 10,
    color: colors.text.faint,
    flex: 1,
    lineHeight: 14,
  },
}));
