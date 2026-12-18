import { useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import YoutubePlayer from 'react-native-youtube-iframe';

export interface YouTubeEmbedProps {
  videoId: string;
  /** Defaults to a 16:9 box matching the available width. */
  height?: number;
  autoplay?: boolean;
}

export function YouTubeEmbed({ videoId, height: fixedHeight, autoplay = false }: YouTubeEmbedProps) {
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
