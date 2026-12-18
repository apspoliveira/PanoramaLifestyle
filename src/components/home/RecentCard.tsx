import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, type Href } from 'expo-router';
import { Pressable, StyleSheet, Text, View, type DimensionValue } from 'react-native';

import { Card } from '@/components/ui';
import { mealImageFor } from '@/features/nutrition/data/mealMedia';
import type { RecentItem } from '@/services/recents';
import { Colors } from '@/theme';
import { Fonts, Type } from '@/typography';

type IconName = keyof typeof MaterialCommunityIcons.glyphMap;

interface Props {
  item: RecentItem;
  color: string;
  icon: IconName;
  dateLabel: string;
  width: DimensionValue;
}

function imageFor(item: RecentItem) {
  if (item.kind === 'nutrition') return mealImageFor(item.id);
  return { uri: `https://i.ytimg.com/vi/${item.id}/hqdefault.jpg` };
}

/** Recently viewed item: photo header like the nutrition meal cards, then title, date and category. */
export function RecentCard({ item, color, icon, dateLabel, width }: Props) {
  const image = imageFor(item);
  const isVideo = item.kind !== 'nutrition';

  return (
    <Pressable
      role="link"
      aria-label={item.title}
      onPress={() => router.navigate(item.href as Href)}
      style={({ pressed }) => [{ width }, pressed && styles.pressed]}>
      <Card padding={0} style={styles.card}>
        <View style={styles.header}>
          {image !== undefined && (
            <Image source={image} alt="" style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
          )}
          <View style={styles.overlay}>
            <Text style={styles.type}>{item.category}</Text>
            {isVideo && (
              <View style={[styles.play, { backgroundColor: color }]}>
                <MaterialCommunityIcons name="play" size={26} color={Colors.white} />
              </View>
            )}
          </View>
        </View>
        <View style={styles.body}>
          <Text numberOfLines={3} style={styles.title}>
            {item.title}
          </Text>
          <Text style={styles.date}>{dateLabel}</Text>
          <Pressable
            role="button"
            aria-label={item.category}
            onPress={(event) => {
              event.stopPropagation();
              router.navigate(item.categoryHref as Href);
            }}
            hitSlop={8}
            style={({ pressed }) => [styles.category, { borderColor: color }, pressed && styles.pressed]}>
            <MaterialCommunityIcons name={icon} size={17} color={color} />
            <Text style={[styles.categoryText, { color }]}>{item.category}</Text>
          </Pressable>
        </View>
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.8 },
  card: { overflow: 'hidden', height: '100%' },
  header: { height: 130, backgroundColor: Colors.hintCardBg },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.376)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
  },
  type: { ...Type.eyebrow, color: 'rgba(255, 255, 255, 0.85)' },
  play: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    boxShadow: '0px 3px 8px rgba(0, 0, 0, 0.3)',
  },
  body: { padding: 16, flex: 1 },
  title: { ...Type.bodyStrong, color: '#000000' },
  date: { ...Type.caption, color: '#5C6B82', marginTop: 6, marginBottom: 12 },
  category: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 8,
    marginTop: 'auto',
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  categoryText: { ...Type.label, fontFamily: Fonts.bold },
});
