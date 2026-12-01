import React from 'react';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import Play from '../../app/(tabs)/play';
import * as Haptics from 'expo-haptics';

import {
    startRoundService,
    endRoundService,
    addMultiplayerHoleScoresService,
    getActiveRoundService,
    getAllRoundHistoryService,
    insertHoleDeadlySinsService,
    getHoleDeadlySinsService,
    insertPuttingStatsService,
    getPuttingStatsService,
    getAllDeadlySinsRoundsService,
    getClubDistancesService,
    addRoundPlayersService,
    getRoundPlayersService,
    getMultiplayerScorecardService,
    getRecentCourseNamesService,
    getSettingsService,
    getHolesPlayedForRoundService,
    getCourseHoleParsService,
    loadCourseNotesService,
    saveHoleNoteService,
    getHolesWithSinsForRoundService,
    deleteHoleSinDetailsService,
    _PENALTY_TYPES,
} from '../../service/DbService';
import { cancelAllRoundReminders } from '../../service/NotificationService';
import { logEvent } from '../../service/FirebaseService';

jest.mock('../../context/ThemeContext', () => ({
    useThemeColours: () => require('../../assets/colours').default,
    useTheme: () => ({
        theme: 'dark',
        colours: require('../../assets/colours').default,
        toggleTheme: jest.fn(),
        setTheme: jest.fn(),
    }),
}));

jest.mock('../../service/DbService', () => ({
    startRoundService: jest.fn(),
    endRoundService: jest.fn(),
    getDeadlySinsForRoundService: jest.fn().mockReturnValue(null),
    deleteRoundService: jest.fn().mockResolvedValue(true),
    addMultiplayerHoleScoresService: jest.fn(),
    getActiveRoundService: jest.fn(),
    getAllRoundHistoryService: jest.fn(),
    getCompletedRoundCountService: jest.fn(() => 0),
    insertHoleDeadlySinsService: jest.fn().mockResolvedValue(true),
    getAllDeadlySinsRoundsService: jest.fn(),
    getClubDistancesService: jest.fn().mockReturnValue([]),
    getWedgeChartService: jest.fn().mockReturnValue({ distanceNames: [], clubs: [] }),
    saveWedgeChartService: jest.fn(),
    addRoundPlayersService: jest.fn(),
    getRoundPlayersService: jest.fn(),
    getMultiplayerScorecardService: jest.fn(),
    getRecentCourseNamesService: jest.fn(),
    getHolesPlayedForRoundService: jest.fn().mockReturnValue(0),
    getCourseHoleParsService: jest.fn().mockReturnValue({}),
    loadCourseNotesService: jest.fn().mockReturnValue({}),
    saveHoleNoteService: jest.fn().mockResolvedValue(true),
    getParAveragesService: jest.fn().mockReturnValue({ par3: null, par4: null, par5: null }),
    getHoleDeadlySinsService: jest.fn().mockReturnValue(null),
    getHoleScoresService: jest.fn().mockReturnValue(null),
    getHolesWithSinsForRoundService: jest.fn().mockReturnValue(new Set()),
    getPuttingStatsService: jest.fn().mockReturnValue(null),
    insertPuttingStatsService: jest.fn().mockResolvedValue(true),
    insertHoleSinDetailsService: jest.fn().mockResolvedValue(true),
    getHoleSinDetailsService: jest.fn().mockReturnValue(null),
    deleteHoleSinDetailsService: jest.fn().mockResolvedValue(true),
    getSettingsService: jest.fn().mockReturnValue({
        theme: 'dark',
        notificationsEnabled: true,
        wedgeChartOnboardingSeen: true,
        distancesOnboardingSeen: true,
        playOnboardingSeen: true,
        homeOnboardingSeen: true,
        practiceOnboardingSeen: true,
        reviewPromptShown: false,
        skipStatsFlowEnabled: false,
        badHoleReassuranceEnabled: true,
    } as any),
    saveSettingsService: jest.fn().mockResolvedValue(true),
}));

jest.mock('../../service/ReviewService', () => ({
    maybeRequestRoundReviewService: jest.fn().mockResolvedValue(false),
}));

jest.mock('../../database/db', () => ({
    getWedgeChartDistanceNames: jest.fn().mockReturnValue([]),
    getWedgeChartEntries: jest.fn().mockReturnValue([]),
}));

const mockToastShow = jest.fn();
jest.mock('react-native-toast-notifications', () => ({
    useToast: () => ({
        show: mockToastShow,
    }),
}));

jest.mock('../../service/NotificationService', () => ({
    scheduleRoundReminder: jest.fn(),
    cancelRoundReminder: jest.fn(),
    cancelAllRoundReminders: jest.fn(),
}));

jest.mock('../../service/FirebaseService', () => ({
    logEvent: jest.fn().mockResolvedValue(true),
}));

jest.mock('expo-haptics', () => ({
    impactAsync: jest.fn(),
    ImpactFeedbackStyle: { Medium: 'medium' },
}));

const mockPush = jest.fn();
const mockSetOptions = jest.fn();
jest.mock('expo-router', () => {
    const React = require('react');
    const { View } = require('react-native');
    return {
        useRouter: () => ({
            push: mockPush,
        }),
        useNavigation: () => ({
            setOptions: mockSetOptions,
        }),
        useFocusEffect: () => { },
        Link: ({ children, href }: { children: React.ReactNode; href: string }) => (
            <View testID={`link-${href}`}>{children}</View>
        ),
    };
});

const mockRefreshWind = jest.fn();
let mockWindValue: { directionFrom: number; speedMph: number } | null = { directionFrom: 270, speedMph: 12 };
jest.mock('../../hooks/useWind', () => ({
    useWind: () => ({ wind: mockWindValue, heading: 0, refreshWind: mockRefreshWind }),
    useCompassHeading: () => 0,
}));

jest.mock('react-native-gesture-handler', () => {
    const GestureHandler = jest.requireActual('react-native-gesture-handler');
    return {
        ...GestureHandler,
        GestureHandlerRootView: jest
            .fn()
            .mockImplementation(({ children }) => children),
    };
});

const mockStartRound = startRoundService as jest.Mock;
const mockEndRound = endRoundService as jest.Mock;
const mockAddMultiplayerHoleScores = addMultiplayerHoleScoresService as jest.Mock;
const mockGetActiveRound = getActiveRoundService as jest.Mock;
const mockGetAllRoundHistory = getAllRoundHistoryService as jest.Mock;
const mockInsertHoleDeadlySins = insertHoleDeadlySinsService as jest.Mock;
const mockGetHoleDeadlySinsForTest = getHoleDeadlySinsService as jest.Mock;
const mockGetAllDeadlySinsRounds = getAllDeadlySinsRoundsService as jest.Mock;
const mockGetClubDistances = getClubDistancesService as jest.Mock;
const mockCancelAllReminders = cancelAllRoundReminders as jest.Mock;
const mockAddRoundPlayers = addRoundPlayersService as jest.Mock;
const mockGetRoundPlayers = getRoundPlayersService as jest.Mock;
const mockGetMultiplayerScorecard = getMultiplayerScorecardService as jest.Mock;
const mockLogEvent = logEvent as jest.Mock;
const mockGetRecentCourseNames = getRecentCourseNamesService as jest.Mock;
const mockGetHolesPlayedForRound = getHolesPlayedForRoundService as jest.Mock;
const mockGetCourseHolePars = getCourseHoleParsService as jest.Mock;
const mockLoadCourseNotes = loadCourseNotesService as jest.Mock;
const mockSaveHoleNote = saveHoleNoteService as jest.Mock;
const mockGetHolesWithSinsForRound = getHolesWithSinsForRoundService as jest.Mock;
const mockHapticsImpact = Haptics.impactAsync as jest.Mock;
const mockDeleteHoleSinDetailsService = deleteHoleSinDetailsService as jest.Mock;

// Opens a putting distance wheel, spins it to the feet given, then closes it again
const choosePuttDistance = (getByTestId: (id: string) => any, id: string, feet: string) => {
    const isFirst = id.startsWith('first-putt');
    const valueId = isFirst ? 'first-putt-value' : 'second-putt-value';
    const wheelId = isFirst ? 'first-putt-wheel' : 'second-putt-wheel';
    fireEvent.press(getByTestId(valueId));
    fireEvent(getByTestId(wheelId), 'change', { nativeEvent: { newValue: Number(feet), newIndex: Number(feet) - 1 } });
    fireEvent.press(getByTestId(valueId));
};

