import {
    scheduleRoundReminder,
    cancelRoundReminder,
    cancelAllRoundReminders,
    schedulePracticeReminder,
    cancelPracticeReminder,
    upgradeOverdueRemindersService,
    ensureNotificationPermission,
} from '../../service/NotificationService';
import { getPracticeRemindersService, updatePracticeReminderNotificationIdService, markPracticeReminderUpgradedService, getSettingsService } from '../../service/DbService';
import * as Notifications from 'expo-notifications';

jest.mock('../../service/DbService', () => ({
    getPracticeRemindersService: jest.fn(),
    updatePracticeReminderNotificationIdService: jest.fn().mockResolvedValue(undefined),
    markPracticeReminderUpgradedService: jest.fn().mockResolvedValue(undefined),
    getSettingsService: jest.fn(() => ({ notificationsEnabled: true })),
}));

const mockGetSettings = getSettingsService as jest.Mock;

const mockGetPracticeReminders = getPracticeRemindersService as jest.Mock;
const mockUpdateNotificationId = updatePracticeReminderNotificationIdService as jest.Mock;
const mockMarkUpgraded = markPracticeReminderUpgradedService as jest.Mock;

jest.mock('expo-notifications', () => ({
    SchedulableTriggerInputTypes: { TIME_INTERVAL: 'timeInterval', DATE: 'date', CALENDAR: 'calendar' },
    scheduleNotificationAsync: jest.fn(),
    cancelScheduledNotificationAsync: jest.fn(),
    getAllScheduledNotificationsAsync: jest.fn(),
    setNotificationHandler: jest.fn(),
    getPermissionsAsync: jest.fn(),
    requestPermissionsAsync: jest.fn(),
}));

const mockSchedule = Notifications.scheduleNotificationAsync as jest.Mock;
const mockCancel = Notifications.cancelScheduledNotificationAsync as jest.Mock;
const mockGetAllScheduled = Notifications.getAllScheduledNotificationsAsync as jest.Mock;

