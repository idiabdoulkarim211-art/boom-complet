import * as Notifications
from 'expo-notifications';
import * as Location
from 'expo-location';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export async function initNotifications() {
  const { status } =
    await Notifications.getPermissionsAsync();
  if (status !== 'granted') {
    await Notifications.requestPermissionsAsync();
  }
  await Notifications.setNotificationChannelAsync(
    'default',
    {
      name: 'Messages BOOM',
      importance:
        Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF231F7C',
    }
  );
}

export async function getMyLocation() {
  const { status } =
    await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') return null;
  return await Location.getCurrentPositionAsync({});
}

export async function sendLocalNotification(t, b) {
  await Notifications.scheduleNotificationAsync({
    content: { title: t, body: b, sound: true },
    trigger: null,
  });
}
