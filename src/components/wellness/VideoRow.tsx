import { MaterialIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useRef, useState, type ReactNode } from 'react';
import { FlatList, Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { YouTubeEmbed } from '@/components/media/YouTubeEmbed';
import { Card } from '@/components/ui';
import { useSkipIntro } from '@/hooks/useSkipIntro';
import { useWatched } from '@/hooks/useWatched';
import { useI18n } from '@/i18n';
import { Type } from '@/typography';
import { readableOnWhite } from '@/utils/colors';
import { cleanVideoTitle } from '@/utils/titles';
import type { ChecklistVideo } from './ChecklistScreen';

const GAP = 12;
const TALL = { width: 270, height: 480 };

/**
 * One card with its videos side by side; the chosen one plays above the row.
 */
export function VideoRow({
  title,
  videos,
  color,
  wantedId,
  onPlay,
  onWatched,
  tabs,
  durationBadge = false,
  showProgress = false,
}: {
  title: string;
  videos: ChecklistVideo[];
  color: string;
  /** Video to open straight away ("continue watching"). */
  wantedId?: string;
  onPlay?: (video: ChecklistVideo) => void;
  /** Called after 30 seconds of actual playback of one of these videos. */
  onWatched?: () => void;
  /** Category switcher, shown at the top of the card. */
  tabs?: ReactNode;
  /** Length on the thumbnail (like YouTube) instead of a line under the title. */
  durationBadge?: boolean;
  /** Thin bar with the share of these videos already watched. */
  showProgress?: boolean;
}) {
  const { t } = useI18n();
  const watched = useWatched();
  const [skipIntro] = useSkipIntro();
  const wantedIndex = videos.findIndex((v) => v.id === wantedId);
  const [playingId, setPlayingId] = useState(wantedIndex >= 0 ? wantedId : undefined);
  const playing = videos.find((v) => v.id === playingId);
  const tall = !!playing?.vertical;

  const size = { width: 208, height: 117 };
  const step = size.width + GAP;
  const list = useRef<FlatList<ChecklistVideo>>(null);
  const offset = useRef(0);
  const [width, setWidth] = useState(0);
  // Arrows move by the tiles in view, for people who cannot swipe.
  const move = (direction: 1 | -1) => {
    const page = Math.max(1, Math.floor(width / step)) * step;
    const last = Math.max(0, videos.length * step - width);
    list.current?.scrollToOffset({ offset: Math.min(last, Math.max(0, offset.current + direction * page)) });
  };

  const seenCount = videos.filter((v) => watched.has(v.id)).length;
  const ink = readableOnWhite(color);

  return (
    <Card style={styles.card}>
      {tabs}
      <View style={styles.head}>
        <View style={styles.headText}>
          <Text style={[styles.heading, { color: ink }]}>{title}</Text>
          <Text style={styles.meta}>{seenCount > 0 ? t('video_seen_count', seenCount, videos.length) : t('videos_count', videos.length)}</Text>
        </View>
        <Arrow icon="chevron-left" label={t('video_page_previous')} color={color} onPress={() => move(-1)} />
        <Arrow icon="chevron-right" label={t('video_page_next')} color={color} onPress={() => move(1)} />
      </View>
      {showProgress && videos.length > 0 && (
        <View style={styles.track} role="progressbar" aria-valuemin={0} aria-valuemax={videos.length} aria-valuenow={seenCount}>
          <View style={[styles.fill, { backgroundColor: color, width: `${(seenCount / videos.length) * 100}%` }]} />
        </View>
      )}

      {playing && (
        <View style={styles.player}>
          <View style={tall ? { width: TALL.width } : styles.wide}>
            <YouTubeEmbed
              key={playing.id}
              videoId={playing.id}
              height={tall ? TALL.height : undefined}
              autoplay
              start={skipIntro ? playing.start : undefined}
              onWatched={() => {
                watched.mark(playing.id);
                onWatched?.();
              }}
            />
            <Text style={styles.title}>{cleanVideoTitle(playing.title ?? '')}</Text>
            <View style={styles.actions}>
              <Action icon="close" label={t('video_close')} color={color} onPress={() => setPlayingId(undefined)} />
              <Action
                icon="open-in-new"
                label={t('video_open_youtube')}
                color={color}
                onPress={() => Linking.openURL(`https://www.youtube.com/watch?v=${playing.id}`)}
              />
            </View>
          </View>
        </View>
      )}

      <FlatList
        ref={list}
        horizontal
        data={videos}
        keyExtractor={(video) => video.id}
        extraData={[playingId, seenCount]}
        initialScrollIndex={wantedIndex > 0 ? wantedIndex : undefined}
        getItemLayout={(_, index) => ({ length: step, offset: step * index, index })}
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        onScroll={(event) => {
          offset.current = event.nativeEvent.contentOffset.x;
        }}
        scrollEventThrottle={100}
        showsHorizontalScrollIndicator
        contentContainerStyle={styles.row}
        renderItem={({ item: video }) => {
          const seen = watched.has(video.id);
          const name = cleanVideoTitle(video.title ?? '');
          return (
            <Pressable
              role="button"
              aria-label={`${t('a11y_play_video_named', name)}${seen ? `. ${t('video_seen')}` : ''}`}
              aria-selected={video.id === playingId}
              onPress={() => {
                setPlayingId(video.id);
                onPlay?.(video);
              }}
              style={({ pressed }) => [{ width: size.width, marginRight: GAP }, pressed && { opacity: 0.7 }]}>
              <View style={[styles.thumb, size, video.id === playingId && { borderWidth: 3, borderColor: color }]}>
                {video.vertical ? (
                  <>
                    {/* The upright thumbnail, whole, over a blurred copy of itself. */}
                    <Image source={{ uri: `https://i.ytimg.com/vi/${video.id}/oar2.jpg` }} alt="" style={StyleSheet.absoluteFill} contentFit="cover" blurRadius={12} />
                    <Image source={{ uri: `https://i.ytimg.com/vi/${video.id}/oar2.jpg` }} alt="" style={StyleSheet.absoluteFill} contentFit="contain" />
                  </>
                ) : (
                  <Image source={{ uri: `https://i.ytimg.com/vi/${video.id}/mqdefault.jpg` }} alt="" style={StyleSheet.absoluteFill} contentFit="cover" />
                )}
                <MaterialIcons name="play-circle-filled" size={40} color="#FFFFFF" />
                {durationBadge && !!video.minutes && (
                  <View style={styles.length}>
                    <Text style={styles.badgeText}>{video.minutes} min</Text>
                  </View>
                )}
                {seen && (
                  <View style={styles.badge}>
                    <MaterialIcons name="check-circle" size={14} color="#FFFFFF" />
                    <Text style={styles.badgeText}>{t('video_seen')}</Text>
                  </View>
                )}
              </View>
              <Text numberOfLines={2} style={styles.title}>
                {name}
              </Text>
              {!durationBadge && !!video.minutes && <Text style={styles.meta}>{video.minutes} min</Text>}
            </Pressable>
          );
        }}
      />
    </Card>
  );
}

function Arrow({ icon, label, color, onPress }: { icon: 'chevron-left' | 'chevron-right'; label: string; color: string; onPress: () => void }) {
  return (
    <Pressable role="button" aria-label={label} onPress={onPress} style={({ pressed }) => [styles.arrow, { backgroundColor: `${color}14` }, pressed && { opacity: 0.6 }]}>
      <MaterialIcons name={icon} size={26} color={color} />
    </Pressable>
  );
}

function Action({ icon, label, color, onPress }: { icon: 'close' | 'open-in-new'; label: string; color: string; onPress: () => void }) {
  return (
    <Pressable role="button" onPress={onPress} style={({ pressed }) => [styles.action, pressed && { opacity: 0.7 }]}>
      <MaterialIcons name={icon} size={18} color={color} />
      <Text style={[styles.actionText, { color: readableOnWhite(color) }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: 16, gap: 12 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headText: { flex: 1 },
  heading: { ...Type.bodyStrong, textTransform: 'uppercase' },
  arrow: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  player: { alignItems: 'center' },
  wide: { width: '100%', maxWidth: 560 },
  actions: { flexDirection: 'row', justifyContent: 'space-between' },
  action: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 },
  actionText: { ...Type.label },
  row: { paddingBottom: 10 },
  thumb: { borderRadius: 14, overflow: 'hidden', backgroundColor: '#000000', alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', left: 6, bottom: 6, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(0, 0, 0, 0.7)', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 },
  length: { position: 'absolute', right: 6, bottom: 6, backgroundColor: 'rgba(0, 0, 0, 0.7)', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 },
  badgeText: { ...Type.micro, color: '#FFFFFF', fontVariant: ['tabular-nums'] },
  track: { height: 6, borderRadius: 3, backgroundColor: 'rgba(0, 0, 0, 0.08)', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 3 },
  title: { ...Type.caption, color: '#1C1B1F', marginTop: 6 },
  meta: { ...Type.micro, color: '#49454F', fontVariant: ['tabular-nums'] },
});
