import { createElement, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useWatchTimer } from './useWatchTimer';
import type { YouTubeEmbedProps } from './YouTubeEmbed';

/** The web player accepts a change of speed. */
export const CAN_CHANGE_SPEED: boolean = true;

const ENDED = 0;
const PLAYING = 1;

export function YouTubeEmbed({
  videoId,
  height,
  autoplay = false,
  onWatched,
  onEnded,
  ref,
  controls = true,
  start = 0,
  onPlayingChange,
  onProgress,
}: YouTubeEmbedProps) {
  const frame = useRef<HTMLIFrameElement>(null);
  const setPlaying = useWatchTimer(onWatched);

  const ended = useRef(false);
  const duration = useRef(0);
  // Kept from the first render: a new address would reload the player.
  const [startSecond] = useState(() => Math.floor(start));

  const command = (func: string, ...args: unknown[]) =>
    frame.current?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), 'https://www.youtube.com');

  useImperativeHandle(ref, () => ({
    play: () => command('playVideo'),
    pause: () => command('pauseVideo'),
    seekTo: (seconds: number) => command('seekTo', seconds, true),
    setRate: (rate: number) => command('setPlaybackRate', rate),
  }));

  // The embedded player reports its state by postMessage once we say we are listening.
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow || typeof event.data !== 'string') return;
      try {
        const { event: name, info } = JSON.parse(event.data);
        const playerState = name === 'onStateChange' ? info : info?.playerState;
        if (typeof info?.duration === 'number' && info.duration > 0) duration.current = info.duration;
        if (typeof info?.currentTime === 'number' && duration.current > 0) onProgress?.(info.currentTime, duration.current);
        if (typeof playerState !== 'number') return;
        setPlaying(playerState === PLAYING);
        // 3 is buffering: the video is neither playing nor stopped.
        if (playerState !== 3) onPlayingChange?.(playerState === PLAYING);
        // The end is reported by more than one message: tell it once.
        if (playerState === ENDED && !ended.current) onEnded?.();
        ended.current = playerState === ENDED;
      } catch {
        // Not a player message.
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [setPlaying, onEnded, onPlayingChange, onProgress]);

  const listen = () =>
    frame.current?.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: videoId, channel: 'widget' }), 'https://www.youtube.com');

  // youtube.com (not -nocookie): the nocookie host is blocked by several browsers/extensions, leaving a black box.
  const embedUrl = `https://www.youtube.com/embed/${encodeURIComponent(videoId)}`;
  const origin = typeof window !== 'undefined' ? `&origin=${encodeURIComponent(window.location.origin)}` : '';
  const autoplayParameter = autoplay ? '&autoplay=1' : '';
  const controlParameters = `${controls ? '' : '&controls=0'}${startSecond > 0 ? `&start=${startSecond}` : ''}`;
  const src = `${embedUrl}?playsinline=1&rel=0&enablejsapi=1${autoplayParameter}${controlParameters}${origin}`;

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
