import { createElement, useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { useWatchTimer } from './useWatchTimer';
import type { YouTubeEmbedProps } from './YouTubeEmbed';

const ENDED = 0;
const PLAYING = 1;

export function YouTubeEmbed({ videoId, height, autoplay = false, start, onWatched, onEnded }: YouTubeEmbedProps) {
  const frame = useRef<HTMLIFrameElement>(null);
  const setPlaying = useWatchTimer(onWatched);

  const ended = useRef(false);

  // The embedded player reports its state by postMessage once we say we are listening.
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow || typeof event.data !== 'string') return;
      try {
        const { event: name, info } = JSON.parse(event.data);
        const playerState = name === 'onStateChange' ? info : info?.playerState;
        if (typeof playerState !== 'number') return;
        setPlaying(playerState === PLAYING);
        // The end is reported by more than one message: tell it once.
        if (playerState === ENDED && !ended.current) onEnded?.();
        ended.current = playerState === ENDED;
      } catch {
        // Not a player message.
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [setPlaying, onEnded]);

  const listen = () =>
    frame.current?.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: videoId, channel: 'widget' }), 'https://www.youtube.com');

  // youtube.com (not -nocookie): the nocookie host is blocked by several browsers/extensions, leaving a black box.
  const embedUrl = `https://www.youtube.com/embed/${encodeURIComponent(videoId)}`;
  const origin = typeof window !== 'undefined' ? `&origin=${encodeURIComponent(window.location.origin)}` : '';
  const autoplayParameter = autoplay ? '&autoplay=1' : '';
  const startParameter = start ? `&start=${Math.floor(start)}` : '';
  const src = `${embedUrl}?playsinline=1&rel=0&enablejsapi=1${autoplayParameter}${startParameter}${origin}`;

  return (
    <View style={[styles.frame, height ? { height } : styles.ratio]}>
      {createElement('iframe', {
        src,
        ref: frame,
        onLoad: listen,
        title: 'YouTube video',
        allow: 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen',
        allowFullScreen: true,
        referrerPolicy: 'strict-origin-when-cross-origin',
        style: { border: 0, width: '100%', height: '100%' },
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  ratio: { width: '100%', aspectRatio: 16 / 9 },
  frame: {
    backgroundColor: '#000000',
    borderRadius: 16,
    overflow: 'hidden',
  },
});
