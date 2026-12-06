import { useState, useEffect } from 'react';

export function useNotifications() {
  const [permission, setPermission] = useState(
    typeof Notification !== 'undefined' ? Notification.permission : 'denied'
  );

  async function requestPermission() {
    if (typeof Notification === 'undefined') return 'denied';
    const result = await Notification.requestPermission();
    setPermission(result);
    return result;
  }

  function sendNotification(title, options = {}) {
    if (permission !== 'granted') return;
    try {
      new Notification(title, {
        icon: '🍽️',
        badge: '🍽️',
        ...options,
      });
    } catch (e) {
      console.error('Notification error:', e);
    }
  }

  return { permission, requestPermission, sendNotification };
}
