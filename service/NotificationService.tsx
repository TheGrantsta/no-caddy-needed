import { getPracticeRemindersService, markPracticeReminderUpgradedService, getSettingsService } from './DbService';

// The Notifications switch in Settings silences every reminder the app schedules
const remindersAllowed = (): boolean => getSettingsService().notificationsEnabled;

let Notifications: typeof import('expo-notifications') | null = null;

try {
    // Guarded require: the native module may be unavailable (e.g. Expo Go), so the app must still load
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    Notifications = require('expo-notifications');
} catch {
    // Native module not available (e.g., Expo Go without dev build)
}

export const scheduleRoundReminder = async (): Promise<string | null> => {
    if (!remindersAllowed()) return null;
    if (!Notifications) return null;
    try {
        const id = await Notifications.scheduleNotificationAsync({
            content: {
                title: 'Round still in progress',
                body: 'You started a round over 6 hours ago. Did you forget to end it?',
            },
            trigger: {
                type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
                seconds: 6 * 60 * 60,
            },
        });
        return id;
    } catch (e) {
        console.log(e);
        return null;
    }
};

export const cancelRoundReminder = async (notificationId: string | null): Promise<void> => {
    if (!Notifications || !notificationId) return;
    try {
        await Notifications.cancelScheduledNotificationAsync(notificationId);
    } catch (e) {
        console.log(e);
    }
};

export const cancelAllRoundReminders = async (): Promise<void> => {
    if (!Notifications) return;
    try {
        const scheduled = await Notifications.getAllScheduledNotificationsAsync();
        for (const n of scheduled) {
            if (n.content.title === 'Round still in progress') {
                await Notifications.cancelScheduledNotificationAsync(n.identifier);
            }
        }
    } catch (e) {
        console.log(e);
    }
};

export const schedulePracticeReminder = async (label: string, date: Date): Promise<string | null> => {
    if (!remindersAllowed()) return null;
    if (!Notifications) return null;
    try {
        const id = await Notifications.scheduleNotificationAsync({
            content: { title: 'Practice reminder', body: label, data: { type: 'practice-reminder' } },
            trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date },
        });
        return id;
    } catch (e) {
        console.log(e);
        return null;
    }
};

const scheduleDailyOverdueReminder = async (label: string): Promise<string | null> => {
    if (!remindersAllowed()) return null;
    if (!Notifications) return null;
    try {
        const id = await Notifications.scheduleNotificationAsync({
            content: { title: 'Practice reminder', body: label, data: { type: 'practice-reminder' } },
            trigger: { type: Notifications.SchedulableTriggerInputTypes.CALENDAR, repeats: true, hour: 7, minute: 0 },
        });
        return id;
    } catch (e) {
        console.log(e);
        return null;
    }
};

export const upgradeOverdueRemindersService = async (): Promise<void> => {
    const reminders = getPracticeRemindersService();
    const now = new Date();
    for (const reminder of reminders) {
        // Each reminder is upgraded once. Later runs must not replace the daily notification again.
        if (reminder.Upgraded === 1) continue;
        if (new Date(reminder.ScheduledFor) >= now) continue;

        const newId = await scheduleDailyOverdueReminder(reminder.Label);
        // If the daily notification could not be scheduled, the old one is kept and the upgrade is retried on a later run
        if (!newId) continue;

        await cancelPracticeReminder(reminder.NotificationId);
        await markPracticeReminderUpgradedService(reminder.Id, newId);
    }
};

export const cancelPracticeReminder = async (notificationId: string | null): Promise<void> => {
    if (!Notifications || !notificationId) return;
    try {
        await Notifications.cancelScheduledNotificationAsync(notificationId);
    } catch (e) {
        console.log(e);
    }
};

// Asks for notification permission the first time a reminder is saved, not at app launch.
// Returns whether reminders can be delivered.
export const ensureNotificationPermission = async (): Promise<boolean> => {
    if (!Notifications) return false;
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    const requested = await Notifications.requestPermissionsAsync();
    return requested.granted;
};