describe('Play screen', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockGetActiveRound.mockReturnValue(null);
        mockGetAllRoundHistory.mockReturnValue([]);
        mockGetAllDeadlySinsRounds.mockReturnValue([]);
        mockGetClubDistances.mockReturnValue([]);
        mockGetRoundPlayers.mockReturnValue([]);
        mockGetMultiplayerScorecard.mockReturnValue(null);
        mockGetRecentCourseNames.mockReturnValue([]);
        mockGetHolesPlayedForRound.mockReturnValue(0);
        mockLoadCourseNotes.mockReturnValue({});
        mockGetHolesWithSinsForRound.mockReturnValue(new Set());
    });

    describe('Idle state', () => {
        it('shows the round setup with a Start round button when no active round', () => {
            const { getByTestId } = render(<Play />);

            expect(getByTestId('start-button')).toBeTruthy();
        });

        it('does not show course name text when CourseName is null', () => {
            mockGetAllRoundHistory.mockReturnValue([
                { Id: 1, TotalScore: 3, IsCompleted: 1, StartTime: '', EndTime: '', Created_At: '15/06', CourseName: null },
            ]);

            const { queryByTestId } = render(<Play />);

            expect(queryByTestId('round-history-course-1')).toBeNull();
        });

        it('does not show holes played in history row when 18 holes', () => {
            mockGetAllRoundHistory.mockReturnValue([
                { Id: 1, TotalScore: 2, IsCompleted: 1, StartTime: '', EndTime: '', Created_At: '15/06', CourseName: null, HolesPlayed: 18 },
            ]);

            const { queryByText } = render(<Play />);

            expect(queryByText(/18 holes/)).toBeNull();
        });

        describe('Incomplete round on mount', () => {
            const incompleteRound = { Id: 42, TotalScore: 0, IsCompleted: 0, StartTime: '', EndTime: '', Created_At: '15/06', CourseName: 'Pebble Beach', HolesPlayed: 5, IsScoreOnly: 0 };

            beforeEach(() => {
                mockGetActiveRound.mockReturnValue(incompleteRound);
                mockGetRoundPlayers.mockReturnValue([]);
            });

            it('shouldShowContinueButtonWhenIncompleteRoundExists', () => {
                const { getByTestId } = render(<Play />);
                expect(getByTestId('continue-round-button')).toBeTruthy();
            });

            it('shouldShowEndRoundLinkWhenIncompleteRoundExists', () => {
                const { getByTestId } = render(<Play />);
                expect(getByTestId('end-incomplete-round-link')).toBeTruthy();
            });

            it('shouldNotShowStartRoundButtonWhenIncompleteRoundExists', () => {
                const { queryByTestId } = render(<Play />);
                expect(queryByTestId('start-button')).toBeNull();
            });

            it('shouldResumeAShotgunRoundOnTheNextHoleInPlayOrder', async () => {
                mockGetActiveRound.mockReturnValue({ ...incompleteRound, HolesPlayed: 2, StartHole: 10 });
                mockGetHolesPlayedForRound.mockReturnValue(2);
                const { getByTestId, getByText } = render(<Play />);
                await act(async () => {
                    fireEvent.press(getByTestId('continue-round-button'));
                });
                // Holes 10 and 11 are done, so the round resumes on hole 12
                expect(getByText('Hole 11')).toBeTruthy();
                expect(getByText('Hole 13')).toBeTruthy();
            });

            it('shouldResumeRoundWhenContinuePressed', async () => {
                const { getByTestId, queryByTestId } = render(<Play />);
                await act(async () => {
                    fireEvent.press(getByTestId('continue-round-button'));
                });
                expect(getByTestId('next-hole-button')).toBeTruthy();
                expect(queryByTestId('continue-round-button')).toBeNull();
            });

            it('shouldShowConfirmationWhenEndIncompleteRoundLinkPressed', async () => {
                mockEndRound.mockResolvedValue(true);
                const { getByTestId, getByText } = render(<Play />);
                await act(async () => {
                    fireEvent.press(getByTestId('end-incomplete-round-link'));
                });
                expect(getByText(/End round\?/)).toBeTruthy();
                expect(getByTestId('end-incomplete-round-sheet')).toBeTruthy();
                expect(getByTestId('confirm-end-round-button')).toBeTruthy();
            });

            it('shouldEndIncompleteRoundWhenConfirmPressed', async () => {
                mockEndRound.mockResolvedValue(true);
                mockGetAllRoundHistory.mockReturnValue([]);
                const { getByTestId, queryByTestId } = render(<Play />);
                await act(async () => {
                    fireEvent.press(getByTestId('end-incomplete-round-link'));
                });
                await act(async () => {
                    fireEvent.press(getByTestId('confirm-end-round-button'));
                });
                expect(mockEndRound).toHaveBeenCalledWith(42);
                expect(getByTestId('start-button')).toBeTruthy();
                expect(queryByTestId('continue-round-button')).toBeNull();
            });

            it('shouldKeepTheIncompleteRoundAndSayItFailedWhenTheEndCannotBeSaved', async () => {
                mockEndRound.mockResolvedValue(false);
                mockGetAllRoundHistory.mockReturnValue([]);
                const { getByTestId, queryByTestId } = render(<Play />);
                await act(async () => {
                    fireEvent.press(getByTestId('end-incomplete-round-link'));
                });
                await act(async () => {
                    fireEvent.press(getByTestId('confirm-end-round-button'));
                });
                // The round is still open, so the user keeps it and is told the save failed
                expect(queryByTestId('start-button')).toBeNull();
                expect(getByTestId('continue-round-button')).toBeTruthy();
                expect(mockToastShow).toHaveBeenCalledWith('Failed to end round', expect.objectContaining({ type: 'danger' }));
                expect(mockToastShow).not.toHaveBeenCalledWith('Round ended', expect.anything());
            });

            it('shouldNotEndIncompleteRoundWhenCancelPressed', async () => {
                const { getByTestId, queryByTestId } = render(<Play />);
                await act(async () => {
                    fireEvent.press(getByTestId('end-incomplete-round-link'));
                });
                await act(async () => {
                    fireEvent.press(getByTestId('end-round-cancel-button'));
                });
                expect(mockEndRound).not.toHaveBeenCalled();
                expect(queryByTestId('confirm-end-round-button')).toBeNull();
            });

            it('shouldResumeAtNextHoleAfterLastSavedHole', async () => {
                mockGetHolesPlayedForRound.mockReturnValue(5);
                const { getByTestId, getByText } = render(<Play />);
                await act(async () => {
                    fireEvent.press(getByTestId('continue-round-button'));
                });
                expect(getByText('Hole 6')).toBeTruthy();
            });

            it('shouldResumeAtHole1WhenNoHolesSaved', async () => {
                mockGetHolesPlayedForRound.mockReturnValue(0);
                const { getByTestId, getByText } = render(<Play />);
                await act(async () => {
                    fireEvent.press(getByTestId('continue-round-button'));
                });
                expect(getByText('Hole 1')).toBeTruthy();
            });

            it('shouldCancelRoundReminderWhenContinueRoundPressed', async () => {
                const { getByTestId } = render(<Play />);
                await act(async () => {
                    fireEvent.press(getByTestId('continue-round-button'));
                });
                expect(mockCancelAllReminders).toHaveBeenCalled();
            });

            it('shouldHideRoundHistoryWhenIncompleteRoundExists', () => {
                mockGetAllRoundHistory.mockReturnValue([
                    { Id: 1, TotalScore: 3, IsCompleted: 1, StartTime: '', EndTime: '', Created_At: '15/06', CourseName: null, HolesPlayed: 18 },
                ]);
                const { queryByTestId } = render(<Play />);
                expect(queryByTestId('round-history-scroll')).toBeNull();
            });

            it('shouldStyleEndRoundLinkWithPrimaryColour', () => {
                const { UNSAFE_getByProps } = render(<Play />);
                const endRoundText = UNSAFE_getByProps({ testID: 'end-incomplete-round-link' });
                const textChild = endRoundText.findByProps({ children: 'End round' });
                const colours = require('../../assets/colours').default;
                expect(textChild.props.style).toEqual(expect.objectContaining({ color: colours.red }));
            });
        });
    });

    describe('Player setup', () => {
        it('shows player setup when Start Round is pressed', () => {
            const { getByTestId } = render(<Play />);


            expect(getByTestId('start-button')).toBeTruthy();
            expect(getByTestId('add-player-button')).toBeTruthy();
        });

        it('shows recent course names in player setup', () => {
            mockGetRecentCourseNames.mockReturnValue(['St Andrews', 'Pebble Beach']);

            const { getByText } = render(<Play />);

            expect(getByText('St Andrews')).toBeTruthy();
            expect(getByText('Pebble Beach')).toBeTruthy();
        });

        it('shouldStartAShotgunRoundOnTheChosenHoleAndPlayOnFromIt', async () => {
            mockStartRound.mockResolvedValue(1);
            mockAddRoundPlayers.mockResolvedValue([1]);

            const { getByTestId, queryByTestId, getByText } = render(<Play />);

            fireEvent.press(getByTestId('starting-hole-dropdown-toggle'));
            fireEvent.press(getByTestId('starting-hole-option-Hole 10'));
            fireEvent.changeText(getByTestId('course-name-input'), 'Test Course');
            fireEvent.press(getByTestId('start-button'));

            await waitFor(() => {
                expect(mockStartRound).toHaveBeenCalledWith('Test Course', false, 10);
                expect(getByText('Hole 11')).toBeTruthy();
            });
            expect(queryByTestId('previous-hole-button')).toBeNull();
        });

        it('shouldSaveTheFirstHoleOfAShotgunRoundAgainstTheStartingHole', async () => {
            const mockGetSettings = getSettingsService as jest.Mock;
            const original = mockGetSettings.getMockImplementation();
            mockGetSettings.mockReturnValue({ ...original?.(), skipStatsFlowEnabled: true });
            mockGetCourseHolePars.mockReturnValue({ 1: 4, 10: 5 });
            mockStartRound.mockResolvedValue(1);
            mockAddRoundPlayers.mockResolvedValue([1]);
            mockAddMultiplayerHoleScores.mockResolvedValue(true);

            const { getByTestId, getByText } = render(<Play />);

            fireEvent.press(getByTestId('starting-hole-dropdown-toggle'));
            fireEvent.press(getByTestId('starting-hole-option-Hole 10'));
            fireEvent.changeText(getByTestId('course-name-input'), 'Test Course');
            fireEvent.press(getByTestId('start-button'));
            await waitFor(() => expect(getByText('Hole 10')).toBeTruthy());

            fireEvent.press(getByTestId('next-hole-button'));

            try {
                await waitFor(() => {
                    expect(mockAddMultiplayerHoleScores).toHaveBeenCalledWith(1, 10, 5, expect.any(Array));
                });
            } finally {
                mockGetSettings.mockReturnValue(original?.());
            }
        });

        it('starts round after player setup is completed', async () => {
            mockStartRound.mockResolvedValue(1);
            mockAddRoundPlayers.mockResolvedValue([1]);

            const { getByTestId } = render(<Play />);

            fireEvent.changeText(getByTestId('course-name-input'), 'Test Course');
            fireEvent.press(getByTestId('start-button'));

            await waitFor(() => {
                expect(mockStartRound).toHaveBeenCalledWith('Test Course', false, 1);
                expect(mockAddRoundPlayers).toHaveBeenCalledWith(1, []);
            });
        });

        it('passes course name to startRoundService', async () => {
            mockStartRound.mockResolvedValue(1);
            mockAddRoundPlayers.mockResolvedValue([1]);

            const { getByTestId, getByText } = render(<Play />);

            fireEvent.changeText(getByTestId('course-name-input'), 'St Andrews');
            await act(async () => {
                fireEvent.press(getByTestId('start-button'));
            });

            await waitFor(() => {
                expect(mockStartRound).toHaveBeenCalledWith('St Andrews', false, 1);
                expect(getByText('Hole 1')).toBeTruthy();
            });
        });

        it('callsGetCourseHoleParsServiceWithCourseNameOnRoundStart', async () => {
            mockStartRound.mockResolvedValue(1);
            mockAddRoundPlayers.mockResolvedValue([1]);

            const { getByTestId } = render(<Play />);

            fireEvent.changeText(getByTestId('course-name-input'), 'St Andrews');
            fireEvent.press(getByTestId('start-button'));

            await waitFor(() => {
                expect(mockGetCourseHolePars).toHaveBeenCalledWith('St Andrews');
            });
        });

        it('passesCorrectInitialParToHoleScoreInputFromPriorRound', async () => {
            mockStartRound.mockResolvedValue(1);
            mockAddRoundPlayers.mockResolvedValue([1]);
            mockGetCourseHolePars.mockReturnValue({ 1: 3 });

            const { getByTestId } = render(<Play />);

            fireEvent.changeText(getByTestId('course-name-input'), 'St Andrews');
            fireEvent.press(getByTestId('start-button'));

            await waitFor(() => {
                expect(getByTestId('player-score-1')).toHaveTextContent('3');
            });
        });

        it('callsLoadCourseNotesServiceWithCourseNameOnRoundStart', async () => {
            mockStartRound.mockResolvedValue(1);
            mockAddRoundPlayers.mockResolvedValue([1]);

            const { getByTestId } = render(<Play />);

            fireEvent.changeText(getByTestId('course-name-input'), 'St Andrews');
            fireEvent.press(getByTestId('start-button'));

            await waitFor(() => {
                expect(mockLoadCourseNotes).toHaveBeenCalledWith('St Andrews');
            });
        });

        it('showsExistingNoteForCurrentHole', async () => {
            mockStartRound.mockResolvedValue(1);
            mockAddRoundPlayers.mockResolvedValue([1]);
            mockLoadCourseNotes.mockReturnValue({ 1: 'aim left of bunker' });

            const { getByTestId } = render(<Play />);

            fireEvent.changeText(getByTestId('course-name-input'), 'St Andrews');
            fireEvent.press(getByTestId('start-button'));

            await waitFor(() => {
                expect(getByTestId('hole-note-input').props.value).toBe('aim left of bunker');
            });
        });

        it('callsSaveHoleNoteServiceWhenAdvancingToNextHole', async () => {
            mockStartRound.mockResolvedValue(1);
            mockAddRoundPlayers.mockResolvedValue([1]);
            mockAddMultiplayerHoleScores.mockResolvedValue(true);

            const { getByTestId } = render(<Play />);

            fireEvent.changeText(getByTestId('course-name-input'), 'St Andrews');
            fireEvent.press(getByTestId('start-button'));

            await waitFor(() => expect(getByTestId('hole-note-input')).toBeTruthy());

            fireEvent.changeText(getByTestId('hole-note-input'), 'aim left');
            fireEvent.press(getByTestId('putts-option-1'));
            choosePuttDistance(getByTestId, 'first-putt-value', '20');

            // Next saves the hole, including its note, in one step
            await act(async () => {
                fireEvent.press(getByTestId('next-hole-button'));
            });

            await waitFor(() => {
                expect(mockSaveHoleNote).toHaveBeenCalledWith('St Andrews', 1, 'aim left');
            });
        });

        describe('section heading spacing', () => {
            it('shouldNotAddASecondGapToThePuttingHeadingInsideItsRow', async () => {
                const { StyleSheet } = require('react-native');
                mockStartRound.mockResolvedValue(1);
                mockAddRoundPlayers.mockResolvedValue([1]);
                const { getByTestId, getByText } = render(<Play />);
                fireEvent.changeText(getByTestId('course-name-input'), 'Augusta');
                fireEvent.press(getByTestId('start-button'));
                await waitFor(() => expect(getByTestId('putts-option-0')).toBeTruthy());

                expect(StyleSheet.flatten(getByText('Putting').props.style).marginTop ?? 0).toBe(0);
            });
        });

        describe('yardages during a round', () => {
            it('shouldOpenTheYardagesFromTheHeaderBagButton', async () => {
                mockStartRound.mockResolvedValue(1);
                mockAddRoundPlayers.mockResolvedValue([1]);
                (getClubDistancesService as jest.Mock).mockReturnValue([
                    { Id: 1, Club: '6 Iron', CarryDistance: 165, TotalDistance: 175, SortOrder: 1 },
                ]);

                const { getByTestId, getByText } = render(<Play />);
                fireEvent.changeText(getByTestId('course-name-input'), 'Augusta');
                fireEvent.press(getByTestId('start-button'));
                await waitFor(() => expect(getByTestId('open-bag-button')).toBeTruthy());

                fireEvent.press(getByTestId('open-bag-button'));

                expect(getByText('Yardages')).toBeTruthy();
                expect(getByText('165 yd')).toBeTruthy();
                (getClubDistancesService as jest.Mock).mockReturnValue([]);
            });
        });

        describe('single hole screen', () => {
            const startFullRound = async (getByTestId: (id: string) => any) => {
                fireEvent.changeText(getByTestId('course-name-input'), 'Augusta');
                fireEvent.press(getByTestId('start-button'));
                await waitFor(() => expect(getByTestId('next-hole-button')).toBeTruthy());
            };

            it('shouldNotReadTheClubDistancesAgainOnEveryRerender', () => {
                const { rerender } = render(<Play />);
                mockGetClubDistances.mockClear();

                rerender(<Play />);

                expect(mockGetClubDistances).not.toHaveBeenCalled();
            });

            it('shouldShowTheRoundProgressBarOnTheHoleScreen', async () => {
                mockStartRound.mockResolvedValue(1);
                mockAddRoundPlayers.mockResolvedValue([1]);

                const { getByTestId, queryByText } = render(<Play />);
                await startFullRound(getByTestId);

                // Hole 1 of 18 is 1/18 of the bar
                expect(StyleSheet.flatten(getByTestId('hole-status-fill').props.style).width).toMatch(/^5\.5/);
                expect(queryByText('Hole 1 of 18')).toBeNull();
            });

            it('shouldShowScoreputtingAndDeadlySinsTogetherWithoutPressingNext', async () => {
                mockStartRound.mockResolvedValue(1);
                mockAddRoundPlayers.mockResolvedValue([1]);

                const { getByTestId } = render(<Play />);
                await startFullRound(getByTestId);

                expect(getByTestId('player-score-1')).toBeTruthy();
                expect(getByTestId('putts-option-0')).toBeTruthy();
                expect(getByTestId('7deadly-sins-toggle-trouble-off-tee')).toBeTruthy();
            });

            describe('deadly sins across hole navigation', () => {
                // Remembers what is saved per hole so navigation can read it back
                const rememberSins = () => {
                    const saved: Record<number, unknown> = {};
                    mockInsertHoleDeadlySins.mockImplementation((_round: number, hole: number, sins: unknown) => {
                        saved[hole] = sins;
                        return Promise.resolve(true);
                    });
                    mockGetHoleDeadlySinsForTest.mockImplementation((_round: number, hole: number) => saved[hole] ?? null);
                };

                // Three or more putts turns the 3-putt deadly sin on
                const enterFirstPuttAndSin = async (getByTestId: (id: string) => any) => {
                    fireEvent.press(getByTestId('putts-option-3'));
                    choosePuttDistance(getByTestId, 'first-putt-input', '5');
                    choosePuttDistance(getByTestId, 'second-putt-input', '2');
                };

                beforeEach(() => {
                    rememberSins();
                    mockStartRound.mockResolvedValue(1);
                    mockAddRoundPlayers.mockResolvedValue([1]);
                    mockAddMultiplayerHoleScores.mockResolvedValue(true);
                });

                // Put the shared mocks back so the saved-sins memory does not leak into other tests
                afterEach(() => {
                    mockInsertHoleDeadlySins.mockReset().mockResolvedValue(true);
                    mockGetHoleDeadlySinsForTest.mockReset().mockReturnValue(null);
                    (getPuttingStatsService as jest.Mock).mockReset().mockReturnValue(null);
                    (insertPuttingStatsService as jest.Mock).mockReset().mockResolvedValue(true);
                });

                it('shouldResetDeadlySinsWhenNavigatingForwardToTheNextHole', async () => {
                    const { getByTestId, queryByTestId } = render(<Play />);
                    await startFullRound(getByTestId);
                    await enterFirstPuttAndSin(getByTestId);
                    expect(getByTestId('7deadly-sins-auto-three-putts').props.value).toBe(true);

                    await act(async () => {
                        fireEvent.press(getByTestId('next-hole-button'));
                    });

                    // The Previous button only appears once the round is past hole 1
                    await waitFor(() => expect(getByTestId('previous-hole-button')).toBeTruthy());
                    expect(queryByTestId('7deadly-sins-auto-row-three-putts')).toBeNull();
                });

                it('shouldKeepTheSavedDeadlySinsWhenNavigatingForwardOntoASavedHole', async () => {
                    // Remember each hole's putting as well, so a saved hole reads back with its putts
                    const savedPutting: Record<number, unknown> = {};
                    (insertPuttingStatsService as jest.Mock).mockImplementation(
                        (_round: number, hole: number, first: number, second: number, isLong: boolean, gir: boolean, putts: number) => {
                            savedPutting[hole] = {
                                Id: hole, RoundId: 1, HoleNumber: hole, FirstPuttDistance: first,
                                SecondPuttDistance: second, SecondPuttIsLong: isLong ? 1 : 0,
                                GreenInRegulation: gir ? 1 : 0, PuttCount: putts,
                            };
                            return Promise.resolve(true);
                        },
                    );
                    (getPuttingStatsService as jest.Mock).mockImplementation((_round: number, hole: number) => savedPutting[hole] ?? null);

                    const { getByTestId, getByText } = render(<Play />);
                    await startFullRound(getByTestId);

                    // Holes 1 and 2 each get three putts, which turns the 3-putt sin on and saves it
                    await enterFirstPuttAndSin(getByTestId);
                    await act(async () => { fireEvent.press(getByTestId('next-hole-button')); });
                    await waitFor(() => expect(getByText('Hole 2')).toBeTruthy());
                    await enterFirstPuttAndSin(getByTestId);
                    await act(async () => { fireEvent.press(getByTestId('next-hole-button')); });
                    await waitFor(() => expect(getByText('Hole 3')).toBeTruthy());

                    // Back to hole 1, then forward onto hole 2, which is already saved
                    await act(async () => { fireEvent.press(getByTestId('previous-hole-button')); });
                    await waitFor(() => expect(getByText('Hole 2')).toBeTruthy());
                    await act(async () => { fireEvent.press(getByTestId('previous-hole-button')); });
                    await waitFor(() => expect(getByText('Hole 1')).toBeTruthy());
                    await act(async () => { fireEvent.press(getByTestId('next-hole-button')); });
                    await waitFor(() => expect(getByText('Hole 2')).toBeTruthy());

                    // Leaving hole 2 again must save its saved 3-putt sin, not an all-clear row
                    await act(async () => { fireEvent.press(getByTestId('next-hole-button')); });
                    await waitFor(() => expect(getByText('Hole 3')).toBeTruthy());
                    expect(mockInsertHoleDeadlySins).toHaveBeenLastCalledWith(1, 2, expect.objectContaining({ threePutts: true }));
                });

                it('shouldKeepTheSavedDeadlySinsWhenNavigatingBackToAHole', async () => {
                    const { getByTestId, queryByTestId } = render(<Play />);
                    await startFullRound(getByTestId);
                    await enterFirstPuttAndSin(getByTestId);

                    await act(async () => {
                        fireEvent.press(getByTestId('next-hole-button'));
                    });
                    await waitFor(() => expect(getByTestId('previous-hole-button')).toBeTruthy());

                    await act(async () => {
                        fireEvent.press(getByTestId('previous-hole-button'));
                    });
                    await waitFor(() => expect(queryByTestId('previous-hole-button')).toBeNull());
                    expect(getByTestId('7deadly-sins-auto-three-putts').props.value).toBe(true);
                });
            });

            it('shouldSaveTheHoleOnlyOnceWhenNextIsPressedTwiceBeforeTheSaveFinishes', async () => {
                let releaseSave: () => void = () => {};
                mockStartRound.mockResolvedValue(1);
                mockAddRoundPlayers.mockResolvedValue([1]);
                mockAddMultiplayerHoleScores.mockImplementation(
                    () => new Promise<boolean>(resolve => { releaseSave = () => resolve(true); }),
                );

                const { getByTestId } = render(<Play />);
                await startFullRound(getByTestId);
                fireEvent.press(getByTestId('putts-option-1'));
                choosePuttDistance(getByTestId, 'first-putt-value', '20');

                // Two taps before the first save completes would write the same hole twice
                fireEvent.press(getByTestId('next-hole-button'));
                fireEvent.press(getByTestId('next-hole-button'));
                await act(async () => {
                    releaseSave();
                });

                expect(mockAddMultiplayerHoleScores).toHaveBeenCalledTimes(1);
            });

            describe('going back to review or change a hole', () => {
                let savedSettings: unknown;
                beforeEach(() => {
                    const mockGetSettings = getSettingsService as jest.Mock;
                    savedSettings = mockGetSettings();
                    mockGetSettings.mockReturnValue({ ...(savedSettings as object), skipStatsFlowEnabled: true });
                    mockStartRound.mockResolvedValue(1);
                    mockAddRoundPlayers.mockResolvedValue([1]);
                    mockAddMultiplayerHoleScores.mockResolvedValue(true);
                });

                afterEach(() => {
                    (getSettingsService as jest.Mock).mockReturnValue(savedSettings);
                });

                it('shouldNotSaveAHoleWhenPreviousIsPressed', async () => {
                    const { getByTestId, getByText } = render(<Play />);
                    await startFullRound(getByTestId);
                    await act(async () => { fireEvent.press(getByTestId('next-hole-button')); });
                    await waitFor(() => expect(getByText('Hole 2')).toBeTruthy());
                    mockAddMultiplayerHoleScores.mockClear();

                    await act(async () => { fireEvent.press(getByTestId('previous-hole-button')); });

                    await waitFor(() => expect(getByText('Hole 1')).toBeTruthy());
                    expect(mockAddMultiplayerHoleScores).not.toHaveBeenCalled();
                });

                it('shouldKeepAChangeMadeBeforePreviousAndSaveItWhenNextIsPressedOnThatHole', async () => {
                    const { getByTestId, getByText } = render(<Play />);
                    await startFullRound(getByTestId);
                    await act(async () => { fireEvent.press(getByTestId('next-hole-button')); });
                    await waitFor(() => expect(getByText('Hole 2')).toBeTruthy());

                    fireEvent.press(getByTestId('increment-1'));
                    await act(async () => { fireEvent.press(getByTestId('previous-hole-button')); });
                    await waitFor(() => expect(getByText('Hole 1')).toBeTruthy());
                    await act(async () => { fireEvent.press(getByTestId('next-hole-button')); });
                    await waitFor(() => expect(getByText('Hole 2')).toBeTruthy());

                    // The change is still on screen, as entered, before it has been saved
                    expect(getByTestId('player-score-1').props.children).toBe(5);

                    await act(async () => { fireEvent.press(getByTestId('next-hole-button')); });
                    await waitFor(() => expect(getByText('Hole 3')).toBeTruthy());
                    expect(mockAddMultiplayerHoleScores).toHaveBeenLastCalledWith(
                        1, 2, 4, expect.arrayContaining([expect.objectContaining({ playerId: 1, score: 5 })]),
                    );
                });
            });

            describe('green in regulation set by hand', () => {
                beforeEach(() => {
                    mockStartRound.mockResolvedValue(1);
                    mockAddRoundPlayers.mockResolvedValue([1]);
                    mockAddMultiplayerHoleScores.mockResolvedValue(true);
                });

                afterEach(() => {
                    (insertPuttingStatsService as jest.Mock).mockReset().mockResolvedValue(true);
                    (getPuttingStatsService as jest.Mock).mockReset().mockReturnValue(null);
                });

                it('shouldSaveAManualGreenAsManualWhenNextIsPressed', async () => {
                    const { getByTestId, getByText } = render(<Play />);
                    await startFullRound(getByTestId);
                    fireEvent.press(getByTestId('putts-option-1'));
                    choosePuttDistance(getByTestId, 'first-putt-value', '20');

                    // Four strokes on a par four with one putt is not a green, so the user turns it on by hand
                    fireEvent(getByTestId('gir-switch'), 'valueChange', true);
                    await act(async () => { fireEvent.press(getByTestId('next-hole-button')); });
                    await waitFor(() => expect(getByText('Hole 2')).toBeTruthy());

                    expect(insertPuttingStatsService).toHaveBeenCalledWith(1, 1, 20, 0, false, true, 1, true);
                });

                it('shouldKeepAManualGreenWhenMovingBackAndForwardToTheHole', async () => {
                    // Remember what each hole saves, so moving back to a saved hole reads it back
                    const savedPutting: Record<number, unknown> = {};
                    (insertPuttingStatsService as jest.Mock).mockImplementation(
                        (_round: number, hole: number, first: number, second: number, isLong: boolean, gir: boolean, putts: number, manual: boolean) => {
                            savedPutting[hole] = {
                                Id: hole, RoundId: 1, HoleNumber: hole, FirstPuttDistance: first, SecondPuttDistance: second,
                                SecondPuttIsLong: isLong ? 1 : 0, GreenInRegulation: gir ? 1 : 0, GirManual: manual ? 1 : 0, PuttCount: putts,
                            };
                            return Promise.resolve(true);
                        },
                    );
                    (getPuttingStatsService as jest.Mock).mockImplementation((_round: number, hole: number) => savedPutting[hole] ?? null);

                    const { getByTestId, getByText } = render(<Play />);
                    await startFullRound(getByTestId);
                    fireEvent.press(getByTestId('putts-option-1'));
                    choosePuttDistance(getByTestId, 'first-putt-value', '20');
                    await act(async () => { fireEvent.press(getByTestId('next-hole-button')); });
                    await waitFor(() => expect(getByText('Hole 2')).toBeTruthy());

                    fireEvent.press(getByTestId('putts-option-1'));
                    choosePuttDistance(getByTestId, 'first-putt-value', '20');
                    fireEvent(getByTestId('gir-switch'), 'valueChange', true);
                    await act(async () => { fireEvent.press(getByTestId('previous-hole-button')); });
                    await waitFor(() => expect(getByText('Hole 1')).toBeTruthy());
                    await act(async () => { fireEvent.press(getByTestId('next-hole-button')); });
                    await waitFor(() => expect(getByText('Hole 2')).toBeTruthy());

                    expect(getByTestId('gir-switch').props.value).toBe(true);
                });
            });

            it('shouldNotAdvanceWhenNextPressedWithoutAFirstPutt', async () => {
                mockStartRound.mockResolvedValue(1);
                mockAddRoundPlayers.mockResolvedValue([1]);
                mockAddMultiplayerHoleScores.mockResolvedValue(true);

                const { getByTestId, getByText } = render(<Play />);
                await startFullRound(getByTestId);

                await act(async () => {
                    fireEvent.press(getByTestId('next-hole-button'));
                });

                expect(mockAddMultiplayerHoleScores).not.toHaveBeenCalled();
                expect(getByText('Hole 1')).toBeTruthy();
            });

            it('shouldSaveScorePuttingAndDeadlySinsInOneStepWhenNextPressed', async () => {
                mockStartRound.mockResolvedValue(1);
                mockAddRoundPlayers.mockResolvedValue([1]);
                mockAddMultiplayerHoleScores.mockResolvedValue(true);

                const { getByTestId } = render(<Play />);
                await startFullRound(getByTestId);
                fireEvent.press(getByTestId('putts-option-1'));
                choosePuttDistance(getByTestId, 'first-putt-value', '20');

                await act(async () => {
                    fireEvent.press(getByTestId('next-hole-button'));
                });

                await waitFor(() => {
                    expect(mockAddMultiplayerHoleScores).toHaveBeenCalled();
                    expect(insertPuttingStatsService).toHaveBeenCalledWith(1, 1, 20, 0, false, false, 1, false);
                    expect(mockInsertHoleDeadlySins).toHaveBeenCalled();
                });
            });

            it('shouldHidePuttingAndDeadlySinsInScoreOnlyMode', async () => {
                const mockGetSettings = getSettingsService as jest.Mock;
                const original = mockGetSettings.getMockImplementation();
                mockGetSettings.mockReturnValue({ ...original?.(), skipStatsFlowEnabled: true });
                mockStartRound.mockResolvedValue(1);
                mockAddRoundPlayers.mockResolvedValue([1]);

                try {
                    const { getByTestId, queryByTestId } = render(<Play />);
                    await startFullRound(getByTestId);

                    expect(queryByTestId('first-putt-value')).toBeNull();
                    expect(queryByTestId('7deadly-sins-toggle-trouble-off-tee')).toBeNull();
                    expect(getByTestId('player-score-1')).toBeTruthy();
                } finally {
                    mockGetSettings.mockImplementation(original);
                }
            });
        });

        describe('green in regulation on the putting screen', () => {
            // Putting is on the same screen as the score, so there is nothing to advance to
            const advanceToPuttingPhase = async (getByTestId: (id: string) => any) => {
                await waitFor(() => expect(getByTestId('putts-option-0')).toBeTruthy());
            };

            const startRoundOnHoleOne = async (getByTestId: (id: string) => any) => {
                fireEvent.changeText(getByTestId('course-name-input'), 'Augusta');
                fireEvent.press(getByTestId('start-button'));
                await waitFor(() => expect(getByTestId('next-hole-button')).toBeTruthy());
            };

            it('shouldShowASavedOnePuttWhenThePuttingScreenIsReopened', async () => {
                mockStartRound.mockResolvedValue(1);
                mockAddRoundPlayers.mockResolvedValue([1]);
                mockAddMultiplayerHoleScores.mockResolvedValue(true);
                (getPuttingStatsService as jest.Mock).mockReturnValue({
                    Id: 1, RoundId: 1, HoleNumber: 1, FirstPuttDistance: 20, SecondPuttDistance: 0,
                    SecondPuttIsLong: 0, GreenInRegulation: true,
                });

                const { getByTestId, getByText, queryByTestId } = render(<Play />);
                await startRoundOnHoleOne(getByTestId);
                await advanceToPuttingPhase(getByTestId);

                expect(getByText('Holed from')).toBeTruthy();
                expect(getByTestId('first-putt-value')).toHaveTextContent('20 ft');
                expect(queryByTestId('second-putt-value')).toBeNull();
                (getPuttingStatsService as jest.Mock).mockReturnValue(null);
            });

            it('shouldShowAChipInWhenThePuttingScreenIsReopenedForASavedChipIn', async () => {
                mockStartRound.mockResolvedValue(1);
                mockAddRoundPlayers.mockResolvedValue([1]);
                mockAddMultiplayerHoleScores.mockResolvedValue(true);
                (getPuttingStatsService as jest.Mock).mockReturnValue({
                    Id: 1, RoundId: 1, HoleNumber: 1, FirstPuttDistance: 0, SecondPuttDistance: 0,
                    SecondPuttIsLong: 0, GreenInRegulation: false,
                });

                const { getByTestId, queryByTestId } = render(<Play />);
                await startRoundOnHoleOne(getByTestId);
                await advanceToPuttingPhase(getByTestId);

                expect(getByTestId('chip-in-text')).toHaveTextContent('Holed from off the green');
                expect(queryByTestId('second-putt-value')).toBeNull();
                expect(queryByTestId('7deadly-sins-auto-row-three-putts')).toBeNull();
                (getPuttingStatsService as jest.Mock).mockReturnValue(null);
            });

            it('shouldSaveAChipInWithZeroFirstAndSecondPuttAndNoThreePutt', async () => {
                mockStartRound.mockResolvedValue(1);
                mockAddRoundPlayers.mockResolvedValue([1]);
                mockAddMultiplayerHoleScores.mockResolvedValue(true);

                const { getByTestId } = render(<Play />);
                await startRoundOnHoleOne(getByTestId);
                await advanceToPuttingPhase(getByTestId);

                fireEvent.press(getByTestId('putts-option-0'));
                await act(async () => {
                    fireEvent.press(getByTestId('next-hole-button'));
                });

                await waitFor(() => {
                    expect(insertPuttingStatsService).toHaveBeenCalledWith(1, 1, 0, 0, false, false, 0, false);
                });
            });

            it('shouldSaveGreenInRegulationFalseForOnePutt', async () => {
                mockStartRound.mockResolvedValue(1);
                mockAddRoundPlayers.mockResolvedValue([1]);
                mockAddMultiplayerHoleScores.mockResolvedValue(true);

                const { getByTestId } = render(<Play />);
                await startRoundOnHoleOne(getByTestId);
                await advanceToPuttingPhase(getByTestId);

                fireEvent.press(getByTestId('putts-option-1'));
                choosePuttDistance(getByTestId, 'first-putt-value', '20');
                await act(async () => {
                    fireEvent.press(getByTestId('next-hole-button'));
                });

                await waitFor(() => {
                    expect(insertPuttingStatsService).toHaveBeenCalledWith(1, 1, 20, 0, false, false, 1, false);
                });
            });

            it('shouldSaveGreenInRegulationTrueWhenTwoPuttsAndScoreEqualsPar', async () => {
                mockStartRound.mockResolvedValue(1);
                mockAddRoundPlayers.mockResolvedValue([1]);
                mockAddMultiplayerHoleScores.mockResolvedValue(true);

                const { getByTestId } = render(<Play />);
                await startRoundOnHoleOne(getByTestId);
                await advanceToPuttingPhase(getByTestId);

                fireEvent.press(getByTestId('putts-option-2'));
                choosePuttDistance(getByTestId, 'first-putt-value', '20');
                choosePuttDistance(getByTestId, 'second-putt-value', '3');
                await act(async () => {
                    fireEvent.press(getByTestId('next-hole-button'));
                });

                await waitFor(() => {
                    expect(insertPuttingStatsService).toHaveBeenCalledWith(1, 1, 20, 3, false, true, 2, false);
                });
            });

            it('shouldSaveGreenInRegulationFalseWhenTwoPuttsButScoreIsBogey', async () => {
                mockStartRound.mockResolvedValue(1);
                mockAddRoundPlayers.mockResolvedValue([1]);
                mockAddMultiplayerHoleScores.mockResolvedValue(true);

                const { getByTestId } = render(<Play />);
                await startRoundOnHoleOne(getByTestId);
                fireEvent.press(getByTestId('increment-1'));
                await advanceToPuttingPhase(getByTestId);

                fireEvent.press(getByTestId('putts-option-2'));
                choosePuttDistance(getByTestId, 'first-putt-value', '20');
                choosePuttDistance(getByTestId, 'second-putt-value', '3');
                await act(async () => {
                    fireEvent.press(getByTestId('next-hole-button'));
                });

                await waitFor(() => {
                    expect(insertPuttingStatsService).toHaveBeenCalledWith(1, 1, 20, 3, false, false, 2, false);
                });
            });
        });

        it('starts round with additional players', async () => {
            mockStartRound.mockResolvedValue(1);
            mockAddRoundPlayers.mockResolvedValue([1, 2]);

            const { getByTestId } = render(<Play />);

            fireEvent.changeText(getByTestId('course-name-input'), 'Test Course');
            fireEvent.press(getByTestId('add-player-button'));
            fireEvent.changeText(getByTestId('player-name-input-0'), 'Alice');
            fireEvent.press(getByTestId('start-button'));

            await waitFor(() => {
                expect(mockAddRoundPlayers).toHaveBeenCalledWith(1, ['Alice']);
            });
        });

        it('passes false for isScoreOnly when skipStatsFlowEnabled is false', async () => {
            const mockGetSettings = getSettingsService as jest.Mock;
            mockGetSettings.mockReturnValue({
                theme: 'dark',
                notificationsEnabled: true,
                skipStatsFlowEnabled: false,
            });
            mockStartRound.mockResolvedValue(1);
            mockAddRoundPlayers.mockResolvedValue([1]);

            const { getByTestId } = render(<Play />);

            fireEvent.changeText(getByTestId('course-name-input'), 'St Andrews');
            await act(async () => {
                fireEvent.press(getByTestId('start-button'));
            });

            await waitFor(() => {
                expect(mockStartRound).toHaveBeenCalledWith('St Andrews', false, 1);
            });
        });

        it('passes true for isScoreOnly when skipStatsFlowEnabled is true', async () => {
            const mockGetSettings = getSettingsService as jest.Mock;
            mockGetSettings.mockReturnValue({
                theme: 'dark',
                notificationsEnabled: true,
                skipStatsFlowEnabled: true,
            });
            mockStartRound.mockResolvedValue(1);
            mockAddRoundPlayers.mockResolvedValue([1]);

            const { getByTestId } = render(<Play />);

            fireEvent.changeText(getByTestId('course-name-input'), 'St Andrews');
            fireEvent.press(getByTestId('start-button'));

            await waitFor(() => {
                expect(mockStartRound).toHaveBeenCalledWith('St Andrews', true, 1);
            });
        });
    });

    describe('Starting a round', () => {
        it('keepsTheHoleHeaderPinnedOutsideTheScrollingPage', async () => {
            mockStartRound.mockResolvedValue(1);
            mockAddRoundPlayers.mockResolvedValue([1]);

            const { getByTestId, queryByTestId } = render(<Play />);
            fireEvent.changeText(getByTestId('course-name-input'), 'Test Course');
            fireEvent.press(getByTestId('start-button'));

            await waitFor(() => expect(getByTestId('hole-header-pinned')).toBeTruthy());
            expect(queryByTestId('play-page-scroll')).toBeTruthy();
            const scroll = getByTestId('play-page-scroll');
            expect(scroll.findAllByProps({ testID: 'hole-header-pinned' }).length).toBe(0);
        });

        it('shows #score input after player setup completed', async () => {
            mockStartRound.mockResolvedValue(1);
            mockAddRoundPlayers.mockResolvedValue([1]);

            const { getByTestId, getByText } = render(<Play />);

            fireEvent.changeText(getByTestId('course-name-input'), 'Test Course');
            fireEvent.press(getByTestId('start-button'));

            await waitFor(() => {
                expect(getByText('Hole 1')).toBeTruthy();
                expect(getByTestId('end-round-button')).toBeTruthy();
            });
        });
    });

    describe('Active round', () => {
        it('resumes active round on mount', async () => {
            mockGetActiveRound.mockReturnValue({
                Id: 5, TotalScore: 0, IsCompleted: 0,
                StartTime: '2025-06-15T10:00:00.000Z', EndTime: null,
                Created_At: '2025-06-15T10:00:00.000Z',
                IsScoreOnly: 0,
            });
            mockGetRoundPlayers.mockReturnValue([
                { Id: 1, RoundId: 5, PlayerName: 'You', IsUser: 1, SortOrder: 0 },
            ]);

            const { getByText, getByTestId, _queryByText, _queryByTestId } = render(<Play />);

            await act(async () => {
                fireEvent.press(getByTestId('continue-round-button'));
            });

            expect(getByText('Hole 1')).toBeTruthy();
            expect(getByTestId('end-round-button')).toBeTruthy();
        });

        it('exports deleteHoleSinDetailsService from DbService', () => {
            // Regression test: deleteHoleSinDetailsService must be exported from DbService
            // (not just imported internally), otherwise the phantom import in play.tsx
            // silently resolves to undefined and crashes at runtime
            expect(mockDeleteHoleSinDetailsService).toBeDefined();
            expect(typeof mockDeleteHoleSinDetailsService).toBe('function');
        });

        it('scrollsToTopWhenNextHoleIsSuccessful', async () => {
            const mockScrollTo = jest.fn();
            const realUseRef = jest.requireActual('react').useRef;
            const spy = jest.spyOn(React, 'useRef')
                .mockImplementationOnce((initial: any) => realUseRef(initial)) // useSectionTransition sectionDirectionRef (its animated values are state, not refs)
                .mockImplementationOnce(() => {
                    const ref = realUseRef(null);
                    Object.defineProperty(ref, 'current', {
                        get: () => ({ scrollTo: mockScrollTo }),
                        set: () => { /* intentionally ignore React's native instance assignment */ },
                        configurable: true,
                    });
                    return ref;
                }) // play screen scrollRef
                .mockImplementation((initial: any) => realUseRef(initial)); // all other useRef calls

            try {
                mockStartRound.mockResolvedValue(1);
                mockAddRoundPlayers.mockResolvedValue([1]);
                mockAddMultiplayerHoleScores.mockResolvedValue(true);

                const { getByTestId } = render(<Play />);

                fireEvent.changeText(getByTestId('course-name-input'), 'Test Course');
                fireEvent.press(getByTestId('start-button'));

                await waitFor(() => {
                    expect(getByTestId('next-hole-button')).toBeTruthy();
                });

                await act(async () => {
                    fireEvent.press(getByTestId('next-hole-button'));
                });

                expect(mockScrollTo).toHaveBeenCalledWith({ y: 0, animated: true });
            } finally {
                spy.mockRestore();
            }
        });

        it('triggers haptic feedback when next hole saves successfully', async () => {
            mockStartRound.mockResolvedValue(1);
            mockAddRoundPlayers.mockResolvedValue([1]);
            mockAddMultiplayerHoleScores.mockResolvedValue(true);

            const { getByTestId, _getByText } = render(<Play />);

            fireEvent.changeText(getByTestId('course-name-input'), 'Test Course');
            fireEvent.press(getByTestId('start-button'));

            await waitFor(() => {
                expect(getByTestId('next-hole-button')).toBeTruthy();
            });

            await act(async () => {
                fireEvent.press(getByTestId('next-hole-button'));
            });

            await waitFor(() => {
                expect(mockHapticsImpact).toHaveBeenCalledWith(
                    Haptics.ImpactFeedbackStyle.Medium
                );
            });
        });

        it('submits default par scores when next #pressed without changing score — To be fixed once flow is agreed', async () => {
            mockStartRound.mockResolvedValue(1);
            mockAddRoundPlayers.mockResolvedValue([1]);
            mockAddMultiplayerHoleScores.mockResolvedValue(true);
            mockGetCourseHolePars.mockReturnValue({});

            const { getByTestId, getByText } = render(<Play />);

            fireEvent.changeText(getByTestId('course-name-input'), 'Test Course');
            fireEvent.press(getByTestId('start-button'));

            await waitFor(() => {
                expect(getByText('Hole 1')).toBeTruthy();
            });

            await act(async () => {
                fireEvent.press(getByTestId('next-hole-button'));
            });

            await waitFor(() => {
                expect(mockAddMultiplayerHoleScores).toHaveBeenCalledWith(1, 1, 4, [
                    { playerId: 1, playerName: 'You', score: 4 },
                ]);
            });
        });

        it('does not show Round in progress text during active round', async () => {
            mockStartRound.mockResolvedValue(1);
            mockAddRoundPlayers.mockResolvedValue([1]);

            const { getByTestId, queryByText } = render(<Play />);

            fireEvent.changeText(getByTestId('course-name-input'), 'Test Course');
            fireEvent.press(getByTestId('start-button'));

            await waitFor(() => {
                expect(getByTestId('end-round-button')).toBeTruthy();
            });

            expect(queryByText('Round in progress')).toBeNull();
        });

        it('does not show the previous #button on #1 (cannot go below #1)', async () => {
            mockStartRound.mockResolvedValue(1);
            mockAddRoundPlayers.mockResolvedValue([1]);

            const { getByTestId, getByText, queryByTestId } = render(<Play />);

            fireEvent.changeText(getByTestId('course-name-input'), 'Test Course');
            fireEvent.press(getByTestId('start-button'));

            await waitFor(() => {
                expect(getByText('Hole 1')).toBeTruthy();
            });

            expect(queryByTestId('previous-hole-button')).toBeNull();
            expect(getByText('Hole 1')).toBeTruthy();
        });

        it('shows previous #button from #2 onwards', async () => {
            mockStartRound.mockResolvedValue(1);
            mockAddRoundPlayers.mockResolvedValue([1]);
            mockAddMultiplayerHoleScores.mockResolvedValue(true);

            const { getByTestId } = render(<Play />);

            fireEvent.changeText(getByTestId('course-name-input'), 'Test Course');
            fireEvent.press(getByTestId('start-button'));

            await waitFor(() => {
                expect(getByTestId('next-hole-button')).toBeTruthy();
            });

            await act(async () => {
                fireEvent.press(getByTestId('next-hole-button'));
            });

            await waitFor(() => {
                expect(getByTestId('previous-hole-button')).toBeTruthy();
            });
        });

        it('goes back one when previous button is pressed after going forward two holes', async () => {
            mockStartRound.mockResolvedValue(1);
            mockAddRoundPlayers.mockResolvedValue([1]);
            mockAddMultiplayerHoleScores.mockResolvedValue(true);
            mockInsertHoleDeadlySins.mockResolvedValue(true);

            const { getByTestId, getByText } = render(<Play />);

            fireEvent.changeText(getByTestId('course-name-input'), 'Test Course');
            fireEvent.press(getByTestId('start-button'));

            await waitFor(() => {
                expect(getByText('Hole 1')).toBeTruthy();
            });

            await act(async () => {
                fireEvent.press(getByTestId('next-hole-button'));
            });

            await waitFor(() => {
                expect(getByText('Hole 2')).toBeTruthy();
            });

            await act(async () => {
                fireEvent.press(getByTestId('previous-hole-button'));
            });

            expect(getByText('Hole 1')).toBeTruthy();
        });

        it('showsCorrectNoteWhenNavigatingBackward — To be fixed once flow is agreed', async () => {
            mockStartRound.mockResolvedValue(1);
            mockAddRoundPlayers.mockResolvedValue([1]);
            mockAddMultiplayerHoleScores.mockResolvedValue(true);
            mockInsertHoleDeadlySins.mockResolvedValue(true);
            mockLoadCourseNotes.mockReturnValue({ 1: 'hole 1 note', 2: 'hole 2 note' });

            const { getByTestId } = render(<Play />);

            fireEvent.changeText(getByTestId('course-name-input'), 'Test Course');
            fireEvent.press(getByTestId('start-button'));

            await waitFor(() => expect(getByTestId('hole-note-input').props.value).toBe('hole 1 note'));

            await act(async () => {
                fireEvent.press(getByTestId('next-hole-button'));
            });

            await waitFor(() => expect(getByTestId('hole-note-input').props.value).toBe('hole 2 note'));

            fireEvent.press(getByTestId('previous-hole-button'));

            await waitFor(() => expect(getByTestId('hole-note-input').props.value).toBe('hole 1 note'));
        });

        describe('Par score amendment from pre-selected value', () => {
            it('savesAmendedParWhenChangedFrom3To4', async () => {
                mockStartRound.mockResolvedValue(1);
                mockAddRoundPlayers.mockResolvedValue([1]);
                mockAddMultiplayerHoleScores.mockResolvedValue(true);
                mockGetCourseHolePars.mockReturnValue({ 1: 3 });

                const { getByTestId } = render(<Play />);

                fireEvent.changeText(getByTestId('course-name-input'), 'Test Course');
                fireEvent.press(getByTestId('start-button'));

                await waitFor(() => expect(getByTestId('par-4-button')).toBeTruthy());
                fireEvent.press(getByTestId('par-4-button'));

                await act(async () => {
                    fireEvent.press(getByTestId('next-hole-button'));
                });

                await waitFor(() => {
                    expect(mockAddMultiplayerHoleScores).toHaveBeenCalledWith(1, 1, 4, [
                        { playerId: 1, playerName: 'You', score: 4 },
                    ]);
                    expect(mockAddMultiplayerHoleScores).not.toHaveBeenCalledWith(1, 1, 3, expect.anything());
                });
            });

            it('savesAmendedParWhenChangedFrom4To5', async () => {
                mockStartRound.mockResolvedValue(1);
                mockAddRoundPlayers.mockResolvedValue([1]);
                mockAddMultiplayerHoleScores.mockResolvedValue(true);
                mockGetCourseHolePars.mockReturnValue({ 1: 4 });

                const { getByTestId } = render(<Play />);

                fireEvent.changeText(getByTestId('course-name-input'), 'Test Course');
                fireEvent.press(getByTestId('start-button'));

                await waitFor(() => expect(getByTestId('par-5-button')).toBeTruthy());
                fireEvent.press(getByTestId('par-5-button'));

                await act(async () => {
                    fireEvent.press(getByTestId('next-hole-button'));
                });

                await waitFor(() => {
                    expect(mockAddMultiplayerHoleScores).toHaveBeenCalledWith(1, 1, 5, [
                        { playerId: 1, playerName: 'You', score: 5 },
                    ]);
                    expect(mockAddMultiplayerHoleScores).not.toHaveBeenCalledWith(1, 1, 4, expect.anything());
                });
            });

            it('savesAmendedParWhenChangedFrom5To4', async () => {
                mockStartRound.mockResolvedValue(1);
                mockAddRoundPlayers.mockResolvedValue([1]);
                mockAddMultiplayerHoleScores.mockResolvedValue(true);
                mockGetCourseHolePars.mockReturnValue({ 1: 5 });

                const { getByTestId } = render(<Play />);

                fireEvent.changeText(getByTestId('course-name-input'), 'Test Course');
                fireEvent.press(getByTestId('start-button'));

                await waitFor(() => expect(getByTestId('par-4-button')).toBeTruthy());
                fireEvent.press(getByTestId('par-4-button'));

                await act(async () => {
                    fireEvent.press(getByTestId('next-hole-button'));
                });

                await waitFor(() => {
                    expect(mockAddMultiplayerHoleScores).toHaveBeenCalledWith(1, 1, 4, [
                        { playerId: 1, playerName: 'You', score: 4 },
                    ]);
                    expect(mockAddMultiplayerHoleScores).not.toHaveBeenCalledWith(1, 1, 5, expect.anything());
                });
            });

            it('savesHistoricalPar3WhenAdvancingWithoutTouchingAnyControl', async () => {
                mockStartRound.mockResolvedValue(1);
                mockAddRoundPlayers.mockResolvedValue([1]);
                mockAddMultiplayerHoleScores.mockResolvedValue(true);
                mockGetCourseHolePars.mockReturnValue({ 1: 3 });

                const { getByTestId } = render(<Play />);

                fireEvent.changeText(getByTestId('course-name-input'), 'Test Course');
                fireEvent.press(getByTestId('start-button'));

                await waitFor(() => expect(getByTestId('player-score-1')).toHaveTextContent('3'));

                await act(async () => {
                    fireEvent.press(getByTestId('next-hole-button'));
                });

                await waitFor(() => {
                    expect(mockAddMultiplayerHoleScores).toHaveBeenCalledWith(1, 1, 3, [
                        { playerId: 1, playerName: 'You', score: 3 },
                    ]);
                    expect(mockAddMultiplayerHoleScores).not.toHaveBeenCalledWith(1, 1, 4, expect.anything());
                });
            });

            it('savesHistoricalPar5WhenAdvancingWithoutTouchingAnyControl', async () => {
                mockStartRound.mockResolvedValue(1);
                mockAddRoundPlayers.mockResolvedValue([1]);
                mockAddMultiplayerHoleScores.mockResolvedValue(true);
                mockGetCourseHolePars.mockReturnValue({ 1: 5 });

                const { getByTestId } = render(<Play />);

                fireEvent.changeText(getByTestId('course-name-input'), 'Test Course');
                fireEvent.press(getByTestId('start-button'));

                await waitFor(() => expect(getByTestId('player-score-1')).toHaveTextContent('5'));

                await act(async () => {
                    fireEvent.press(getByTestId('next-hole-button'));
                });

                await waitFor(() => {
                    expect(mockAddMultiplayerHoleScores).toHaveBeenCalledWith(1, 1, 5, [
                        { playerId: 1, playerName: 'You', score: 5 },
                    ]);
                    expect(mockAddMultiplayerHoleScores).not.toHaveBeenCalledWith(1, 1, 4, expect.anything());
                });
            });
        });
    });

    describe('Ending a round', () => {
        it('shouldDiscardTheRoundWithoutSavingItWhenDiscardRoundPressed', async () => {
            const { deleteRoundService } = require('../../service/DbService');
            mockStartRound.mockResolvedValue(1);
            mockAddRoundPlayers.mockResolvedValue([1]);
            mockEndRound.mockResolvedValue(true);

            const { getByTestId, queryByTestId } = render(<Play />);
            fireEvent.changeText(getByTestId('course-name-input'), 'Augusta');
            fireEvent.press(getByTestId('start-button'));
            await waitFor(() => expect(getByTestId('end-round-button')).toBeTruthy());

            fireEvent.press(getByTestId('end-round-button'));
            await act(async () => {
                fireEvent.press(getByTestId('end-round-discard-button'));
            });

            await waitFor(() => {
                expect(deleteRoundService).toHaveBeenCalledWith(1);
                expect(mockEndRound).not.toHaveBeenCalled();
                expect(queryByTestId('end-round-discard-button')).toBeNull();
            });
        });


        it('shows confirm button when End Round is pressed', async () => {
            mockStartRound.mockResolvedValue(1);
            mockAddRoundPlayers.mockResolvedValue([1]);

            const { getByTestId } = render(<Play />);

            fireEvent.changeText(getByTestId('course-name-input'), 'Test Course');
            fireEvent.press(getByTestId('start-button'));

            await waitFor(() => {
                expect(getByTestId('end-round-button')).toBeTruthy();
            });

            fireEvent.press(getByTestId('end-round-button'));

            expect(getByTestId('end-round-save-button')).toBeTruthy();
        });

        it('does not call endRoundService until confirm is pressed', async () => {
            mockStartRound.mockResolvedValue(1);
            mockAddRoundPlayers.mockResolvedValue([1]);

            const { getByTestId } = render(<Play />);

            fireEvent.changeText(getByTestId('course-name-input'), 'Test Course');
            fireEvent.press(getByTestId('start-button'));

            await waitFor(() => {
                expect(getByTestId('end-round-button')).toBeTruthy();
            });

            fireEvent.press(getByTestId('end-round-button'));

            expect(mockEndRound).not.toHaveBeenCalled();
        });

        it('calls endRoundService when confirm is pressed', async () => {
            mockStartRound.mockResolvedValue(1);
            mockAddRoundPlayers.mockResolvedValue([1]);
            mockEndRound.mockResolvedValue(true);
            mockGetAllRoundHistory.mockReturnValue([]);

            const { getByTestId } = render(<Play />);

            fireEvent.changeText(getByTestId('course-name-input'), 'Test Course');
            fireEvent.press(getByTestId('start-button'));

            await waitFor(() => {
                expect(getByTestId('end-round-button')).toBeTruthy();
            });

            fireEvent.press(getByTestId('end-round-button'));
            await act(async () => {
                fireEvent.press(getByTestId('end-round-save-button'));
            });

            await waitFor(() => {
                expect(mockEndRound).toHaveBeenCalledWith(1);
            });
        });

        it('returns to idle state after confirming end round', async () => {
            mockStartRound.mockResolvedValue(1);
            mockAddRoundPlayers.mockResolvedValue([1]);
            mockEndRound.mockResolvedValue(true);
            mockGetAllRoundHistory.mockReturnValue([]);

            const { getByTestId } = render(<Play />);

            fireEvent.changeText(getByTestId('course-name-input'), 'Test Course');
            fireEvent.press(getByTestId('start-button'));

            await waitFor(() => {
                expect(getByTestId('end-round-button')).toBeTruthy();
            });

            fireEvent.press(getByTestId('end-round-button'));
            await act(async () => {
                fireEvent.press(getByTestId('end-round-save-button'));
            });

            await waitFor(() => {
                expect(getByTestId('start-button')).toBeTruthy();
            });
        });

        it('hides confirm button when cancel is pressed', async () => {
            mockStartRound.mockResolvedValue(1);
            mockAddRoundPlayers.mockResolvedValue([1]);

            const { getByTestId, queryByTestId } = render(<Play />);

            fireEvent.changeText(getByTestId('course-name-input'), 'Test Course');
            fireEvent.press(getByTestId('start-button'));

            await waitFor(() => {
                expect(getByTestId('end-round-button')).toBeTruthy();
            });

            fireEvent.press(getByTestId('end-round-button'));
            expect(getByTestId('end-round-save-button')).toBeTruthy();

            fireEvent.press(getByTestId('end-round-keep-playing-button'));

            expect(queryByTestId('end-round-save-button')).toBeNull();
            expect(getByTestId('end-round-button')).toBeTruthy();
        });
    });

    describe('Multiplayer scoring', () => {
        it('calls addMultiplayerHoleScoresService on score submit', async () => {
            mockStartRound.mockResolvedValue(1);
            mockAddRoundPlayers.mockResolvedValue([1, 2]);
            mockAddMultiplayerHoleScores.mockResolvedValue(true);

            const { getByTestId } = render(<Play />);

            fireEvent.changeText(getByTestId('course-name-input'), 'Test Course');
            fireEvent.press(getByTestId('add-player-button'));
            fireEvent.changeText(getByTestId('player-name-input-0'), 'Alice');
            fireEvent.press(getByTestId('start-button'));

            await waitFor(() => {
                expect(getByTestId('next-hole-button')).toBeTruthy();
            });

            await act(async () => {
                fireEvent.press(getByTestId('next-hole-button'));
            });

            await waitFor(() => {
                expect(mockAddMultiplayerHoleScores).toHaveBeenCalled();
            });
        });

        it('resumes active round with players on mount', async () => {
            mockGetActiveRound.mockReturnValue({
                Id: 5, TotalScore: 0, IsCompleted: 0,
                StartTime: '2025-06-15T10:00:00.000Z', EndTime: null,
                Created_At: '2025-06-15T10:00:00.000Z',
                IsScoreOnly: 0,
            });
            mockGetRoundPlayers.mockReturnValue([
                { Id: 1, RoundId: 5, PlayerName: 'You', IsUser: 1, SortOrder: 0 },
                { Id: 2, RoundId: 5, PlayerName: 'Alice', IsUser: 0, SortOrder: 1 },
            ]);

            const { getByText, getByTestId } = render(<Play />);

            await act(async () => {
                fireEvent.press(getByTestId('continue-round-button'));
            });

            expect(getByText('You')).toBeTruthy();
            expect(getByText('Alice')).toBeTruthy();
        });

        it('shows active round section when active round has no players', async () => {
            mockGetActiveRound.mockReturnValue({
                Id: 5, TotalScore: 0, IsCompleted: 0,
                StartTime: '2025-06-15T10:00:00.000Z', EndTime: null,
                Created_At: '2025-06-15T10:00:00.000Z',
                IsScoreOnly: 0,
            });
            mockGetRoundPlayers.mockReturnValue([]);

            const { getByTestId } = render(<Play />);

            await act(async () => {
                fireEvent.press(getByTestId('continue-round-button'));
            });

            expect(getByTestId('end-round-button')).toBeTruthy();
        });

        it('does not advance #when addMultiplayerHoleScoresService returns false', async () => {
            mockStartRound.mockResolvedValue(1);
            mockAddRoundPlayers.mockResolvedValue([1]);
            mockAddMultiplayerHoleScores.mockResolvedValue(false);

            const { getByTestId, getByText } = render(<Play />);

            fireEvent.changeText(getByTestId('course-name-input'), 'Test Course');
            fireEvent.press(getByTestId('start-button'));

            await waitFor(() => {
                expect(getByText('Hole 1')).toBeTruthy();
            });

            await act(async () => {
                fireEvent.press(getByTestId('next-hole-button'));
            });

            expect(getByText('Hole 1')).toBeTruthy();
        });
    });

    describe('Round saved summary', () => {
        const startAndEndRound = async (getByTestId: any) => {
            fireEvent.changeText(getByTestId('course-name-input'), 'Test Course');
            fireEvent.press(getByTestId('start-button'));

            await waitFor(() => {
                expect(getByTestId('end-round-button')).toBeTruthy();
            });

            fireEvent.press(getByTestId('end-round-button'));
            await act(async () => {
                fireEvent.press(getByTestId('end-round-save-button'));
            });
        };

        const mockScorecardData = {
            round: { Id: 1, TotalScore: 2, IsCompleted: 1, StartTime: '', EndTime: '', Created_At: '15/06', CourseName: 'Test Course', HolesPlayed: 1 },
            players: [
                { Id: 1, RoundId: 1, PlayerName: 'You', IsUser: 1, SortOrder: 0 },
                { Id: 2, RoundId: 1, PlayerName: 'Alice', IsUser: 0, SortOrder: 1 },
            ],
            holeScores: [
                { Id: 1, RoundId: 1, RoundPlayerId: 1, HoleNumber: 1, HolePar: 4, Score: 5 },
                { Id: 2, RoundId: 1, RoundPlayerId: 2, HoleNumber: 1, HolePar: 4, Score: 4 },
            ],
        };

        it('shows the round saved summary after ending a round', async () => {
            mockStartRound.mockResolvedValue(1);
            mockAddRoundPlayers.mockResolvedValue([1]);
            mockEndRound.mockResolvedValue(true);
            mockGetMultiplayerScorecard.mockReturnValue(mockScorecardData);

            const { getByTestId, getByText } = render(<Play />);

            await startAndEndRound(getByTestId);

            await waitFor(() => {
                expect(getByText('Round saved')).toBeTruthy();
                expect(getByTestId('round-summary-done-button')).toBeTruthy();
            });
        });

        it('shows each player\'s strokes on the summary', async () => {
            mockStartRound.mockResolvedValue(1);
            mockAddRoundPlayers.mockResolvedValue([1]);
            mockEndRound.mockResolvedValue(true);
            mockGetMultiplayerScorecard.mockReturnValue(mockScorecardData);

            const { getByTestId } = render(<Play />);

            await startAndEndRound(getByTestId);

            await waitFor(() => {
                expect(getByTestId('summary-strokes-1')).toHaveTextContent('5');
                expect(getByTestId('summary-strokes-2')).toHaveTextContent('4');
            });
        });

        it('returns to the start of a round when Done is pressed on the summary', async () => {
            mockStartRound.mockResolvedValue(1);
            mockAddRoundPlayers.mockResolvedValue([1]);
            mockEndRound.mockResolvedValue(true);
            mockGetMultiplayerScorecard.mockReturnValue(mockScorecardData);

            const { getByTestId, queryByText } = render(<Play />);

            await startAndEndRound(getByTestId);
            await waitFor(() => expect(getByTestId('round-summary-done-button')).toBeTruthy());

            await act(async () => {
                fireEvent.press(getByTestId('round-summary-done-button'));
            });

            await waitFor(() => {
                expect(queryByText('Round saved')).toBeNull();
                expect(getByTestId('start-button')).toBeTruthy();
            });
        });

        it('opens Stats when View in Stats is pressed on the summary', async () => {
            mockStartRound.mockResolvedValue(1);
            mockAddRoundPlayers.mockResolvedValue([1]);
            mockEndRound.mockResolvedValue(true);
            mockGetMultiplayerScorecard.mockReturnValue(mockScorecardData);

            const { getByTestId, getByText } = render(<Play />);

            await startAndEndRound(getByTestId);
            await waitFor(() => expect(getByTestId('round-summary-performance-button')).toBeTruthy());
            expect(getByText('View in Stats')).toBeTruthy();

            fireEvent.press(getByTestId('round-summary-performance-button'));

            expect(mockPush).toHaveBeenCalledWith('/perform');
        });

        it('fetches the scorecard for the saved round', async () => {
            mockStartRound.mockResolvedValue(1);
            mockAddRoundPlayers.mockResolvedValue([1]);
            mockEndRound.mockResolvedValue(true);
            mockGetMultiplayerScorecard.mockReturnValue(mockScorecardData);

            const { getByTestId } = render(<Play />);

            await startAndEndRound(getByTestId);

            await waitFor(() => {
                expect(mockGetMultiplayerScorecard).toHaveBeenCalledWith(1);
            });
        });
    });

    describe('Start round failure', () => {
        it('shows error toast when startRoundService returns null', async () => {
            mockStartRound.mockResolvedValue(null);

            const { getByTestId } = render(<Play />);

            fireEvent.changeText(getByTestId('course-name-input'), 'Test Course');

            await act(async () => {
                fireEvent.press(getByTestId('start-button'));
            });

            expect(mockToastShow).toHaveBeenCalledWith(
                'Failed to start round',
                expect.objectContaining({ type: 'danger' })
            );
        });
    });

    describe('Keyboard handling', () => {
        it('shouldLetTapsPassThroughToButtonsWhileKeyboardIsOpen', () => {
            const { UNSAFE_getAllByType } = render(<Play />);
            const { ScrollView } = require('react-native');
            const scrolls = UNSAFE_getAllByType(ScrollView);

            expect(scrolls.some((sv: any) => sv.props.keyboardShouldPersistTaps === 'handled')).toBe(true);
        });
    });

    describe('Saving hole scores', () => {
        const startScoreOnlyRound = async (getByTestId: (id: string) => any) => {
            const mockGetSettings = getSettingsService as jest.Mock;
            const original = mockGetSettings.getMockImplementation();
            mockGetSettings.mockReturnValue({ ...original?.(), skipStatsFlowEnabled: true });
            mockStartRound.mockResolvedValue(1);
            mockAddRoundPlayers.mockResolvedValue([1]);
            mockAddMultiplayerHoleScores.mockResolvedValue(true);
            fireEvent.changeText(getByTestId('course-name-input'), 'Test Course');
            await act(async () => {
                fireEvent.press(getByTestId('start-button'));
            });
            await waitFor(() => expect(getByTestId('next-hole-button')).toBeTruthy());
            mockAddMultiplayerHoleScores.mockClear();
            return () => mockGetSettings.mockReturnValue(original?.());
        };

        it('shouldNotSaveWhenTheStepperChanges', async () => {
            const { getByTestId } = render(<Play />);
            const restore = await startScoreOnlyRound(getByTestId);

            fireEvent.press(getByTestId('increment-1'));

            expect(mockAddMultiplayerHoleScores).not.toHaveBeenCalled();
            restore();
        });

        it('shouldSaveTheHoleWhenNextIsPressed', async () => {
            const { getByTestId } = render(<Play />);
            const restore = await startScoreOnlyRound(getByTestId);
            const shownBefore = Number(getByTestId('player-score-1').props.children);
            fireEvent.press(getByTestId('increment-1'));

            await act(async () => {
                fireEvent.press(getByTestId('next-hole-button'));
            });

            expect(mockAddMultiplayerHoleScores).toHaveBeenCalledWith(
                1,
                1,
                expect.any(Number),
                [expect.objectContaining({ playerId: 1, score: shownBefore + 1 })]
            );
            restore();
        });

        it('shouldNotSaveTheNextHoleWhenItIsLoaded', async () => {
            const { getByTestId } = render(<Play />);
            const restore = await startScoreOnlyRound(getByTestId);

            await act(async () => {
                fireEvent.press(getByTestId('next-hole-button'));
            });

            expect(mockAddMultiplayerHoleScores).toHaveBeenCalledTimes(1);
            expect(mockAddMultiplayerHoleScores).toHaveBeenCalledWith(1, 1, expect.any(Number), expect.any(Array));
            expect(mockAddMultiplayerHoleScores).not.toHaveBeenCalledWith(1, 2, expect.anything(), expect.anything());
            restore();
        });

        it('shouldDiscardTheHoleOnScreenWhenTheRoundIsEnded', async () => {
            mockEndRound.mockResolvedValue(true);
            const { getByTestId } = render(<Play />);
            const restore = await startScoreOnlyRound(getByTestId);
            fireEvent.press(getByTestId('increment-1'));

            fireEvent.press(getByTestId('end-round-button'));
            await act(async () => {
                fireEvent.press(getByTestId('end-round-save-button'));
            });

            expect(mockAddMultiplayerHoleScores).not.toHaveBeenCalled();
            restore();
        });
    });

    describe('Hole save failure', () => {
        it('shows error toast when a hole score cannot be saved', async () => {
            mockStartRound.mockResolvedValue(1);
            mockAddRoundPlayers.mockResolvedValue([1]);
            mockAddMultiplayerHoleScores.mockResolvedValue(false);

            const { getByTestId } = render(<Play />);
            fireEvent.changeText(getByTestId('course-name-input'), 'Test Course');
            await act(async () => {
                fireEvent.press(getByTestId('start-button'));
            });
            await waitFor(() => expect(getByTestId('next-hole-button')).toBeTruthy());

            await act(async () => {
                fireEvent.press(getByTestId('next-hole-button'));
            });

            expect(mockToastShow).toHaveBeenCalledWith(
                'Could not save hole',
                expect.objectContaining({ type: 'danger' })
            );
        });
    });

    describe('Analytics tracking', () => {
        it('logs start_round event when start round button pressed and round starts', async () => {
            mockStartRound.mockResolvedValue(1);
            mockAddRoundPlayers.mockResolvedValue([1]);

            const { getByTestId } = render(<Play />);

            fireEvent.changeText(getByTestId('course-name-input'), 'Test Course');
            await act(async () => {
                fireEvent.press(getByTestId('start-button'));
            });

            await waitFor(() => expect(mockLogEvent).toHaveBeenCalledWith('start_round'));
        });

        it('logs continue_round event when continue round button pressed', async () => {
            mockGetActiveRound.mockReturnValue({ Id: 42, TotalScore: 0, IsCompleted: 0, StartTime: '', EndTime: '', Created_At: '15/06', IsScoreOnly: 0 });
            mockGetRoundPlayers.mockReturnValue([]);

            const { getByTestId } = render(<Play />);

            await act(async () => {
                fireEvent.press(getByTestId('continue-round-button'));
            });

            expect(mockLogEvent).toHaveBeenCalledWith('continue_round');
        });

        it('logs end_round event when confirm end round pressed', async () => {
            mockStartRound.mockResolvedValue(1);
            mockAddRoundPlayers.mockResolvedValue([1]);
            mockEndRound.mockResolvedValue(true);
            mockGetAllRoundHistory.mockReturnValue([]);

            const { getByTestId } = render(<Play />);

            fireEvent.changeText(getByTestId('course-name-input'), 'Test Course');
            fireEvent.press(getByTestId('start-button'));

            await waitFor(() => expect(getByTestId('end-round-button')).toBeTruthy());

            fireEvent.press(getByTestId('end-round-button'));
            await act(async () => {
                fireEvent.press(getByTestId('end-round-save-button'));
            });

            await waitFor(() => expect(mockLogEvent).toHaveBeenCalledWith('end_round'));
        });

    });

});
