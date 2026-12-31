import { useCallback, useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import YoutubePlayer, { type YoutubeIframeRef } from 'react-native-youtube-iframe';

import { useWatchTimer } from './useWatchTimer';

/** Lets a screen drive the player with its own buttons. */
export interface YouTubeControls {
  play: () => void;
  pause: () => void;
  seekTo: (seconds: number) => void;
  setRate: (rate: number) => void;
}

/** react-native-youtube-iframe does not pass the speed on to the player, so only the web can change it. */
export const CAN_CHANGE_SPEED: boolean = false;

export interface YouTubeEmbedProps {
  videoId: string;
  /** Defaults to a 16:9 box matching the available width. */
  height?: number;
  autoplay?: boolean;
  /** Second to start at: past an introduction, or where the video was left. Read when the player opens. */
  start?: number;
  /** Called once, after 30 seconds of actual playback. */
  onWatched?: () => void;
  /** Called when the video reaches its end. */
  onEnded?: () => void;
  ref?: Ref<YouTubeControls>;
  /** False hides YouTube's own controls, for screens that have their own. */
  controls?: boolean;
  onPlayingChange?: (playing: boolean) => void;
  /** The current second and the length of the video, about once a second while playing. */
  onProgress?: (time: number, duration: number) => void;
}

export function YouTubeEmbed({
  videoId,
  height: fixedHeight,
  autoplay = false,
  onWatched,
  onEnded,
  ref,
  controls = true,
  start = 0,
  onPlayingChange,
  onProgress,
}: YouTubeEmbedProps) {
  const setWatching = useWatchTimer(onWatched);
  const player = useRef<YoutubeIframeRef>(null);
  const [play, setPlay] = useState(autoplay);
  const [playing, setPlaying] = useState(false);
  const [params] = useState(() => ({ controls, start: Math.floor(start), rel: false }));
  const [width, setWidth] = useState(0);
  const height = fixedHeight ?? Math.round((width * 9) / 16);
  const handleLayout = (event: LayoutChangeEvent) => {
    setWidth(event.nativeEvent.layout.width);
  };

  const report = useCallback(async () => {
    const current = player.current;
    if (!current || !onProgress) return;
    const [time, duration] = await Promise.all([current.getCurrentTime(), current.getDuration()]);
    onProgress(time, duration);
  }, [onProgress]);

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(report, 1000);
    return () => clearInterval(timer);
  }, [playing, report]);

  useImperativeHandle(
    ref,
    () => ({
      play: () => setPlay(true),
      pause: () => setPlay(false),
      seekTo: (seconds: number) => {
        player.current?.seekTo(seconds, true);
        report();
      },
      setRate: () => {},
    }),
    [report],
  );

  return (
    <View style={[styles.frame, fixedHeight ? { height: fixedHeight } : styles.ratio]} onLayout={handleLayout}>
      {width > 0 && height > 0 && (
        <YoutubePlayer
          ref={player}
          height={height}
          width={width}
          videoId={videoId}
          play={play}
          initialPlayerParams={params}
          onReady={report}
          onChangeState={(state: string) => {
            setWatching(state === 'playing');
            // Buffering is neither: keep what was last asked for.
            if (state === 'playing' || state === 'paused' || state === 'ended') {
              setPlay(state === 'playing');
              setPlaying(state === 'playing');
              onPlayingChange?.(state === 'playing');
            }
            if (state === 'ended') onEnded?.();
          }}
          webViewProps={{ allowsInlineMediaPlayback: true, mediaPlaybackRequiresUserAction: false }}
        />
      )}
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
