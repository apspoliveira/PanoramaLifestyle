import { createElement } from 'react';
import { StyleSheet, View } from 'react-native';

import type { YouTubeEmbedProps } from './YouTubeEmbed';

export function YouTubeEmbed({ videoId, height, autoplay = false }: YouTubeEmbedProps) {
  // youtube.com (not -nocookie): the nocookie host is blocked by several browsers/extensions, leaving a black box.
  const embedUrl = `https://www.youtube.com/embed/${encodeURIComponent(videoId)}`;
  const origin = typeof window !== 'undefined' ? `&origin=${encodeURIComponent(window.location.origin)}` : '';
  const autoplayParameter = autoplay ? '&autoplay=1' : '';
  const src = `${embedUrl}?playsinline=1&rel=0${autoplayParameter}${origin}`;

  return (
    <View style={[styles.frame, height ? { height } : styles.ratio]}>
      {createElement('iframe', {
        src,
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
