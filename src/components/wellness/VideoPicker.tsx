import { MaterialIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useI18n } from '@/i18n';
import { Type } from '@/typography';
import { readableOnWhite } from '@/utils/colors';
import { cleanVideoTitle } from '@/utils/titles';
import type { ChecklistVideo } from './ChecklistScreen';

/** A sheet from the bottom with a list of videos to choose one from. */
export function VideoPicker({
  title,
  videos,
  selectedId,
  watched,
  color,
  onPick,
  onClose,
}: {
  title: string;
  videos: ChecklistVideo[];
  selectedId: string;
  watched: { has: (id: string) => boolean };
  color: string;
  onPick: (video: ChecklistVideo) => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const ink = readableOnWhite(color);

  return (
    <Modal transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} aria-hidden tabIndex={-1} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom }]}>
          <View style={styles.head}>
            <View style={styles.headText}>
              <Text role="heading" style={[styles.heading, { color: ink }]}>
                {title}
              </Text>
              <Text style={styles.meta}>{t('workout_list_count', videos.length)}</Text>
            </View>
            <Pressable role="button" aria-label={t('video_close')} onPress={onClose} style={({ pressed }) => [styles.close, pressed && { opacity: 0.6 }]}>
              <MaterialIcons name="close" size={24} color={ink} />
            </Pressable>
          </View>
          <FlatList
            data={videos}
            keyExtractor={(video) => video.id}
            renderItem={({ item: video }) => {
              const selected = video.id === selectedId;
              const seen = watched.has(video.id);
              const name = cleanVideoTitle(video.title ?? '');
              return (
                <Pressable
                  role="button"
                  aria-selected={selected}
                  onPress={() => onPick(video)}
                  style={({ pressed }) => [styles.item, selected && { backgroundColor: `${color}14` }, pressed && { opacity: 0.7 }]}>
                  <View style={styles.thumb}>
                    <Image source={{ uri: `https://i.ytimg.com/vi/${video.id}/mqdefault.jpg` }} alt="" style={StyleSheet.absoluteFill} contentFit="cover" />
                  </View>
                  <View style={styles.info}>
                    <Text style={styles.title} numberOfLines={3}>
                      {name}
                    </Text>
                    <Text style={styles.meta}>{[video.minutes ? `${video.minutes} min` : '', seen ? t('video_seen') : ''].filter(Boolean).join(' · ')}</Text>
                  </View>
                  {selected && <MaterialIcons name="check-circle" size={22} color={ink} />}
                </Pressable>
              );
            }}
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', backgroundColor: 'rgba(0, 0, 0, 0.5)' },
  sheet: { width: '100%', maxWidth: 640, maxHeight: '85%', backgroundColor: '#FFFFFF', borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 12, paddingTop: 8 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 6 },
  headText: { flex: 1 },
  heading: { ...Type.bodyStrong, textTransform: 'uppercase' },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 8, borderRadius: 12 },
  thumb: { width: 112, aspectRatio: 16 / 9, borderRadius: 10, overflow: 'hidden', backgroundColor: '#000000' },
  info: { flex: 1, gap: 2 },
  title: { ...Type.label, color: '#1C1B1F' },
  meta: { ...Type.caption, color: '#49454F' },
});
