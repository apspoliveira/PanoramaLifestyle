import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useEffect } from 'react';
import { Redirect, router, usePathname } from 'expo-router';
import {
  TabList,
  Tabs,
  TabSlot,
  TabTrigger,
  type TabTriggerSlotProps,
} from 'expo-router/ui';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { NotificationTapHandler } from '@/components/notifications/NotificationTapHandler';
import { BackButton } from '@/components/navigation/BackButton';
import { useI18n } from '@/i18n';
import { useProfile } from '@/services/profile';
import { Colors, SECTIONS, type SectionId } from '@/theme';
import { Fonts, Type } from '@/typography';

type TabIcon = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

type BottomTab = {
  name: string;
  href: `/${string}`;
  labelKey: 'nav_home' | 'nav_talks' | 'nav_meal' | 'nav_exercise' | 'nav_settings';
  icon: TabIcon;
  /** Filled variant shown while the tab is selected. */
  activeIcon: TabIcon;
  color: string;
};

const TABS: BottomTab[] = [
  {
    name: 'home',
    href: '/home',
    labelKey: 'nav_home',
    icon: 'home-outline',
    activeIcon: 'home',
    color: Colors.home,
  },
  {
    name: 'talks',
    href: '/talks',
    labelKey: 'nav_talks',
    icon: 'chat-outline',
    activeIcon: 'chat',
    color: Colors.talks,
  },
  {
    name: 'nutrition',
    href: '/nutrition',
    labelKey: 'nav_meal',
    icon: 'silverware-fork-knife',
    activeIcon: 'silverware-fork-knife',
    color: Colors.nutrition,
  },
  {
    name: 'workout',
    href: '/workout',
    labelKey: 'nav_exercise',
    icon: 'dumbbell',
    activeIcon: 'dumbbell',
    color: Colors.workout,
  },
  {
    name: 'settings',
    href: '/settings',
    labelKey: 'nav_settings',
    icon: 'cog-outline',
    activeIcon: 'cog',
    color: Colors.settings,
  },
];

function BottomTabButton({
  children,
  isFocused,
  icon,
  activeIcon,
  activeColor,
  forceFocused = false,
  ...props
}: TabTriggerSlotProps & { icon: TabIcon; activeIcon: TabIcon; activeColor: string; forceFocused?: boolean }) {
  const focused = isFocused || forceFocused;
  return (
    <Pressable
      {...props}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      style={({ pressed }) => [styles.tabButton, pressed && styles.pressed]}>
      <View style={[styles.icon, focused && { backgroundColor: `${activeColor}26` }]}>
        <MaterialCommunityIcons name={focused ? activeIcon : icon} size={24} color={focused ? activeColor : '#77776E'} />
      </View>
      <Text style={[styles.tabLabel, focused && styles.activeLabel, focused && { color: activeColor }]}>{children}</Text>
    </Pressable>
  );
}

/** Web: the browser tab and history show where the user is (WCAG 2.4.2). */
function DocumentTitle({ title }: { title: string }) {
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    document.title = title ? `${title} · Panorama Lifestyle` : 'Panorama Lifestyle';
  }, [title]);
  return null;
}

export default function DrawerLayout() {
  const { t } = useI18n();
  const { loaded, profile } = useProfile();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();

  if (loaded && !profile.setupCompleted) return <Redirect href="/setup" />;

  const routeName = pathname.split('/').filter(Boolean).at(-1) ?? '';
  const sectionId: SectionId | undefined =
    routeName === 'talks-nutrition'
      ? 'nutrition'
      : routeName === 'talks-workout'
        ? 'workout'
        : SECTIONS.find((section) => section.id === routeName)?.id;
  const titleKey = sectionId ? SECTIONS.find((section) => section.id === sectionId)?.labelKey : undefined;
  const isHome = routeName === 'home';
  const isTalkDetail =
    routeName === 'talks-nutrition' ||
    routeName === 'talks-workout' ||
    (sectionId !== undefined && !TABS.some((tab) => tab.name === sectionId));

  return (
    <View style={styles.root}>
      <NotificationTapHandler />
      <DocumentTitle title={titleKey ? t(titleKey) : ''} />
      {!isHome && (
        <SafeAreaView edges={['top']} style={styles.header}>
          <View style={styles.headerContent}>
            {isTalkDetail || router.canGoBack() ? <BackButton fallback={isTalkDetail ? '/talks' : '/home'} /> : <View style={styles.headerSpacer} />}
            <Text style={styles.headerTitle}>{titleKey ? t(titleKey) : ''}</Text>
          </View>
        </SafeAreaView>
      )}
      {/* "history": back (arrow, Android button, browser) walks the screens already visited. */}
      <Tabs style={styles.tabs} options={{ backBehavior: 'history' }}>
        <TabSlot style={styles.slot} />
        <TabList style={[styles.tabList, { bottom: Math.max(insets.bottom, 16) }]}>
          {TABS.map((tab) => (
            <TabTrigger key={tab.name} name={tab.name} href={tab.href} asChild>
              <BottomTabButton
                icon={tab.icon}
                activeIcon={tab.activeIcon}
                activeColor={tab.color}
                // Pillar screens opened from Conversas keep that tab highlighted.
                forceFocused={tab.name === 'talks' && isTalkDetail && routeName !== 'nutrition' && routeName !== 'workout'}>{t(tab.labelKey)}</BottomTabButton>
            </TabTrigger>
          ))}
          {SECTIONS.filter((section) => !TABS.some((tab) => tab.name === section.id)).map((section) => (
            <TabTrigger key={section.id} name={section.id} href={`/${section.id}`} style={styles.hiddenTab} />
          ))}
          <TabTrigger name="talks-nutrition" href="/talks-nutrition" style={styles.hiddenTab} />
          <TabTrigger name="talks-workout" href="/talks-workout" style={styles.hiddenTab} />
        </TabList>
      </Tabs>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.white },
  tabs: { flex: 1 },
  header: { backgroundColor: Colors.white },
  headerContent: { minHeight: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12 },
  headerSpacer: { width: 52 },
  headerTitle: { ...Type.lead, color: Colors.hintCardBg },
  slot: { flex: 1 },
  tabList: {
    position: 'absolute',
    alignSelf: 'center',
    flexDirection: 'row',
    width: '92%',
    maxWidth: 560,
    backgroundColor: Colors.white,
    borderRadius: 44,
    padding: 8,
    boxShadow: '0px 6px 32px rgba(49, 44, 24, 0.10)',
  },
  tabButton: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 4, minHeight: 62 },
  pressed: { opacity: 0.65 },
  icon: { width: 56, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 16 },
  tabLabel: { ...Type.micro, color: '#77776E' },
  activeLabel: { color: Colors.hintCardBg, fontFamily: Fonts.bold },
  hiddenTab: { display: 'none' },
});
