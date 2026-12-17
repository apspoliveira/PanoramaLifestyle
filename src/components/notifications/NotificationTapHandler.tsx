import * as Notifications from 'expo-notifications';
import { router, type Href } from 'expo-router';
import { useEffect } from 'react';

import { SECTIONS } from '@/theme';

let handledNotificationKey: string | null = null;

/** Opens the pillar a reminder belongs to when the user taps it (NotificationReceiver's fragmentID). */
export function NotificationTapHandler() {
  const response = Notifications.useLastNotificationResponse();

  useEffect(() => {
    if (!response) return;
    const { identifier } = response.notification.request;
    const notificationDate = response.notification.date;
    const notificationKey = `${identifier}:${notificationDate}`;
    if (handledNotificationKey === notificationKey) return;

    handledNotificationKey = notificationKey;

    const sectionId = response.notification.request.content.data?.section;
    const sectionExists =
      typeof sectionId === 'string' && SECTIONS.some((section) => section.id === sectionId);

    if (sectionExists) {
      router.navigate(`/${sectionId}` as Href);
    }
  }, [response]);

  return null;
}
