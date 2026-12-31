import { MaterialIcons } from '@expo/vector-icons';
import * as Network from 'expo-network';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { mealImageFor, mealVideoFileFor, mealVideos } from '@/features/nutrition/data/mealMedia';
import { recipeById } from '@/features/nutrition/data/recipes';
import { useI18n } from '@/i18n';
import { Colors } from '@/theme';
import { useToast } from '@/components/feedback/Toast';
import { MealVideoPlayer } from '@/components/media/MealVideoPlayer';
import { YouTubeEmbed } from '@/components/media/YouTubeEmbed';
import { Card } from '@/components/ui';
import { Type } from '@/typography';
import { readableOnWhite } from '@/utils/colors';

interface Props {
  recipeId?: string;
  label: string;
  color: string;
  /** Large card with the photo; otherwise a compact row. */
  featured: boolean;
  playing: boolean;
  onPlay: () => void;
  onOpenRecipe: () => void;
}

/** One meal of the day: photo, title, its video and the way into the recipe. */
export function MealCard({ recipeId, label, color, featured, playing, onPlay, onOpenRecipe }: Props) {
  const { t } = useI18n();
  const toast = useToast();
  // Taller on wide screens, without pushing the other meals out of sight.
  const photoHeight = Math.min(300, Math.max(200, useWindowDimensions().width * 0.4));
  const recipe = recipeById(recipeId);
  const title = recipe?.title ?? t('loading');
  const image = mealImageFor(recipeId);
  const videoFile = mealVideoFileFor(recipeId);
  const videoId = recipeId ? mealVideos[recipeId] : undefined;

  const handlePlayVideo = async () => {
    // A video bundled with the app needs no connection.
    if (videoFile === undefined) {
      const state = await Network.getNetworkStateAsync().catch(() => null);
      if (state?.isConnected === false) return toast(t('no_internet_short'));
      if (!videoId) return toast(t('video_soon'));
    }
    onPlay();
  };

  const play = (
    <Pressable
      role="button"
      aria-label={`${t('a11y_play_video')}: ${title}`}
      onPress={handlePlayVideo}
      style={({ pressed }) => [styles.fab, !featured && styles.fabSmall, { backgroundColor: color, opacity: pressed ? 0.85 : 1 }]}>
      <MaterialIcons name="play-arrow" size={featured ? 30 : 26} color={Colors.white} />
    </Pressable>
  );

  const photo = image !== undefined && <Image source={image} alt="" style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />;

  if (!featured && !playing) {
    return (
      <Card padding={0}>
        <View style={styles.row}>
          <Pressable
            role="button"
            aria-label={`${label}: ${title}`}
            onPress={onOpenRecipe}
            style={({ pressed }) => [styles.rowRecipe, pressed && { opacity: 0.7 }]}>
            <View style={styles.thumb}>{photo}</View>
            <View style={styles.rowText}>
              <Text style={styles.rowLabel}>{label}</Text>
              <Text style={styles.rowTitle}>{title}</Text>
              <View style={styles.rowLink}>
                <Text style={[styles.rowLinkText, { color: readableOnWhite(color) }]}>{t('nutrition_view_recipe')}</Text>
                <MaterialIcons name="chevron-right" size={18} color={color} />
              </View>
            </View>
          </Pressable>
          {play}
        </View>
      </Card>
    );
  }

  return (
    <Card padding={0} style={styles.card}>
      {playing && videoFile !== undefined ? (
        <MealVideoPlayer source={videoFile} />
      ) : playing && videoId ? (
        <YouTubeEmbed videoId={videoId} autoplay />
      ) : (
        <View style={[styles.header, { height: photoHeight }]}>
          {photo}
          <Pressable role="button" aria-label={`${label}: ${title}`} onPress={onOpenRecipe} style={StyleSheet.absoluteFill} />
          {play}
        </View>
      )}
      <View style={styles.body}>
        <Text style={styles.rowLabel}>{label}</Text>
        <Text style={styles.title}>{title}</Text>
        <Pressable
          role="button"
          onPress={onOpenRecipe}
          style={({ pressed }) => [styles.recipeButton, { borderColor: color, opacity: pressed ? 0.7 : 1 }]}>
          <MaterialIcons name="restaurant" size={18} color={color} />
          <Text style={[styles.recipeButtonText, { color: readableOnWhite(color) }]}>{t('nutrition_view_recipe')}</Text>
        </Pressable>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { overflow: 'hidden' },
  header: { backgroundColor: Colors.hintCardBg, alignItems: 'center', justifyContent: 'center' },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0px 3px 8px rgba(0, 0, 0, 0.3)',
  },
  fabSmall: { width: 44, height: 44, borderRadius: 22 },
  body: { padding: 20, gap: 4 },
  title: { ...Type.lead, color: '#000000' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12 },
  rowRecipe: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14 },
  thumb: { width: 64, height: 64, borderRadius: 16, overflow: 'hidden', backgroundColor: Colors.hintCardBg },
  rowText: { flex: 1 },
  rowLabel: { ...Type.eyebrow, color: '#49454F' },
  rowTitle: { ...Type.bodyStrong, color: '#000000', marginTop: 2 },
  rowLink: { flexDirection: 'row', alignItems: 'center', gap: 2, marginTop: 4 },
  rowLinkText: { ...Type.label },
  recipeButton: {
    alignSelf: 'flex-end',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 22,
    paddingHorizontal: 16,
  },
  recipeButtonText: { ...Type.label },
});
