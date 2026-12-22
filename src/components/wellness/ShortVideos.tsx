import { MaterialIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { YouTubeEmbed } from '@/components/media/YouTubeEmbed';
import { Card } from '@/components/ui';
import { useWatched } from '@/hooks/useWatched';
import { useI18n } from '@/i18n';
import { sectionById } from '@/theme';
import { Type } from '@/typography';
import { readableOnWhite } from '@/utils/colors';
import type { ChecklistVideo } from './ChecklistScreen';

const COLOR = sectionById('workout').color;
const PLAYER_WIDTH = 270;
const PLAYER_HEIGHT = 480;

/** A row of vertical videos; the chosen one plays in a tall player above the row. */
export function ShortVideos({ videos }: { videos: ChecklistVideo[] }) {
  const { t } = useI18n();
  const watched = useWatched();
  const [playingId, setPlayingId] = useState<string>();
  const playing = videos.find((v) => v.id === playingId);

  return (
    <Card style={styles.card}>
      <Text style={[styles.heading, { color: readableOnWhite(COLOR) }]}>{t('shorts_title')}</Text>

      {playing && (
        <View style={styles.player}>
          <View style={{ width: PLAYER_WIDTH }}>
            <YouTubeEmbed key={playing.id} videoId={playing.id} height={PLAYER_HEIGHT} autoplay onWatched={() => watched.mark(playing.id)} />
            <Text style={styles.caption}>{playing.title}</Text>
            <View style={styles.actions}>
              <Action icon="close" label={t('shorts_close')} onPress={() => setPlayingId(undefined)} />
              <Action icon="open-in-new" label={t('video_open_youtube')} onPress={() => Linking.openURL(`https://www.youtube.com/shorts/${playing.id}`)} />
            </View>
          </View>
        </View>
      )}

      <ScrollView horizontal showsHorizontalScrollIndicator contentContainerStyle={styles.row}>
        {videos.map((video) => {
          const seen = watched.has(video.id);
          return (
            <Pressable
              key={video.id}
              role="button"
              aria-label={`${t('a11y_play_video_named', video.title ?? '')}${seen ? `. ${t('video_seen')}` : ''}`}
              aria-selected={video.id === playingId}
              onPress={() => setPlayingId(video.id)}
              style={({ pressed }) => [styles.item, pressed && { opacity: 0.7 }]}>
              <View style={[styles.thumb, video.id === playingId && { borderColor: COLOR }]}>
                <Image source={{ uri: `https://i.ytimg.com/vi/${video.id}/hqdefault.jpg` }} alt="" style={StyleSheet.absoluteFill} contentFit="cover" />
                <MaterialIcons name="play-circle-filled" size={40} color="#FFFFFF" />
                {seen && (
                  <View style={styles.badge}>
                    <MaterialIcons name="check-circle" size={14} color="#FFFFFF" />
                    <Text style={styles.badgeText}>{t('video_seen')}</Text>
                  </View>
                )}
              </View>
              <Text numberOfLines={3} style={styles.caption}>
                {video.title}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </Card>
  );
}

function Action({ icon, label, onPress }: { icon: 'close' | 'open-in-new'; label: string; onPress: () => void }) {
  return (
    <Pressable role="button" onPress={onPress} style={({ pressed }) => [styles.action, pressed && { opacity: 0.7 }]}>
      <MaterialIcons name={icon} size={18} color={COLOR} />
      <Text style={[styles.actionText, { color: readableOnWhite(COLOR) }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: 16, gap: 12 },
  heading: { ...Type.bodyStrong, textTransform: 'uppercase' },
  player: { alignItems: 'center' },
  actions: { flexDirection: 'row', justifyContent: 'space-between' },
  action: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 },
  actionText: { ...Type.label },
  row: { gap: 12, paddingBottom: 8 },
  item: { width: 126 },
  thumb: { width: 126, height: 224, borderRadius: 14, overflow: 'hidden', backgroundColor: '#000000', borderWidth: 3, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', left: 6, bottom: 6, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(0, 0, 0, 0.7)', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 },
  badgeText: { ...Type.micro, color: '#FFFFFF' },
  caption: { ...Type.caption, color: '#1C1B1F', marginTop: 6 },
});