describe('NotificationService', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('scheduleRoundReminder', () => {
        it('schedules a notification for 6 hours', async () => {
            mockSchedule.mockResolvedValue('notification-id-123');

            const result = await scheduleRoundReminder();

            expect(mockSchedule).toHaveBeenCalledWith({
                content: {
                    title: 'Round still in progress',
                    body: 'You started a round over 6 hours ago. Did you forget to end it?',
                },
                trigger: {
                    type: 'timeInterval',
                    seconds: 6 * 60 * 60,
                },
            });
            expect(result).toBe('notification-id-123');
        });

        it('returns null when scheduling fails', async () => {
            const consoleSpy = jest.spyOn(console, 'log').mockImplementation();
            mockSchedule.mockRejectedValue(new Error('failed'));

            const result = await scheduleRoundReminder();

            expect(result).toBeNull();
            consoleSpy.mockRestore();
        });
    });

    describe('cancelRoundReminder', () => {
        it('cancels a scheduled notification by ID', async () => {
            mockCancel.mockResolvedValue(undefined);

            await cancelRoundReminder('notification-id-123');

            expect(mockCancel).toHaveBeenCalledWith('notification-id-123');
        });

        it('handles cancellation of null ID gracefully', async () => {
            await cancelRoundReminder(null);

            expect(mockCancel).not.toHaveBeenCalled();
        });
    });

    describe('schedulePracticeReminder', () => {
        it('shouldSchedulePracticeReminderAtSpecificDate', async () => {
            mockSchedule.mockResolvedValue('practice-notif-id-1');
            const date = new Date('2026-03-15T08:00:00.000Z');

            const result = await schedulePracticeReminder('Morning putting', date);

            expect(mockSchedule).toHaveBeenCalledWith({
                content: {
                    title: 'Practice reminder',
                    body: 'Morning putting',
                    data: { type: 'practice-reminder' },
                },
                trigger: {
                    type: 'date',
                    date,
                },
            });
            expect(result).toBe('practice-notif-id-1');
        });

        it('returns null when scheduling fails', async () => {
            const consoleSpy = jest.spyOn(console, 'log').mockImplementation();
            mockSchedule.mockRejectedValue(new Error('failed'));

            const result = await schedulePracticeReminder('Test', new Date());

            expect(result).toBeNull();
            consoleSpy.mockRestore();
        });
    });

    describe('cancelAllRoundReminders', () => {
        it('shouldCancelScheduledNotificationWithRoundStillInProgressTitle', async () => {
            mockGetAllScheduled.mockResolvedValue([
                { identifier: 'round-notif-1', content: { title: 'Round still in progress' } },
            ]);

            await cancelAllRoundReminders();

            expect(mockCancel).toHaveBeenCalledWith('round-notif-1');
        });

        it('shouldNotCancelNotificationWithDifferentTitle', async () => {
            mockGetAllScheduled.mockResolvedValue([
                { identifier: 'practice-notif-1', content: { title: 'Practice reminder' } },
            ]);

            await cancelAllRoundReminders();

            expect(mockCancel).not.toHaveBeenCalled();
        });
    });

    describe('upgradeOverdueRemindersService', () => {
        const overdueReminder = {
            Id: 1, Label: 'Putting practice', NotificationId: 'old-id',
            ScheduledFor: new Date(Date.now() - 1000).toISOString(), Created_At: '',
        };
        const futureReminder = {
            Id: 2, Label: 'Chipping practice', NotificationId: 'future-id',
            ScheduledFor: new Date(Date.now() + 86400000).toISOString(), Created_At: '',
        };

        beforeEach(() => {
            mockGetPracticeReminders.mockReturnValue([]);
            mockUpdateNotificationId.mockResolvedValue(undefined);
        });

        it('schedulesDailyReminderForEachOverdueReminder', async () => {
            mockGetPracticeReminders.mockReturnValue([overdueReminder]);
            mockSchedule.mockResolvedValue('daily-id');

            await upgradeOverdueRemindersService();

            expect(mockSchedule).toHaveBeenCalledWith(expect.objectContaining({
                trigger: expect.objectContaining({ type: 'calendar', repeats: true, hour: 7 }),
            }));
        });

        it('cancelsOldNotificationBeforeSchedulingNewOne', async () => {
            mockGetPracticeReminders.mockReturnValue([overdueReminder]);
            mockSchedule.mockResolvedValue('daily-id');

            await upgradeOverdueRemindersService();

            expect(mockCancel).toHaveBeenCalledWith('old-id');
        });

        it('marksTheReminderAsUpgradedWithItsDailyNotification', async () => {
            mockGetPracticeReminders.mockReturnValue([overdueReminder]);
            mockSchedule.mockResolvedValue('daily-id');

            await upgradeOverdueRemindersService();

            expect(mockMarkUpgraded).toHaveBeenCalledWith(1, 'daily-id');
        });

        it('skipsRemindersThatHaveAlreadyBeenUpgraded', async () => {
            mockGetPracticeReminders.mockReturnValue([{ ...overdueReminder, Upgraded: 1 }]);

            await upgradeOverdueRemindersService();

            expect(mockSchedule).not.toHaveBeenCalled();
            expect(mockCancel).not.toHaveBeenCalled();
            expect(mockMarkUpgraded).not.toHaveBeenCalled();
        });

        it('keepsTheOldNotificationWhenTheDailyOneCannotBeScheduled', async () => {
            mockGetPracticeReminders.mockReturnValue([overdueReminder]);
            mockSchedule.mockResolvedValue(null);

            await upgradeOverdueRemindersService();

            expect(mockCancel).not.toHaveBeenCalled();
            expect(mockMarkUpgraded).not.toHaveBeenCalled();
            expect(mockUpdateNotificationId).not.toHaveBeenCalled();
        });

        it('doesNotTouchFutureReminders', async () => {
            mockGetPracticeReminders.mockReturnValue([futureReminder]);

            await upgradeOverdueRemindersService();

            expect(mockSchedule).not.toHaveBeenCalled();
            expect(mockCancel).not.toHaveBeenCalled();
            expect(mockUpdateNotificationId).not.toHaveBeenCalled();
        });
    });

    describe('cancelPracticeReminder', () => {
        it('shouldCancelPracticeReminder', async () => {
            mockCancel.mockResolvedValue(undefined);

            await cancelPracticeReminder('practice-notif-id-1');

            expect(mockCancel).toHaveBeenCalledWith('practice-notif-id-1');
        });

        it('handles cancellation of null ID gracefully', async () => {
            await cancelPracticeReminder(null);

            expect(mockCancel).not.toHaveBeenCalled();
        });
    });

    describe('notifications switch', () => {
        beforeEach(() => {
            mockGetSettings.mockReturnValue({ notificationsEnabled: false });
        });

        afterEach(() => {
            mockGetSettings.mockReturnValue({ notificationsEnabled: true });
        });

        it('shouldNotSchedulePracticeReminderWhenNotificationsOff', async () => {
            const id = await schedulePracticeReminder('Chip 10 balls', new Date('2026-11-01T09:00:00Z'));

            expect(id).toBeNull();
            expect(mockSchedule).not.toHaveBeenCalled();
        });

        it('shouldNotScheduleRoundReminderWhenNotificationsOff', async () => {
            const id = await scheduleRoundReminder();

            expect(id).toBeNull();
            expect(mockSchedule).not.toHaveBeenCalled();
        });

        it('shouldNotScheduleTheUpgradedReminderWhenNotificationsOff', async () => {
            getPracticeRemindersService.mockReturnValue([{ Id: 1, Label: 'Chip 10 balls', ScheduledFor: '2020-01-01T00:00:00.000Z', NotificationId: null }]);

            await upgradeOverdueRemindersService();

            expect(mockSchedule).not.toHaveBeenCalled();
            expect(updatePracticeReminderNotificationIdService).not.toHaveBeenCalled();
            expect(markPracticeReminderUpgradedService).not.toHaveBeenCalled();
        });
    });

    describe('ensureNotificationPermission', () => {
        it('shouldReturnTrueWithoutPromptingWhenAlreadyGranted', async () => {
            (Notifications.getPermissionsAsync as jest.Mock).mockResolvedValueOnce({ granted: true });

            const granted = await ensureNotificationPermission();

            expect(granted).toBe(true);
            expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
        });

        it('shouldRequestPermissionWhenNotYetAskedAndReturnResult', async () => {
            (Notifications.getPermissionsAsync as jest.Mock).mockResolvedValueOnce({ granted: false, canAskAgain: true });
            (Notifications.requestPermissionsAsync as jest.Mock).mockResolvedValueOnce({ granted: true });

            const granted = await ensureNotificationPermission();

            expect(Notifications.requestPermissionsAsync).toHaveBeenCalledTimes(1);
            expect(granted).toBe(true);
        });

        it('shouldReturnFalseWhenPermissionDenied', async () => {
            (Notifications.getPermissionsAsync as jest.Mock).mockResolvedValueOnce({ granted: false, canAskAgain: false });
            (Notifications.requestPermissionsAsync as jest.Mock).mockResolvedValueOnce({ granted: false });

            const granted = await ensureNotificationPermission();

            expect(granted).toBe(false);
        });
    });
});
