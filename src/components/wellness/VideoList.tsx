import { MaterialIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useI18n } from '@/i18n';
import { Type } from '@/typography';
import { cleanVideoTitle } from '@/utils/titles';
import { readableOnWhite } from '@/utils/colors';
import type { ChecklistVideo } from './ChecklistScreen';

/** Few rows per page, so the player above stays in view while choosing. */
const PAGE_SIZE = 5;

/** Collapsible, paged list of every video of one habit. */
export function VideoList({
  videos,
  currentId,
  isWatched,
  color,
  onSelect,
}: {
  videos: ChecklistVideo[];
  currentId: string;
  isWatched: (id: string) => boolean;
  color: string;
  onSelect: (video: ChecklistVideo) => void;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(0);
  const pages = Math.ceil(videos.length / PAGE_SIZE);
  const ink = readableOnWhite(color);
  const seenCount = videos.filter((v) => isWatched(v.id)).length;

  const toggle = () => {
    // Open on the page that holds the video in the player.
    if (!open) setPage(Math.max(0, Math.floor(videos.findIndex((v) => v.id === currentId) / PAGE_SIZE)));
    setOpen(!open);
  };

  return (
    <View style={styles.wrap}>
      <Pressable
        role="button"
        aria-expanded={open}
        onPress={toggle}
        style={({ pressed }) => [styles.toggle, pressed && { opacity: 0.7 }]}>
        <Text style={[styles.toggleText, { color: ink }]}>{open ? t('video_hide_list') : t('video_see_all', videos.length)}</Text>
        <MaterialIcons name={open ? 'expand-less' : 'expand-more'} size={22} color={color} />
      </Pressable>

      {open && (
        <>
          {seenCount > 0 && <Text style={[styles.minutes, styles.count]}>{t('video_seen_count', seenCount, videos.length)}</Text>}
          {videos.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map((video) => {
            const current = video.id === currentId;
            return (
              <Pressable
                key={video.id}
                role="button"
                aria-selected={current}
                onPress={() => onSelect(video)}
                style={({ pressed }) => [styles.row, current && { backgroundColor: `${color}1F` }, pressed && { opacity: 0.7 }]}>
                <Image
                  source={{ uri: `https://i.ytimg.com/vi/${video.id}/mqdefault.jpg` }}
                  alt=""
                  style={styles.thumb}
                  contentFit="cover"
                />
                <View style={styles.rowText}>
                  <Text numberOfLines={2} style={styles.title}>
                    {cleanVideoTitle(video.title ?? '')}
                  </Text>
                  <Text style={styles.minutes}>
                    {[video.minutes ? `${video.minutes} min` : '', isWatched(video.id) ? t('video_seen') : ''].filter(Boolean).join(' · ')}
                  </Text>
                </View>
                {isWatched(video.id) && <MaterialIcons name="check-circle" size={20} color={color} aria-label={t('video_seen')} />}
              </Pressable>
            );
          })}
          <View style={styles.pager}>
            <PageButton icon="chevron-left" label={t('video_page_previous')} color={color} disabled={page === 0} onPress={() => setPage(page - 1)} />
            <Text style={styles.minutes}>
              {page + 1} / {pages}
            </Text>
            <PageButton icon="chevron-right" label={t('video_page_next')} color={color} disabled={page >= pages - 1} onPress={() => setPage(page + 1)} />
          </View>
        </>
      )}
    </View>
  );
}

function PageButton({
  icon,
  label,
  color,
  disabled,
  onPress,
}: {
  icon: 'chevron-left' | 'chevron-right';
  label: string;
  color: string;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      role="button"
      aria-label={label}
      aria-disabled={disabled}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.pageButton, disabled && { opacity: 0.35 }, pressed && { opacity: 0.7 }]}>
      <MaterialIcons name={icon} size={26} color={color} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: 8, gap: 4 },
  toggle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, minHeight: 44 },
  toggleText: { ...Type.label },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 6, borderRadius: 12 },
  thumb: { width: 96, height: 54, borderRadius: 8, backgroundColor: '#000000' },
  rowText: { flex: 1 },
  title: { ...Type.caption, color: '#1C1B1F' },
  minutes: { ...Type.micro, color: '#49454F', fontVariant: ['tabular-nums'] },
  count: { textAlign: 'center' },
  pager: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16 },
  pageButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
