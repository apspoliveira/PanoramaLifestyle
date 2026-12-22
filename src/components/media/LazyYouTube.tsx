import { MaterialIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { useI18n } from '@/i18n';

import { YouTubeEmbed } from './YouTubeEmbed';

/**
 * Shows the video thumbnail and only mounts the (heavy) player once tapped,
 * so screens with several videos stay responsive.
 */
export function LazyYouTube({
  videoId,
  title,
  onPlay,
  autoPlay = false,
  onWatched,
}: {
  videoId: string;
  title?: string;
  onPlay?: () => void;
  autoPlay?: boolean;
  onWatched?: () => void;
}) {
  const [playing, setPlaying] = useState(autoPlay);
  const [thumbFailed, setThumbFailed] = useState(false);
  const thumbnailUrl = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
  const { t } = useI18n();
  const playLabel = title ? t('a11y_play_video_named', title) : t('a11y_play_video');

  // Always available as a small corner button: some browsers cannot play embedded YouTube at all.
  const openLink = (
    <Pressable
      role="link"
      aria-label={t('video_open_youtube')}
      onPress={() => {
        onPlay?.();
        Linking.openURL(`https://www.youtube.com/watch?v=${videoId}`);
      }}
      hitSlop={8}
      style={styles.openLink}>
      <MaterialIcons name="open-in-new" size={18} color="#FFFFFF" />
    </Pressable>
  );

  if (playing) {
    return (
      <View>
        <YouTubeEmbed videoId={videoId} autoplay onWatched={onWatched} />
        {openLink}
      </View>
    );
  }

  return (
    <View>
      <Pressable
        role="button"
        aria-label={playLabel}
        onPress={() => {
          setPlaying(true);
          onPlay?.();
        }}
        style={styles.frame}>
        {thumbFailed ? (
          // Offline or removed thumbnail: show the title instead of a blank frame.
          <Text style={styles.fallback} numberOfLines={4}>{title ?? t('a11y_play_video')}</Text>
        ) : (
          <Image
            source={{ uri: thumbnailUrl }}
            alt=""
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            transition={200}
            onError={() => setThumbFailed(true)}
          />
        )}
        <View style={styles.overlay}>
          <View style={styles.play}>
            <MaterialIcons name="play-arrow" size={34} color="#FFFFFF" />
          </View>
        </View>
      </Pressable>
      {openLink}
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, padding: 20, paddingTop: 44, color: '#FFFFFF', textAlign: 'center', textAlignVertical: 'center' },
  openLink: { position: 'absolute', top: 8, right: 8, width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(0, 0, 0, 0.55)', alignItems: 'center', justifyContent: 'center' },
  frame: {
    aspectRatio: 16 / 9,
    backgroundColor: '#000000',
    borderRadius: 16,
    overflow: 'hidden',
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
  },
  play: {
    width: 68,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#FF0000',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
