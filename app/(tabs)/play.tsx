import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import * as Haptics from 'expo-haptics';
import { Animated, RefreshControl, ScrollView, type ScrollViewInstance, Text, TouchableOpacity, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useFocusEffect, useNavigation, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tabBarStyleFor, sceneStyleFor } from '../../assets/tabBarOptions';
import { MaterialIcons } from '@expo/vector-icons';
import { HoleScoreBody, HoleScoreHeader, useHoleScores } from '../../components/HoleScoreInput';
import HoleNoteInput from '../../components/HoleNoteInput';
import OnboardingOverlay from '../../components/OnboardingOverlay';
import {
    startRoundService,
    endRoundService,
    getWedgeChartService,
    addMultiplayerHoleScoresService,
    getActiveRoundService,
    getCompletedRoundCountService,
    insertHoleDeadlySinsService,
    getHoleDeadlySinsService,
    getHoleScoresService,
    insertPuttingStatsService,
    getPuttingStatsService,
    addRoundPlayersService,
    getRoundPlayersService,
    getRecentCourseNamesService,
    hideCourseFromRecentsService,
    getHolesPlayedForRoundService,
    getCourseHoleParsService,
    loadCourseNotesService,
    saveHoleNoteService,
    getSettingsService,
    saveSettingsService,
    getClubDistancesService,
    insertHoleSinDetailsService,
    getHoleSinDetailsService,
    deleteHoleSinDetailsService,
    RoundRow,
    DeadlySinsValues,
    ClubDistance,
} from '../../service/DbService';
import { scheduleRoundReminder, cancelRoundReminder, cancelAllRoundReminders } from '../../service/NotificationService';
import { logEvent } from '../../service/FirebaseService';
import { useStyles } from '../../hooks/useStyles';
import { useThemeColours } from '../../context/ThemeContext';
import { useOrientation } from '../../hooks/useOrientation';
import { useAppToast } from '../../hooks/useAppToast';
import { useWind } from '../../hooks/useWind';
import { useFakeRefresh } from '../../hooks/useFakeRefresh';
import { useSectionTransition } from '../../hooks/useSectionTransition';
import { useToggle } from '../../hooks/useToggle';
import { useHoleLifecycle } from '../../hooks/useHoleLifecycle';
import { useRoundSession } from '../../hooks/useRoundSession';
import PhaseStats from '../../components/PhaseStats';
import RoundSummary from '../../components/RoundSummary';
import { HOLES_PER_ROUND, holeAtPlayPosition, playPositionOfHole, isFirstHoleOfRound, isLastHoleOfRound, nextHoleInRound, previousHoleInRound, sanitiseStartHole } from '../../utils/holeOrder';
import EndRoundSheet from '../../components/EndRoundSheet';
import EndIncompleteRoundSheet from '../../components/EndIncompleteRoundSheet';
import BagSheet from '../../components/BagSheet';
import type { WedgeChartData } from '../../service/DbService';
import PhasePutting from '../../components/PhasePutting';
import RoundEntry from '../../components/RoundEntry';
import HoleNavigationControls from '../../components/HoleNavigationControls';
import AcknowledgeOverlay from '../../components/AcknowledgeOverlay';
import { ONBOARDING_STEPS } from '@/assets/onboardingSteps';
import { isTripleBogeyOrWorse } from '../../utils/scoring';
import { hasSinDetails } from '../../utils/deadlySins';
import { puttCountFor, type PuttCount } from '../../utils/puttingEntry';

// Everything on the hole screen for one hole, kept while the user moves between holes. It is written only by Next.
type HoleScoresData = { holeNumber: number; holePar: number; scores: { playerId: number; playerName: string; score: number }[] };
type HoleDraft = {
    holeData: HoleScoresData;
    note: string;
    sins: DeadlySinsValues;
    putting: { firstPutt?: number; secondPutt?: number; secondIsLong: boolean; greenInRegulation: boolean; girManual?: boolean; putts?: PuttCount } | null;
    offTee?: string;
    penalty?: string;
    bogeys?: string;
    doubleChip?: string;
};
const draftKey = (roundId: number, holeNumber: number) => `${roundId}:${holeNumber}`;

const BAD_HOLE_MESSAGES = [
    'A triple bogey isn\'t the end of the round — plenty of golf left.',
    'Shake it off — reset and go get the next one.',
    'Even the pros have blow-up holes. Onward!',
    'One bad hole doesn\'t define your round. Keep grinding.',
    'Just a bump in the road. You\'ve got this!',
];

