export const WELCOME_VIDEO_ID = 'svu0pBMNFuY';

/** Home carousels: each lists the items of its kind that were opened most recently. */
export const HOME_SECTIONS = [
  {
    kind: 'talk',
    titleKey: 'home_conversations',
    seeAllKey: 'home_see_all',
    href: '/talks',
    emptyKey: 'home_empty_conversations',
    color: '#13B7CA',
    icon: 'chat-outline',
  },
  {
    kind: 'nutrition',
    titleKey: 'home_nutrition',
    seeAllKey: 'home_see_all',
    href: '/nutrition',
    emptyKey: 'home_empty_nutrition',
    color: '#98A784',
    icon: 'food',
  },
  {
    kind: 'workout',
    titleKey: 'home_exercises',
    seeAllKey: 'home_see_all',
    href: '/workout',
    emptyKey: 'home_empty_exercises',
    color: '#F2AD38',
    icon: 'dumbbell',
  },
] as const;
