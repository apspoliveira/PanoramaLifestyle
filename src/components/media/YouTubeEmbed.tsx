import { useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import YoutubePlayer from 'react-native-youtube-iframe';

import { useWatchTimer } from './useWatchTimer';

export interface YouTubeEmbedProps {
  videoId: string;
  /** Defaults to a 16:9 box matching the available width. */
  height?: number;
  autoplay?: boolean;
  /** Second to start at, to skip an introduction. Read when the player is created. */
  start?: number;
  /** Called once, after 30 seconds of actual playback. */
  onWatched?: () => void;
  /** Called when the video reaches its end. */
  onEnded?: () => void;
}

export function YouTubeEmbed({ videoId, height: fixedHeight, autoplay = false, start, onWatched, onEnded }: YouTubeEmbedProps) {
  const setPlaying = useWatchTimer(onWatched);
  const [width, setWidth] = useState(0);
  const height = fixedHeight ?? Math.round((width * 9) / 16);
  const handleLayout = (event: LayoutChangeEvent) => {
    setWidth(event.nativeEvent.layout.width);
  };

  return (
    <View style={[styles.frame, fixedHeight ? { height: fixedHeight } : styles.ratio]} onLayout={handleLayout}>
      {width > 0 && height > 0 && (
        <YoutubePlayer
          height={height}
          width={width}
          videoId={videoId}
          play={autoplay}
          initialPlayerParams={start ? { start } : undefined}
          onChangeState={(state: string) => {
            setPlaying(state === 'playing');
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
