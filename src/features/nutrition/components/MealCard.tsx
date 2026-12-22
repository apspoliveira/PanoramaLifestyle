import { MaterialIcons } from '@expo/vector-icons';
import * as Network from 'expo-network';
import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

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
  typeLabel: string;
  description: string;
  color: string;
  onOpenRecipe: () => void;
}

/** layout_meal_card.xml: photo header with play button, description and "view recipe". */
export function MealCard({ recipeId, typeLabel, description, color, onOpenRecipe }: Props) {
  const { t } = useI18n();
  const toast = useToast();
  const [playing, setPlaying] = useState(false);
  const recipe = recipeById(recipeId);
  const image = mealImageFor(recipeId);
  const videoFile = mealVideoFileFor(recipeId);
  const videoId = recipeId ? mealVideos[recipeId] : undefined;

  const handlePlayVideo = async () => {
    if (videoFile !== undefined) {
      // Bundled with the app: no connection needed.
      setPlaying(true);
      return;
    }
    const state = await Network.getNetworkStateAsync().catch(() => null);
    if (state?.isConnected === false) {
      toast(t('no_internet_short'));
    } else if (videoId) {
      setPlaying(true);
    } else {
      toast(t('video_soon'));
    }
  };

  return (
    <Card padding={0} style={styles.card}>
      {playing && videoFile !== undefined ? (
        <MealVideoPlayer source={videoFile} />
      ) : playing && videoId ? (
        <YouTubeEmbed videoId={videoId} autoplay />
      ) : (
        <View style={styles.header}>
          {image !== undefined && (
            <Image source={image} alt="" style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
          )}
          <View style={styles.overlay}>
            <Text style={styles.type}>{typeLabel}</Text>
            <Text style={styles.title}>{recipe?.title ?? t('loading')}</Text>
            <Pressable
              role="button"
              aria-label={t('a11y_play_video')}
              onPress={handlePlayVideo}
              style={({ pressed }) => [
                styles.fab,
                { backgroundColor: color, opacity: pressed ? 0.85 : 1 },
              ]}>
              <MaterialIcons name="play-arrow" size={30} color={Colors.white} />
            </Pressable>
          </View>
        </View>
      )}
      <View style={styles.body}>
        <Text style={styles.description}>{description}</Text>
        <Pressable
          role="button"
          onPress={onOpenRecipe}
          style={({ pressed }) => [
            styles.recipeButton,
            { borderColor: color, opacity: pressed ? 0.7 : 1 },
          ]}>
          <MaterialIcons name="restaurant" size={18} color={color} />
          <Text style={[styles.recipeButtonText, { color: readableOnWhite(color) }]}>{t('nutrition_view_recipe')}</Text>
        </Pressable>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
  },
  header: {
    height: 200,
    backgroundColor: Colors.hintCardBg,
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.48)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  type: { ...Type.eyebrow, color: 'rgba(255, 255, 255, 0.95)' },
  title: { ...Type.lead, color: Colors.white,
    
    textAlign: 'center',
    marginTop: 4 },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
    boxShadow: '0px 3px 8px rgba(0, 0, 0, 0.3)',
  },
  body: {
    padding: 20,
  },
  description: { ...Type.body, color: '#000000',
    opacity: 0.7 },
  recipeButton: {
    alignSelf: 'flex-end',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  recipeButtonText: { ...Type.label },
});
