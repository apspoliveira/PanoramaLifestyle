import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/ui';
import { LazyYouTube } from '@/components/media/LazyYouTube';
import { useI18n } from '@/i18n';
import { Colors } from '@/theme';
import { Type } from '@/typography';

interface VideoCardProps {
  header: ReactNode;
  /** Without an ID the card shows a "video coming soon" placeholder. */
  videoId?: string;
  videoTitle?: string;
  background?: string;
  onPlay?: () => void;
  autoPlay?: boolean;
  /** After 30 seconds of playback. */
  onWatched?: () => void;
  /** Shown under the player. */
  footer?: ReactNode;
}

/** Card with a header (title or checkbox) above a 16:9 YouTube player. */
export function VideoCard({
  header,
  videoId,
  videoTitle,
  background = Colors.white,
  onPlay,
  autoPlay,
  onWatched,
  footer,
}: VideoCardProps) {
  const { t } = useI18n();
  return (
    <Card color={background} style={{ marginBottom: 16 }}>
      {header}
      {videoId ? (
        <LazyYouTube key={videoId} videoId={videoId} title={videoTitle} onPlay={onPlay} autoPlay={autoPlay} onWatched={onWatched} />
      ) : (
        <View style={styles.placeholder}>
          <Text style={styles.placeholderText}>{t('video_soon')}</Text>
        </View>
      )}
      {footer}
    </Card>
  );
}

const styles = StyleSheet.create({
  placeholder: {
    aspectRatio: 16 / 9,
    borderRadius: 16,
    backgroundColor: '#F1F1F3',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  placeholderText: { ...Type.caption, color: '#49454F', textAlign: 'center' },
});
