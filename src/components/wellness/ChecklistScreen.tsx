import { useState, type ReactNode } from 'react';

import { useDateParam } from '@/hooks/useDateParam';
import { useI18n } from '@/i18n';
import type { StringKey } from '@/i18n/strings';
import { dailyKey, useStoredBool } from '@/services/storage';
import { Colors, sectionById, type SectionId } from '@/theme';
import { HintCarousel, type HintVariant } from './HintCarousel';
import { VideoCard } from '@/components/pillar';
import { Card, Checkbox, ScreenScroll, SectionTitle } from '@/components/ui';

export interface ChecklistItem {
  /** Preference prefix; stored as `<prefix>_<dd-MM-yyyy>`. */
  prefix: string;
  labelKey: StringKey;
  /** One is chosen at random each time the screen opens. */
  videos: (string | ChecklistVideo)[];
}

export interface ChecklistVideo {
  id: string;
  /** YouTube oEmbed title; also used for the player accessibility label. */
  title?: string;
}

function pickRandomVideo(videos: ChecklistItem['videos']): string | ChecklistVideo | undefined {
  if (videos.length === 0) return undefined;
  return videos[Math.floor(Math.random() * videos.length)];
}

interface Props {
  section: SectionId;
  hintKeys: StringKey[];
  hintIntervalMs: number;
  hintVariant: HintVariant;
  sectionTitleKey: StringKey;
  items: ChecklistItem[];
  /** Workout/Temperance use the dark navy "pro max" look. */
  dark?: boolean;
  labelSize?: number;
  header?: ReactNode;
}

/** Shared layout of the Workout, Temperance, Air, Rest and Trust fragments. */
export function ChecklistScreen({
  section,
  hintKeys,
  hintIntervalMs,
  hintVariant,
  sectionTitleKey,
  items,
  dark = false,
  labelSize = 14,
  header,
}: Props) {
  const { t } = useI18n();
  const date = useDateParam();
  const color = sectionById(section).color;
  const [videos] = useState(() => items.map((item) => pickRandomVideo(item.videos)));

  return (
    <ScreenScroll background={dark ? Colors.darkNavyBg : color}>
      <HintCarousel hintKeys={hintKeys} intervalMs={hintIntervalMs} variant={hintVariant} color={color} />
      {header}
      <SectionTitle color={dark ? Colors.textMiddle : Colors.white}>{t(sectionTitleKey)}</SectionTitle>
      {items.map((item, index) => (
        <ChecklistItemCard
          key={item.prefix}
          storageKey={dailyKey(item.prefix, date)}
          label={t(item.labelKey)}
          video={videos[index]}
          color={color}
          dark={dark}
          labelSize={labelSize}
        />
      ))}
    </ScreenScroll>
  );
}

function ChecklistItemCard({
  storageKey,
  label,
  video,
  color,
  dark,
  labelSize,
}: {
  storageKey: string;
  label: string;
  video: string | ChecklistVideo | undefined;
  color: string;
  dark: boolean;
  labelSize: number;
}) {
  const [checked, setChecked] = useStoredBool(storageKey);
  const videoId = typeof video === 'string' ? video : video?.id;
  const videoTitle = typeof video === 'string' ? undefined : video?.title;
  const cardBackground = dark ? Colors.proMaxCardBg : Colors.white;

  const checkbox = (
    <Checkbox
      checked={checked}
      onToggle={setChecked}
      color={color}
      label={label}
      labelStyle={{ color: dark ? Colors.textLow : color, fontSize: labelSize }}
    />
  );

  // Items without a video yet still show their checkbox.
  if (!videoId) {
    return <Card style={{ backgroundColor: cardBackground }}>{checkbox}</Card>;
  }

  return (
    <VideoCard
      background={cardBackground}
      videoId={videoId}
      videoTitle={videoTitle}
      header={checkbox}
    />
  );
}