export default function Play() {
    const styles = useStyles();
    const colours = useThemeColours();
    const { landscapePadding } = useOrientation();

    // Use lifecycle hook for hole state management
    const lifecycle = useHoleLifecycle();

    const INITIAL_SINS: DeadlySinsValues = { threePutts: false, doubleBogeys: false, bogeysPar5: false, bogeysInside9Iron: false, doubleChips: false, troubleOffTee: false, penalties: false };

    // Create aliases for backward compatibility with existing code
    const currentHole = lifecycle.currentHole;
    const setCurrentHole = lifecycle.setCurrentHoleValue;
    const skipStatsFlow = lifecycle.skipStatsFlow;
    const setSkipStatsFlow = lifecycle.setSkipStatsFlow;
    const deadlySinsValues = lifecycle.deadlySinsValues;
    const setDeadlySinsValues = lifecycle.setDeadlySinsValues;
    const puttingStats = lifecycle.puttingStats;
    const setPuttingStats = lifecycle.setPuttingStats;
    const puttingFirstPuttError = lifecycle.puttingFirstPuttError;
    const setPuttingFirstPuttError = lifecycle.setPuttingFirstPuttError;
    const puttingSecondPuttError = lifecycle.puttingSecondPuttError;
    const setPuttingSecondPuttError = lifecycle.setPuttingSecondPuttError;
    const puttingSecondPuttRequiredError = lifecycle.puttingSecondPuttRequiredError;
    const setPuttingSecondPuttRequiredError = lifecycle.setPuttingSecondPuttRequiredError;
    const validatePuttingStats = lifecycle.validatePuttingStats;
    const validateSinDetails = lifecycle.validateSinDetails;
    const resetForNewHole = lifecycle.resetForNewHole;
    const { showError, showResult } = useAppToast();

    // Round-level state and the end-of-round flow
    const {
        activeRoundId, setActiveRoundId, notificationId, setNotificationId, players, setPlayers,
        currentHoleData, setCurrentHoleData, showEndRoundConfirm, setShowEndRoundConfirm,
        roundSummary, recentCourseNames, setRecentCourseNames, roundStartHole,
        setRoundStartHole, courseHolePars, setCourseHolePars, activeCourseName, setActiveCourseName,
        courseNotes, setCourseNotes, currentNoteText, setCurrentNoteText,
        discardRound, confirmEndRound, finishSummary, viewPerformance,
    } = useRoundSession({
        currentHole: lifecycle.currentHole,
        skipStatsFlow: lifecycle.skipStatsFlow,
        resetHoleState: lifecycle.resetAll,
        showResult,
    });

    // Read once on mount and again whenever the screen regains focus, so edits on the distances screen show up here
    const [clubDistances, setClubDistances] = useState<ClubDistance[]>(() => getClubDistancesService());
    const selectedOffTeeClub = lifecycle.selectedOffTeeClub;
    const setSelectedOffTeeClub = lifecycle.setSelectedOffTeeClub;
    const sinDetailsClubError = lifecycle.sinDetailsClubError;
    const setSinDetailsClubError = lifecycle.setSinDetailsClubError;
    const selectedPenaltyType = lifecycle.selectedPenaltyType;
    const setSelectedPenaltyType = lifecycle.setSelectedPenaltyType;
    const sinDetailsPenaltyError = lifecycle.sinDetailsPenaltyError;
    const setSinDetailsPenaltyError = lifecycle.setSinDetailsPenaltyError;
    const selectedBogeysClub = lifecycle.selectedBogeysClub;
    const setSelectedBogeysClub = lifecycle.setSelectedBogeysClub;
    const sinDetailsBogeysClubError = lifecycle.sinDetailsBogeysClubError;
    const setSinDetailsBogeysClubError = lifecycle.setSinDetailsBogeysClubError;
    const selectedDoubleChipReason = lifecycle.selectedDoubleChipReason;
    const setSelectedDoubleChipReason = lifecycle.setSelectedDoubleChipReason;
    const sinDetailsDoubleChipReasonError = lifecycle.sinDetailsDoubleChipReasonError;
    const setSinDetailsDoubleChipReasonError = lifecycle.setSinDetailsDoubleChipReasonError;

    const [showPuttingInfo, , setShowPuttingInfo] = useToggle(false);
    const [showBagSheet, setShowBagSheet] = useState(false);
    const [bagClubs, setBagClubs] = useState<ClubDistance[]>([]);
    const [bagWedges, setBagWedges] = useState<WedgeChartData>({ distanceNames: [], clubs: [] });
    const { wind, refreshWind } = useWind();

    const SECTION_ORDER = ['play-score'];
    const {
        displaySection,
        fadeAnim: sectionFadeAnim,
        slideAnim: sectionSlideAnim,
        replay: replaySectionTransition,
    } = useSectionTransition(SECTION_ORDER);

    const { refreshing, onRefresh } = useFakeRefresh(
        () => setRecentCourseNames(getRecentCourseNamesService())
    );

    const [settings, setSettings] = useState(() => getSettingsService());
    const [showOnboarding, , setShowOnboarding] = useToggle(false);
    // Shared with Performance; a stored year with no rounds falls back to All
    const [incompleteRound, setIncompleteRound] = useState<RoundRow | null>(null);
    // The hole this round started on: 1 for a normal round, or any hole for a shotgun start
    const [showEndIncompleteRoundConfirm, setShowEndIncompleteRoundConfirm] = useState(false);
    const showBadHoleReassurance = lifecycle.showBadHoleReassurance;
    const setShowBadHoleReassurance = lifecycle.setShowBadHoleReassurance;
    const reassuranceMessage = lifecycle.reassuranceMessage;
    const setReassuranceMessage = lifecycle.setReassuranceMessage;
    const scrollRef = useRef<ScrollViewInstance>(null);
    // Stable Animated.Value instances; held in state so they are not read from a ref during render.
    const [contentFadeAnim] = useState(() => new Animated.Value(0));
    const [contentSlideAnim] = useState(() => new Animated.Value(0));
    const navDirectionRef = useRef<'next' | 'previous'>('next');
    const isLastHole = isLastHoleOfRound(currentHole, roundStartHole);

    useEffect(() => {
        const activeRound = getActiveRoundService();
        if (activeRound) {
            // Mount-only hydration from SQLite; there is no external change to subscribe to.
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setIncompleteRound(activeRound);
            const roundPlayers = getRoundPlayersService(activeRound.Id);
            if (roundPlayers.length > 0) {
                setPlayers(roundPlayers);
            }
        }
        setRecentCourseNames(getRecentCourseNamesService());

        const currentSettings = getSettingsService();
        setSettings(currentSettings);
        if (!currentSettings.playOnboardingSeen && getCompletedRoundCountService() === 0 && !activeRound) {
            setShowOnboarding(true);
        }
    }, [setShowOnboarding, setPlayers, setRecentCourseNames]);


    // Re-read the history list whenever the screen regains focus (e.g. after a
    // round is deleted on the scorecard screen and we navigate back here).
    const refreshHistoryData = useCallback(() => {
        setSettings(getSettingsService());
        setClubDistances(getClubDistancesService());
    }, []);

    useFocusEffect(refreshHistoryData);

    // Refresh wind whenever a hole loads during an active round.
    useEffect(() => {
        if (activeRoundId !== null) {
            refreshWind();
        }
    }, [currentHole, activeRoundId, refreshWind]);

    useEffect(() => {
        const offset = navDirectionRef.current === 'next' ? 40 : -40;
        contentFadeAnim.setValue(0);
        contentSlideAnim.setValue(offset);
        Animated.parallel([
            Animated.timing(contentFadeAnim, {
                toValue: 1,
                duration: 350,
                useNativeDriver: true,
            }),
            Animated.timing(contentSlideAnim, {
                toValue: 0,
                duration: 350,
                useNativeDriver: true,
            }),
        ]).start();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [currentHole, activeRoundId]);


    const handleDismissOnboarding = async () => {
        setShowOnboarding(false);
        const updatedSettings = { ...settings, playOnboardingSeen: true };
        setSettings(updatedSettings);
        await saveSettingsService(updatedSettings);
    };

    const handleShowOnboarding = () => {
        setShowOnboarding(true);
    };

    // Sets up the screen for a round in progress: which round and course, its notes and par table,
    // and the hole it starts on (startHole) and the hole being shown (currentHole)
    const beginRound = (roundId: number, courseName: string, startHole: number, currentHole: number, holePars: Record<number, number>) => {
        setActiveRoundId(roundId);
        setActiveCourseName(courseName);
        setRoundStartHole(startHole);
        setCurrentHole(currentHole);
        const notes = loadCourseNotesService(courseName);
        setCourseNotes(notes);
        setCurrentNoteText(notes[currentHole] ?? '');
        setCourseHolePars(holePars);
    };

    const handleContinueRound = async () => {
        if (!incompleteRound) return;
        logEvent('continue_round');
        if (notificationId) {
            await cancelRoundReminder(notificationId);
        } else {
            await cancelAllRoundReminders();
        }
        setSkipStatsFlow(incompleteRound.IsScoreOnly === 1);
        const holesPlayed = getHolesPlayedForRoundService(incompleteRound.Id);
        const startHole = sanitiseStartHole(incompleteRound.StartHole);
        // Resume on the next hole in play order, which wraps for a shotgun start
        const resumeHole = holeAtPlayPosition(startHole, holesPlayed);
        const courseName = incompleteRound.CourseName ?? '';
        const holePars = getCourseHoleParsService(courseName);
        beginRound(incompleteRound.Id, courseName, startHole, resumeHole, holePars);
        const holeData = loadHoleForScore(resumeHole, incompleteRound.Id, holePars);
        setCurrentHoleData(holeData);
        loadHoleEntry(resumeHole, incompleteRound.Id);
        setIncompleteRound(null);
        replaySectionTransition();
    };

    const handleEndIncompleteRound = () => {
        setShowEndIncompleteRoundConfirm(true);
    };

    const handleConfirmEndIncompleteRound = async () => {
        if (!incompleteRound) return;
        const ended = await endRoundService(incompleteRound.Id);
        // If the round could not be saved as ended, it stays open so the user keeps it
        if (!ended) {
            setShowEndIncompleteRoundConfirm(false);
            showError('Failed to end round');
            return;
        }
        if (notificationId) {
            await cancelRoundReminder(notificationId);
        } else {
            await cancelAllRoundReminders();
        }
        setIncompleteRound(null);
        setPlayers([]);
        setShowEndIncompleteRoundConfirm(false);
        showResult(true, 'Round ended', '');
    };

    const handleCancelEndIncompleteRound = () => {
        setShowEndIncompleteRoundConfirm(false);
    };

    const handleStartRound = async (playerNames: string[], courseName: string, startHole: number) => {
        const roundId = await startRoundService(courseName, settings.skipStatsFlowEnabled, startHole);

        if (roundId) {
            logEvent('start_round');
            setSkipStatsFlow(settings.skipStatsFlowEnabled);
            const playerIds = await addRoundPlayersService(roundId, playerNames);
            const roundPlayers = playerIds.map((id, index) => ({
                Id: id,
                RoundId: roundId,
                PlayerName: index === 0 ? 'You' : playerNames[index - 1],
                IsUser: index === 0 ? 1 : 0,
                SortOrder: index,
            }));

            setPlayers(roundPlayers);
            const holePars = getCourseHoleParsService(courseName);
            beginRound(roundId, courseName, startHole, startHole, holePars);
            loadHoleEntry(startHole, roundId);
            const par = holePars[startHole] ?? 4;
            const holeData = {
                holeNumber: startHole,
                holePar: par,
                scores: roundPlayers.map(p => ({ playerId: p.Id, playerName: p.PlayerName, score: par })),
            };
            setCurrentHoleData(holeData);
            replaySectionTransition();
            const nId = await scheduleRoundReminder();
            setNotificationId(nId);
        } else {
            showError('Failed to start round');
        }
    };

    const handleScoresChange = (holeNumber: number, holePar: number, scores: { playerId: number; playerName: string; score: number }[]) => {
        // Scores are held on screen and saved when Next is pressed (see handleNextHole)
        setCurrentHoleData({ holeNumber, holePar, scores });
    };

    const buildDefaultHoleData = () => {
        const par = courseHolePars[currentHole] ?? 4;
        return {
            holeNumber: currentHole,
            holePar: par,
            scores: players.map(p => ({ playerId: p.Id, playerName: p.PlayerName, score: par })),
        };
    };

    const loadHoleForScore = (holeNumber: number, roundId: number | null = activeRoundId, holePars: Record<number, number> = courseHolePars) => {
        if (!roundId) return buildDefaultHoleData();
        const saved = getHoleScoresService(roundId, holeNumber);
        if (!saved) {
            const par = holePars[holeNumber] ?? 4;
            return {
                holeNumber,
                holePar: par,
                scores: players.map(p => ({ playerId: p.Id, playerName: p.PlayerName, score: par })),
            };
        }
        return {
            holeNumber,
            holePar: saved.holePar,
            scores: players.map(p => ({ playerId: p.Id, playerName: p.PlayerName, score: saved.scores[p.Id] ?? saved.holePar })),
        };
    };

    const loadHoleSins = (holeNumber: number, roundId: number | null = activeRoundId): DeadlySinsValues => {
        if (!roundId) return INITIAL_SINS;
        const saved = getHoleDeadlySinsService(roundId, holeNumber);
        return saved ?? INITIAL_SINS;
    };

    const shouldShowSinDetails = hasSinDetails;

    // Loads everything entered for a hole (sins, sin details, putting) onto the single hole screen.
    // A hole with nothing saved starts clean; a hole already saved, in either direction, restores what was saved.
    const loadHoleEntry = (holeNumber: number, roundId: number | null = activeRoundId) => {
        setDeadlySinsValues(loadHoleSins(holeNumber, roundId));
        setPuttingFirstPuttError(false);
        setPuttingSecondPuttError(false);
        setPuttingSecondPuttRequiredError(false);
        const saved = roundId ? getPuttingStatsService(roundId, holeNumber) : null;
        setPuttingStats(saved ? {
            firstPutt: saved.FirstPuttDistance,
            secondPutt: saved.SecondPuttDistance,
            secondIsLong: saved.SecondPuttIsLong === 1,
            greenInRegulation: saved.GreenInRegulation,
            girManual: saved.GirManual,
            putts: (saved.PuttCount ?? undefined) as PuttCount | undefined,
        } : null);
        const details = roundId ? getHoleSinDetailsService(roundId, holeNumber) : null;
        setSelectedOffTeeClub(details?.TroubleOffTeeClub ?? undefined);
        setSelectedPenaltyType(details?.PenaltyType ?? undefined);
        setSelectedBogeysClub(details?.BogeysInside9IronClub ?? undefined);
        setSelectedDoubleChipReason(details?.DoubleChipsReason ?? undefined);
        setSinDetailsClubError(false);
        setSinDetailsPenaltyError(false);
        setSinDetailsBogeysClubError(false);
        setSinDetailsDoubleChipReasonError(false);
    };

    // Saves everything entered for a hole. Putting and sins are only saved when the full stats flow is on.
    const saveHoleEntry = async (holeNumber: number, holePar: number, scores: { playerId: number; playerName: string; score: number }[]): Promise<boolean> => {
        const saved = await addMultiplayerHoleScoresService(activeRoundId!, holeNumber, holePar, scores);
        if (!saved) return false;
        if (activeCourseName !== null) {
            await saveHoleNoteService(activeCourseName, holeNumber, currentNoteText);
            setCourseNotes(prev => ({ ...prev, [holeNumber]: currentNoteText.trim() }));
        }
        if (!skipStatsFlow) {
            await insertHoleDeadlySinsService(activeRoundId!, holeNumber, deadlySinsValues);
            if (shouldShowSinDetails(deadlySinsValues)) {
                await insertHoleSinDetailsService(activeRoundId!, holeNumber, {
                    troubleOffTeeClub: selectedOffTeeClub,
                    penaltyType: selectedPenaltyType,
                    bogeysInside9IronClub: selectedBogeysClub,
                    doubleChipsReason: selectedDoubleChipReason,
                });
            } else {
                await deleteHoleSinDetailsService(activeRoundId!, holeNumber);
            }
            if (puttingStats && puttingStats.firstPutt !== undefined) {
                // The count chosen on the hole is stored; without one, it is worked out from the distances and the sin
                const putts = puttingStats.putts ?? puttCountFor({ firstPutt: puttingStats.firstPutt, secondPutt: puttingStats.secondPutt, threePutts: deadlySinsValues.threePutts });
                await insertPuttingStatsService(activeRoundId!, holeNumber, puttingStats.firstPutt, puttingStats.secondPutt ?? 0, puttingStats.secondIsLong, puttingStats.greenInRegulation, putts, puttingStats.girManual ?? false);
            }
        }
        return true;
    };

    // The user's own score on the hole, checked against the bad-hole rule
    const isUserTripleBogeyOrWorse = (holeData: typeof currentHoleData): boolean => {
        if (!holeData) return false;
        const userScore = holeData.scores.find(s => {
            const player = players.find(p => p.Id === s.playerId);
            return player && player.IsUser === 1;
        })?.score;
        return isTripleBogeyOrWorse(userScore, holeData.holePar);
    };

    // Changes made on holes the user has left with Previous, kept until Next saves them. Cleared when Next saves a hole.
    const holeDraftsRef = useRef(new Map<string, HoleDraft>());

    const captureHoleDraft = (): HoleDraft => ({
        holeData: currentHoleData ?? buildDefaultHoleData(),
        note: currentNoteText,
        sins: deadlySinsValues,
        putting: puttingStats,
        offTee: selectedOffTeeClub,
        penalty: selectedPenaltyType,
        bogeys: selectedBogeysClub,
        doubleChip: selectedDoubleChipReason,
    });

    // Shows a hole: its unsaved draft if there is one, otherwise what was saved for it
    const showHole = (holeNumber: number) => {
        const draft = activeRoundId ? holeDraftsRef.current.get(draftKey(activeRoundId, holeNumber)) : undefined;
        if (draft) {
            setCurrentHole(holeNumber);
            resetForNewHole();
            setCurrentNoteText(draft.note);
            setCurrentHoleData(draft.holeData);
            setDeadlySinsValues(draft.sins);
            setPuttingStats(draft.putting);
            setSelectedOffTeeClub(draft.offTee);
            setSelectedPenaltyType(draft.penalty);
            setSelectedBogeysClub(draft.bogeys);
            setSelectedDoubleChipReason(draft.doubleChip);
            return;
        }
        setCurrentNoteText(courseNotes[holeNumber] ?? '');
        setCurrentHole(holeNumber);
        setCurrentHoleData(loadHoleForScore(holeNumber));
        resetForNewHole();
        loadHoleEntry(holeNumber, activeRoundId);
    };

    const advanceHoleOrEndRound = () => {
        if (isLastHole) {
            setShowEndRoundConfirm(true);
        } else {
            const nextHole = nextHoleInRound(currentHole, roundStartHole);
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            showHole(nextHole);
        }
    };

    const handleDismissBadHoleReassurance = () => {
        setShowBadHoleReassurance(false);
        advanceHoleOrEndRound();
    };

    const handlePreviousHole = async () => {
        navDirectionRef.current = 'previous';
        if (isFirstHoleOfRound(currentHole, roundStartHole)) return;

        // Going back saves nothing. What was entered here is kept as a draft and written when Next is pressed on this hole.
        if (activeRoundId) holeDraftsRef.current.set(draftKey(activeRoundId, currentHole), captureHoleDraft());
        const prevHole = previousHoleInRound(currentHole, roundStartHole);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        showHole(prevHole);
    };

    // A second tap while a hole is still saving would write that hole twice, so it waits for the first to finish
    const savingHoleRef = useRef(false);
    const handleNextHole = async () => {
        if (savingHoleRef.current) return;
        savingHoleRef.current = true;
        try {
            await advanceFromCurrentHole();
        } finally {
            savingHoleRef.current = false;
        }
    };

    const advanceFromCurrentHole = async () => {
        navDirectionRef.current = 'next';
        if (!activeRoundId) return;

        if (!skipStatsFlow) {
            const puttingValid = validatePuttingStats(puttingStats);
            const sinDetailsValid = validateSinDetails(
                clubDistances,
                deadlySinsValues.troubleOffTee,
                deadlySinsValues.penalties,
                deadlySinsValues.bogeysInside9Iron,
                deadlySinsValues.doubleChips,
            );
            if (!puttingValid || !sinDetailsValid || puttingSecondPuttError) return;
        }

        const { holeNumber, holePar, scores } = currentHoleData || buildDefaultHoleData();
        const saved = await saveHoleEntry(holeNumber, holePar, scores);
        if (saved && activeRoundId) holeDraftsRef.current.delete(draftKey(activeRoundId, currentHole));
        if (!saved) {
            showError('Could not save hole');
            return;
        }
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        scrollRef.current?.scrollTo({ y: 0, animated: true });
        if (isUserTripleBogeyOrWorse(currentHoleData) && settings.badHoleReassuranceEnabled) {
            setReassuranceMessage(BAD_HOLE_MESSAGES[Math.floor(Math.random() * BAD_HOLE_MESSAGES.length)]);
            setShowBadHoleReassurance(true);
        } else {
            advanceHoleOrEndRound();
        }
    };


    // Stable across renders, so the memoised putting and stats sections are not redrawn for unrelated changes
    const handleDeadlySinsValuesChange = useCallback((values: DeadlySinsValues) => {
        setDeadlySinsValues(values);
    }, [setDeadlySinsValues]);

    // Three or more putts turns the 3-putt deadly sin on; going back below three turns it off
    const handlePuttCountChange = useCallback((count: PuttCount) => {
        handleDeadlySinsValuesChange({ ...deadlySinsValues, threePutts: count >= 3 });
        // The chosen count is kept with the hole, so it is stored as chosen
        setPuttingStats(prev => ({
            firstPutt: prev?.firstPutt,
            secondPutt: prev?.secondPutt,
            secondIsLong: prev?.secondIsLong ?? false,
            greenInRegulation: prev?.greenInRegulation ?? false,
            girManual: prev?.girManual ?? false,
            putts: count,
        }));
    }, [deadlySinsValues, handleDeadlySinsValuesChange, setPuttingStats]);

    const handlePuttingStatsChange = useCallback((firstPutt: number | undefined, secondPutt: number | undefined, secondIsLong: boolean, greenInRegulation: boolean, girManual: boolean) => {
        setPuttingStats(prev => ({ ...prev, firstPutt, secondPutt, secondIsLong, greenInRegulation, girManual }));
        if (firstPutt !== undefined) setPuttingFirstPuttError(false);
        if (secondPutt !== undefined) setPuttingSecondPuttRequiredError(false);
    }, [setPuttingStats, setPuttingFirstPuttError, setPuttingSecondPuttRequiredError]);

    // Reads the current distances and wedge chart each time the yardages open, so edits show straight away
    const handleOpenBag = () => {
        setBagClubs(getClubDistancesService());
        setBagWedges(getWedgeChartService());
        setShowBagSheet(true);
    };

    const handleEndRoundPress = () => {
        setShowEndRoundConfirm(true);
    };

    const handleCancelEndRound = () => {
        setShowEndRoundConfirm(false);
    };

    const handleDiscardRound = discardRound;
    const handleConfirmEndRound = confirmEndRound;
    const handleSummaryDone = finishSummary;

    const handleViewPerformance = () => {
        viewPerformance();
        router.push('/perform');
    };

    const isRoundActive = activeRoundId !== null;

    // Hide the bottom tab bar while a round is in progress, and bring it back when the round ends
    const navigation = useNavigation();
    const router = useRouter();
    const { bottom: tabBarBottomInset } = useSafeAreaInsets();
    useLayoutEffect(() => {
        navigation.setOptions({
            tabBarStyle: tabBarStyleFor(colours, tabBarBottomInset, isRoundActive),
            sceneStyle: sceneStyleFor(colours, tabBarBottomInset, isRoundActive),
        });
    }, [navigation, colours, tabBarBottomInset, isRoundActive]);

    // The par and scores for the hole on screen; the header is pinned above the page and the body scrolls
    const holeScores = useHoleScores({
        holeNumber: currentHole,
        players,
        onScoresChange: handleScoresChange,
        initialPar: courseHolePars[currentHole] ?? 4,
        initialScores: currentHoleData?.scores.reduce((acc, s) => ({ ...acc, [s.playerId]: s.score }), {}) ?? undefined,
    });

    return (
        <GestureHandlerRootView style={styles.flexOne}>
            {isRoundActive && !roundSummary && displaySection('play-score') && (
                <Animated.View style={{ opacity: sectionFadeAnim, transform: [{ translateX: sectionSlideAnim }] }}>
                    <HoleScoreHeader
                        holeNumber={currentHole}
                        courseName={activeCourseName}
                        par={holeScores.par}
                        onParChange={holeScores.handleParChange}
                        onEndRound={handleEndRoundPress}
                        onOpenBag={handleOpenBag}
                        holePosition={playPositionOfHole(roundStartHole, currentHole)}
                        totalHoles={HOLES_PER_ROUND}
                    />
                </Animated.View>
            )}
            <ScrollView
                testID="play-page-scroll"
                ref={scrollRef}
                keyboardShouldPersistTaps="handled"
                style={styles.scrollContainer}
                contentContainerStyle={[styles.scrollContentContainer, landscapePadding]}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        tintColor={colours.primary}
                    />
                }
            >

                {!isRoundActive && !roundSummary && displaySection('play-score') && (
                    <RoundEntry
                        incompleteRound={incompleteRound}
                        onContinueRound={handleContinueRound}
                        onEndIncompleteRound={handleEndIncompleteRound}
                        recentCourseNames={recentCourseNames}
                        onStartRound={handleStartRound}
                        onRemoveCourse={(name) => {
                            hideCourseFromRecentsService(name);
                            setRecentCourseNames(getRecentCourseNamesService());
                        }}
                        onShowOnboarding={handleShowOnboarding}
                    />
                )}

                <EndIncompleteRoundSheet
                    visible={showEndIncompleteRoundConfirm && !isRoundActive}
                    onConfirm={handleConfirmEndIncompleteRound}
                    onCancel={handleCancelEndIncompleteRound}
                />

                {isRoundActive && !roundSummary && displaySection('play-score') && (
                    <Animated.View style={[styles.container, { opacity: sectionFadeAnim, transform: [{ translateX: sectionSlideAnim }] }]}>
                        <View>
                            <Animated.View style={{ opacity: contentFadeAnim, transform: [{ translateX: contentSlideAnim }] }}>
                                <HoleScoreBody
                                    players={players}
                                    par={holeScores.par}
                                    scores={holeScores.scores}
                                    onIncrement={holeScores.handleIncrement}
                                    onDecrement={holeScores.handleDecrement}
                                />

                                {!skipStatsFlow && (
                                    <>
                                        <View style={styles.holeScreen.sectionHeaderRow}>
                                            <Text style={[styles.holeScreen.sectionLabel, styles.holeScreen.sectionLabelInRow]}>Putting</Text>
                                            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Show help" testID="putting-info-button" onPress={() => setShowPuttingInfo(true)} style={{ padding: 4 }}>
                                                <MaterialIcons name="info-outline" size={20} color={colours.primary} />
                                            </TouchableOpacity>
                                        </View>
                                        <View style={styles.holeScreen.card}>
                                            <PhasePutting
                                                key={`putting-${currentHole}`}
                                                holePar={currentHoleData?.holePar ?? 4}
                                                userScore={currentHoleData?.scores.find(s => {
                                                    const player = players.find(p => p.Id === s.playerId);
                                                    return player && player.IsUser === 1;
                                                })?.score}
                                                deadlySinsValues={deadlySinsValues}
                                                puttingStats={puttingStats}
                                                puttingFirstPuttError={puttingFirstPuttError}
                                                puttingSecondPuttError={puttingSecondPuttError}
                                                puttingSecondPuttRequiredError={puttingSecondPuttRequiredError}
                                                showPuttingInfo={showPuttingInfo}
                                                onStatsChange={handlePuttingStatsChange}
                                                onPuttCountChange={handlePuttCountChange}
                                                onErrorChange={setPuttingSecondPuttError}
                                                onShowInfo={setShowPuttingInfo}
                                            />
                                        </View>

                                        <PhaseStats
                                            holeNumber={currentHole}
                                            holePar={currentHoleData?.holePar ?? 4}
                                            sins={deadlySinsValues}
                                            onSinsChange={handleDeadlySinsValuesChange}
                                            players={players}
                                            userScore={currentHoleData?.scores.find(s => {
                                                const player = players.find(p => p.Id === s.playerId);
                                                return player && player.IsUser === 1;
                                            })?.score}
                                            clubDistances={clubDistances}
                                            selectedOffTeeClub={selectedOffTeeClub}
                                            sinDetailsClubError={sinDetailsClubError}
                                            onOffTeeClubChange={setSelectedOffTeeClub}
                                            selectedPenaltyType={selectedPenaltyType}
                                            sinDetailsPenaltyError={sinDetailsPenaltyError}
                                            onPenaltyTypeChange={setSelectedPenaltyType}
                                            selectedBogeysClub={selectedBogeysClub}
                                            sinDetailsBogeysClubError={sinDetailsBogeysClubError}
                                            onBogeysClubChange={setSelectedBogeysClub}
                                            selectedDoubleChipReason={selectedDoubleChipReason}
                                            sinDetailsDoubleChipReasonError={sinDetailsDoubleChipReasonError}
                                            onDoubleChipReasonChange={setSelectedDoubleChipReason}
                                        />

                                    </>
                                )}

                                {(
                                    <>
                                        <Text style={styles.holeScreen.sectionLabel}>Notes</Text>
                                        <HoleNoteInput
                                            key={`note-${currentHole}`}
                                            note={currentNoteText}
                                            onNoteChange={setCurrentNoteText}
                                        />

                                    </>
                                )}
                            </Animated.View>

                            {(
                                <HoleNavigationControls
                                    currentHole={currentHole}
                                    startHole={roundStartHole}
                                    isLastHole={isLastHole}
                                    onPreviousHole={handlePreviousHole}
                                    onNextHole={handleNextHole}
                                    wind={wind}
                                />
                            )}

                            <BagSheet
                                visible={showBagSheet}
                                onClose={() => setShowBagSheet(false)}
                                clubDistances={bagClubs}
                                wedgeChart={bagWedges}
                                units={settings.units}
                            />
                            <EndRoundSheet
                                visible={showEndRoundConfirm}
                                holeNumber={currentHole}
                                holesTotal={HOLES_PER_ROUND}
                                onSave={handleConfirmEndRound}
                                onDiscard={handleDiscardRound}
                                onKeepPlaying={handleCancelEndRound}
                            />
                        </View>
                    </Animated.View>
                )}

                {roundSummary && displaySection('play-score') && (
                    <RoundSummary
                        summary={roundSummary}
                        onDone={handleSummaryDone}
                        onViewPerformance={handleViewPerformance}
                    />
                )}

            </ScrollView>

            <OnboardingOverlay
                visible={showOnboarding}
                onDismiss={handleDismissOnboarding}
                title="Play"
                steps={ONBOARDING_STEPS.play}
            />

            <AcknowledgeOverlay
                visible={showPuttingInfo}
                title="Putting stats"
                text={
                    "Choose how many putts you took. A 1-putt hole (holed from the first putt) needs no second putt. A chip-in holed from off the green counts as 0 putts.\n\n" +
                    "Choose 3+ if you took three or more putts. This also records the 3-putt sin.\n\n" +
                    "Distances start at 10 ft (first putt) and 3 ft (second putt). Change them with the wheel if they differ.\n\n" +
                    "Short and Long refer to whether your ball finished short of the hole or past it, not left or right. If marked Short, your second putt must be shorter than the first."
                }
                onDismiss={() => setShowPuttingInfo(false)}
                textAlign="left"
            />

            <AcknowledgeOverlay
                visible={showBadHoleReassurance}
                title="Tough hole!"
                text={reassuranceMessage}
                onDismiss={handleDismissBadHoleReassurance}
                buttonText="Move on"
                variant="reassurance"
            />
        </GestureHandlerRootView>
    );
}
