import React from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { setPreviewSound, usePreviewPrefs } from '../../features/preview/preview-prefs';

const SITE = 'https://lauratv-web.vercel.app';

const html = (key: string) => `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1">
<style>html,body{margin:0;height:100%;background:#000;overflow:hidden}
iframe{position:absolute;left:50%;top:50%;width:100%;height:100%;border:0;transform:translate(-50%,-50%) scale(1.5);pointer-events:none}</style></head>
<body><iframe src="https://www.youtube-nocookie.com/embed/${key}?autoplay=1&mute=1&controls=0&loop=1&playlist=${key}&modestbranding=1&rel=0&playsinline=1&iv_load_policy=3&disablekb=1&fs=0&enablejsapi=1&origin=${encodeURIComponent(SITE)}" allow="autoplay; encrypted-media"></iframe></body></html>`;

const command = (func: string) =>
  `(function(){var f=document.querySelector('iframe');if(f&&f.contentWindow){f.contentWindow.postMessage(JSON.stringify({event:'command',func:'${func}',args:[]}),'*');}})();true;`;

/**
 * Quiet trailer behind the title header. Starts after a short pause, muted, fades in over the still image,
 * and only runs while the page is on screen. A small button mutes and unmutes it.
 */
export function TrailerPreview({ videoKey }: { videoKey: string }) {
  const { on, sound } = usePreviewPrefs();
  const [focused, setFocused] = React.useState(true);
  const [go, setGo] = React.useState(false);
  const [ready, setReady] = React.useState(false);
  const [muted, setMuted] = React.useState(true);
  const web = React.useRef<WebView>(null);
  const fade = React.useRef(new Animated.Value(0)).current;

  useFocusEffect(
    React.useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );

  const active = on && focused;
  React.useEffect(() => {
    setGo(false);
    setReady(false);
    setMuted(true);
    fade.setValue(0);
    if (!active) return;
    const t = setTimeout(() => setGo(true), 2000);
    return () => clearTimeout(t);
  }, [active, videoKey, fade]);

  const onLoaded = () => {
    setTimeout(() => {
      setReady(true);
      Animated.timing(fade, { toValue: 1, duration: 900, useNativeDriver: true }).start();
      if (sound) {
        web.current?.injectJavaScript(command('unMute'));
        setMuted(false);
      }
    }, 1400);
  };

  if (!active || !go) return null;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: fade }]} pointerEvents="none">
        <WebView
          ref={web}
          source={{ html: html(videoKey), baseUrl: SITE }}
          originWhitelist={['*']}
          style={styles.web}
          scrollEnabled={false}
          bounces={false}
          javaScriptEnabled
          allowsInlineMediaPlayback
          mediaPlaybackRequiresUserGesture={false}
          onLoadEnd={onLoaded}
          setSupportMultipleWindows={false}
        />
      </Animated.View>
      {ready ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={muted ? 'Unmute trailer' : 'Mute trailer'}
          hitSlop={8}
          onPress={() => {
            const next = !muted;
            setMuted(next);
            setPreviewSound(!next);
            web.current?.injectJavaScript(command(next ? 'mute' : 'unMute'));
          }}
          style={styles.mute}
        >
          <Ionicons name={muted ? 'volume-mute' : 'volume-high'} size={17} color="#fff" />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  web: { flex: 1, backgroundColor: '#000' },
  mute: {
    position: 'absolute',
    right: 14,
    bottom: 14,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
});
