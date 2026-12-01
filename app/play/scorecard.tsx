import { useState, useEffect, useCallback, useMemo } from 'react';
import { Dimensions, FlatList, NativeScrollEvent, NativeSyntheticEvent, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useLocalSearchParams, useRouter } from 'expo-router';
import RoundScorecard from '../../components/RoundScorecard';
import Scorecard from '../../components/Scorecard';
import ScorecardActionButtons from '../../components/ScorecardActionButtons';
import DeleteRoundSheet from '../../components/DeleteRoundSheet';
import DeleteHoleSheet from '../../components/DeleteHoleSheet';
import { deleteLastHoleService } from '../../service/IncompleteRoundService';
import { HOLES_PER_ROUND, lastPlayedHole, sanitiseStartHole } from '../../utils/holeOrder';
import EditRoundSheet from '../../components/EditRoundSheet';
import EditHoleSheet from '../../components/EditHoleSheet';
import SinDetailsInput from '../../components/SinDetailsInput';
import RoundSummaryCard from '../../components/RoundSummaryCard';
import RoundScoreTable, { OtherPlayer } from '../../components/RoundScoreTable';
import { useAppToast } from '../../hooks/useAppToast';
import { saveScorecardEditsService } from '../../service/ScorecardEditService';
import { useScorecardEdit } from '../../hooks/useScorecardEdit';
import {
    getRoundScorecardService,
    getMultiplayerScorecardService,
    deleteRoundService,
    getHoleDeadlySinsService,
    getHolesWithSinsForRoundService,
    getAllRoundHistoryService,
    getRoundScoreBreakdownService,
    getClubDistancesService,
    getHoleSinDetailsService,
    getPuttingStatsService,
    MultiplayerRoundScorecard,
    RoundScorecard as RoundScorecardType,
    DeadlySinsValues,
    RoundScoreBreakdown,
    ClubDistance,
    RoundHoleScore,
} from '../../service/DbService';
import { useStyles } from '../../hooks/useStyles';
import { useThemeColours } from '../../context/ThemeContext';
import { formatLongDate } from '../../utils/drillHistory';
import { countHolePutts } from '../../utils/puttCount';
import type { PuttingEntryValue } from '../../components/PuttingEntry';
import type { PuttCount } from '../../utils/puttingEntry';
import { greenInRegulation, puttCountFor, statsForPutts } from '../../utils/puttingEntry';
import { useOrientation } from '../../hooks/useOrientation';

type ScorecardSaveResult = Awaited<ReturnType<typeof saveScorecardEditsService>>;

const INITIAL_SINS: DeadlySinsValues = {
    threePutts: false,
    doubleBogeys: false,
    bogeysPar5: false,
    bogeysInside9Iron: false,
    doubleChips: false,
    troubleOffTee: false,
    penalties: false,
};

// The swipe pager covers the most recent rounds only (keeps the dot row readable).
const MAX_PAGER_ROUNDS = 10;

const SIN_LABELS: { key: keyof DeadlySinsValues; label: string }[] = [
    { key: 'troubleOffTee', label: 'Trouble off tee' },
    { key: 'penalties', label: 'Penalty' },
    { key: 'threePutts', label: '3-putt' },
    { key: 'bogeysInside9Iron', label: 'Bogey inside 9-iron' },
    { key: 'doubleChips', label: 'Double chip' },
    { key: 'doubleBogeys', label: 'Double bogey' },
    { key: 'bogeysPar5', label: 'Bogey on a par 5' },
];

type ScorecardPageProps = {
    roundId: string;
    width: number;
    onEditingChange: (roundId: string, isEditing: boolean) => void;
};

// One full-width page: a single round's scorecard, with its own edit/delete state.
function ScorecardPage({ roundId, width, onEditingChange }: ScorecardPageProps) {
    const styles = useStyles();
    const colours = useThemeColours();
    const { landscapePadding } = useOrientation();
    const { showError, showResult, showInfo } = useAppToast();
    const router = useRouter();

    const [multiplayerScorecard, setMultiplayerScorecard] = useState<MultiplayerRoundScorecard | null>(null);
    const [scorecard, setScorecard] = useState<RoundScorecardType | null>(null);
    const [sinHoles, setSinHoles] = useState<Set<number>>(new Set());
    const [scoreBreakdown, setScoreBreakdown] = useState<RoundScoreBreakdown | null>(null);
    const [clubDistances, setClubDistances] = useState<ClubDistance[]>([]);
    // The date picked in the edit round sheet; null until the user picks one, so an untouched date is never saved
    const [editedDate, setEditedDate] = useState<Date | null>(null);
    // The last hole of an unfinished round, waiting for confirmation before it is deleted
    const [deleteHoleTarget, setDeleteHoleTarget] = useState<{ holeNumber: number; deletesRound: boolean } | null>(null);

    const edit = useScorecardEdit();

    const loadData = useCallback(() => {
        const mp = getMultiplayerScorecardService(Number(roundId));
        setMultiplayerScorecard(mp);
        const sc = mp ? null : getRoundScorecardService(Number(roundId));
        setScorecard(sc);
        setSinHoles(getHolesWithSinsForRoundService(Number(roundId)));
        setScoreBreakdown(getRoundScoreBreakdownService(Number(roundId)));
        setClubDistances(getClubDistancesService());
        return mp;
    }, [roundId]);

    // Loads the round from SQLite; runs on mount and whenever the round changes.
    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        loadData();
    }, [loadData]);

    // Report edit state up so the pager can lock horizontal swiping. Called from the
    // edit/cancel/save handlers (user actions) rather than an effect, so it never fires
    // on mount (which would schedule a pager state update outside test act() blocks).
    const setEditing = (editing: boolean) => {
        edit.setIsEditing(editing);
        onEditingChange(roundId, editing);
    };

    const handleEdit = () => {
        if (multiplayerScorecard) {
            edit.setEditedScores([...multiplayerScorecard.holeScores.map(s => ({ ...s }))]);
            setEditing(true);
            edit.setSelectedScore(null);
        }
    };

    const handleCancelEdit = () => {
        edit.resetEditState();
        setEditedDate(null);
        setEditing(false);
    };

    const handleScoreSelect = (holeNumber: number, playerId: number) => {
        edit.setSelectedScore({ holeNumber, playerId });
        const isUserPlayer = multiplayerScorecard?.players.find(p => p.Id === playerId)?.IsUser === 1;
        const isScoreOnlyRound = multiplayerScorecard?.round.IsScoreOnly === 1;
        if (isUserPlayer && !isScoreOnlyRound) {
            const existing = getHoleDeadlySinsService(Number(roundId), holeNumber);
            edit.setEditedSins(existing ?? INITIAL_SINS);
            edit.setSinsHoleNumber(holeNumber);
            const existingDetails = getHoleSinDetailsService(Number(roundId), holeNumber);
            edit.setSelectedOffTeeClub(existingDetails?.TroubleOffTeeClub);
            edit.setSelectedPenaltyType(existingDetails?.PenaltyType);
            edit.setSelectedBogeysClub(existingDetails?.BogeysInside9IronClub);
            edit.setSelectedDoubleChipReason(existingDetails?.DoubleChipsReason);
            edit.setHadPriorSinDetails(!!existingDetails);
            edit.setSinDetailsClubError(false);
            edit.setSinDetailsPenaltyError(false);
            edit.setSinDetailsBogeysClubError(false);
            edit.setSinDetailsDoubleChipReasonError(false);
            const existingPuttingStats = getPuttingStatsService(Number(roundId), holeNumber);
            edit.setPuttingStats(existingPuttingStats ? {
                firstPutt: existingPuttingStats.FirstPuttDistance,
                secondPutt: existingPuttingStats.SecondPuttDistance || undefined,
                secondIsLong: !!existingPuttingStats.SecondPuttIsLong,
                greenInRegulation: !!existingPuttingStats.GreenInRegulation,
                girManual: !!existingPuttingStats.GirManual,
                putts: (existingPuttingStats.PuttCount ?? undefined) as PuttCount | undefined,
            } : null);
            edit.setHadPriorPuttingStats(!!existingPuttingStats);
        } else {
            edit.clearHoleEdits();
        }
    };


    // Reveal which deadly sin(s) were logged on a hole when its dot is tapped.
    const handleSinPress = (holeNumber: number) => {
        const sins = getHoleDeadlySinsService(Number(roundId), holeNumber);
        const names = sins ? SIN_LABELS.filter(({ key }) => sins[key]).map(({ label }) => label) : [];
        showInfo(names.length > 0
            ? `Hole ${holeNumber}: ${names.join(', ')}`
            : `Hole ${holeNumber}: deadly sin logged`);
    };

    const handleParChange = (holePar: number) => {
        const selected = edit.selectedScore;
        if (!selected) return;
        edit.setEditedScores(prev =>
            prev.map(s =>
                s.HoleNumber === selected.holeNumber ? { ...s, HolePar: holePar } : s
            )
        );
    };

    const handleIncrement = () => {
        const selected = edit.selectedScore;
        if (!selected) return;
        edit.setEditedScores(prev =>
            prev.map(s =>
                s.HoleNumber === selected.holeNumber && s.RoundPlayerId === selected.playerId
                    ? { ...s, Score: s.Score + 1 }
                    : s
            )
        );
    };

    const handleDecrement = () => {
        const selected = edit.selectedScore;
        if (!selected) return;
        edit.setEditedScores(prev =>
            prev.map(s =>
                s.HoleNumber === selected.holeNumber && s.RoundPlayerId === selected.playerId
                    ? { ...s, Score: Math.max(1, s.Score - 1) }
                    : s
            )
        );
    };

    // Sin details are required only when the sin is logged. A club is only required if the user has clubs listed,
    // because without a bag there is nothing to choose from. False blocks the hole save until they are filled in.
    const holeSinDetailsAreValid = (): boolean => {
        if (edit.sinsHoleNumber === null || edit.editedSins === null) return true;
        const needsClub = edit.editedSins.troubleOffTee && clubDistances.length > 0;
        const needsPenalty = edit.editedSins.penalties;
        const needsBogeysClub = edit.editedSins.bogeysInside9Iron && clubDistances.length > 0;
        const needsDoubleChipReason = edit.editedSins.doubleChips;
        return edit.validateSinDetails(clubDistances, needsClub, needsPenalty, needsBogeysClub, needsDoubleChipReason);
    };

    // Writes the score changes, the hole open in the sheet (sins and putts) and, when given, the round's date
    // The stored green in regulation follows the score as it is at save time
    const puttingStatsForSave = () => {
        const stats = edit.puttingStats;
        if (!stats || !multiplayerScorecard) return stats ?? null;
        // A green the user set by hand is saved as it is
        if (stats.girManual) return stats;
        const userId = multiplayerScorecard.players.find(p => p.IsUser === 1)?.Id;
        const userHole = edit.editedScores.find(h => h.RoundPlayerId === userId && h.HoleNumber === edit.sinsHoleNumber);
        if (!userHole) return stats;
        const putts = puttCountFor({ firstPutt: stats.firstPutt, secondPutt: stats.secondPutt, threePutts: edit.editedSins?.threePutts ?? false });
        return { ...stats, greenInRegulation: greenInRegulation({ putts, score: userHole.Score, par: userHole.HolePar }) };
    };

    const persistEdits = async (newStartTime: Date | null): Promise<ScorecardSaveResult> => {
        if (!multiplayerScorecard) return 'failed';
        return saveScorecardEditsService({
            roundId: Number(roundId),
            original: multiplayerScorecard.holeScores,
            edited: edit.editedScores,
            hole: {
                holeNumber: edit.sinsHoleNumber,
                sins: edit.editedSins,
                sinDetails: {
                    troubleOffTeeClub: edit.selectedOffTeeClub,
                    penaltyType: edit.selectedPenaltyType,
                    bogeysInside9IronClub: edit.selectedBogeysClub,
                    doubleChipsReason: edit.selectedDoubleChipReason,
                },
                hadPriorSinDetails: edit.hadPriorSinDetails,
                puttingStats: puttingStatsForSave(),
            },
            newStartTime,
        });
    };

    // Shows the outcome of a save; true only when it succeeded
    const reportSaveResult = (result: ScorecardSaveResult): boolean => {
        if (result === 'missing-first-putt') {
            showError('Enter the first putt distance');
            return false;
        }
        showResult(result === 'saved', 'Scorecard updated', 'Failed to update scorecard');
        return result === 'saved';
    };

    // Save on a hole: writes that hole only, then returns to the hole list. A failed save stays on the hole.
    const handleSaveHole = async () => {
        if (!holeSinDetailsAreValid()) return;
        const result = await persistEdits(null);
        if (!reportSaveResult(result)) return;

        // The list now shows what was saved, so the edit session is re-based on the database
        const fresh = loadData();
        edit.setEditedScores((fresh?.holeScores ?? []).map(s => ({ ...s })));
        edit.clearHoleEdits();
        edit.setSelectedScore(null);
    };

    // Back on a hole discards that hole's unsaved changes and returns to the hole list
    const handleBackFromHole = () => {
        const holeNumber = edit.selectedScore?.holeNumber;
        if (holeNumber !== undefined && multiplayerScorecard) {
            edit.setEditedScores(prev =>
                prev.map(row => {
                    if (row.HoleNumber !== holeNumber) return row;
                    const saved = multiplayerScorecard.holeScores.find(s => s.Id === row.Id);
                    return saved ? { ...saved } : row;
                })
            );
        }
        edit.clearHoleEdits();
        edit.setSelectedScore(null);
    };

    // Save on the round sheet: saves the date and exits editing
    const handleSaveRound = async () => {
        const result = await persistEdits(editedDate);
        if (!reportSaveResult(result)) return;

        setEditedDate(null);
        loadData();
        edit.resetEditState();
        setEditing(false);
    };

    // Any round short of a full eighteen holes can lose its last hole, whether or not it was ended early
    const holesInRound = new Set(multiplayerScorecard?.holeScores.map(h => h.HoleNumber) ?? []).size;
    const canDeleteLastHole = holesInRound > 0 && holesInRound < HOLES_PER_ROUND;

    // Only the last hole in play order can be deleted, so the round keeps a continuous run of holes
    const handleDeleteLastHolePress = () => {
        if (!multiplayerScorecard) return;
        const holesPlayed = new Set(multiplayerScorecard.holeScores.map(h => h.HoleNumber)).size;
        const holeNumber = lastPlayedHole(sanitiseStartHole(multiplayerScorecard.round.StartHole), holesPlayed);
        if (holeNumber === null) return;
        setDeleteHoleTarget({ holeNumber, deletesRound: holesPlayed === 1 });
    };

    const handleConfirmDeleteLastHole = async () => {
        if (!deleteHoleTarget) return;
        const { holeNumber } = deleteHoleTarget;
        const result = await deleteLastHoleService(Number(roundId), holeNumber);
        setDeleteHoleTarget(null);
        if (result === 'failed') {
            showError('Could not delete hole');
        } else if (result === 'round-deleted') {
            showResult(true, 'Round deleted', '');
            router.back();
        } else {
            showResult(true, `Hole ${holeNumber} deleted`, '');
            edit.resetEditState();
            setEditing(false);
            loadData();
        }
    };

    const handleDelete = () => {
        edit.setShowDeleteConfirm(true);
    };

    const handleConfirmDelete = async () => {
        const success = await deleteRoundService(Number(roundId));
        showResult(success, 'Round deleted', 'Failed to delete round');
        if (success) {
            router.back();
        } else {
            edit.setShowDeleteConfirm(false);
        }
    };

    const handleCancelDelete = () => {
        edit.setShowDeleteConfirm(false);
    };

    const round = multiplayerScorecard?.round || scorecard?.round;
    const courseName = round?.CourseName;
    const roundDate = round ? formatLongDate(round.StartTime || round.Created_At) : null;
    // The picker starts on the round's own date; once the user picks one, that date is what the row shows
    const roundStartDate = round?.StartTime ? new Date(round.StartTime) : new Date();
    const shownRoundDate = editedDate ?? roundStartDate;
    const editRoundDateLabel = editedDate ? (formatLongDate(editedDate.toISOString()) ?? '') : (roundDate ?? '');
    // Rounds cannot be dated after today, so the picker stops at the end of today
    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);

    const userPlayerId = multiplayerScorecard?.players.find(p => p.IsUser === 1)?.Id;

    const showStats = !round?.IsScoreOnly;
    // Each hole's sin and putting counts are read from the database only when the edit starts or the round changes,
    // not on every render, so moving the screen or tapping a control does not repeat those reads
    const editRoundHoles = useMemo(() => editedHolesWithCounts(edit.editedScores, userPlayerId, showStats, Number(roundId)), [edit.editedScores, userPlayerId, showStats, roundId]);

    if (!multiplayerScorecard && !scorecard) {
        return (
            <View testID={`scorecard-page-${roundId}`} style={{ width }}>
                <View style={styles.headerContainer}>
                    <Text style={[styles.headerText, styles.marginTop]}>Round not found</Text>
                </View>
            </View>
        );
    }

    const displayScores = edit.isEditing ? edit.editedScores : multiplayerScorecard?.holeScores || [];

    // Two-step editing: the round sheet lists the user's holes; a hole opens its own sheet
    const editUserHoles = edit.editedScores
        .filter(h => h.RoundPlayerId === userPlayerId)
        .sort((a, b) => a.HoleNumber - b.HoleNumber);
    const editRoundTotal = editUserHoles.reduce((sum, h) => sum + h.Score, 0);
    const selectedEditHole = edit.selectedScore ? editUserHoles.find(h => h.HoleNumber === edit.selectedScore?.holeNumber) : undefined;
    // The other players' strokes on the hole open, in the order of the round's players
    const editOtherPlayers = selectedEditHole
        ? (multiplayerScorecard?.players ?? [])
            .filter(p => p.IsUser !== 1)
            .flatMap(p => {
                const row = edit.editedScores.find(h => h.HoleNumber === selectedEditHole.HoleNumber && h.RoundPlayerId === p.Id);
                return row ? [{ id: p.Id, name: p.PlayerName, strokes: row.Score }] : [];
            })
        : [];

    // Steps one player's strokes on a hole; used for the other players' rows on the hole sheet
    const stepStrokes = (holeNumber: number, playerId: number, delta: number) => {
        edit.setEditedScores(prev =>
            prev.map(s =>
                s.HoleNumber === holeNumber && s.RoundPlayerId === playerId
                    ? { ...s, Score: Math.max(1, s.Score + delta) }
                    : s
            )
        );
    };

    const handleSelectEditHole = (holeNumber: number) => {
        if (userPlayerId !== undefined) handleScoreSelect(holeNumber, userPlayerId);
    };

    const handleStrokesStep = (delta: number) => {
        if (delta > 0) handleIncrement(); else handleDecrement();
    };

    // The putting section: the count and distances are stored, and 3+ putts turns the 3-putt sin on (below 3, off)
    const handlePuttingEntryChange = (value: PuttingEntryValue) => {
        const stats = statsForPutts(value);
        edit.setPuttingStats({
            firstPutt: stats.firstPutt,
            secondPutt: stats.secondPutt,
            secondIsLong: stats.secondIsLong,
            greenInRegulation: edit.puttingStats?.greenInRegulation ?? false,
            girManual: edit.puttingStats?.girManual ?? false,
            putts: value.putts,
        });
        edit.setEditedSins({ ...(edit.editedSins ?? INITIAL_SINS), threePutts: value.putts >= 3 });
    };

    // The green switch: once the user changes it, the value is kept as set rather than worked out from the score
    const handleGreenChange = (greenInRegulation: boolean) => {
        if (!edit.puttingStats) return;
        edit.setPuttingStats({ ...edit.puttingStats, greenInRegulation, girManual: true });
    };

    const handleSinToggle = (key: keyof DeadlySinsValues, value: boolean) => {
        edit.setEditedSins({ ...(edit.editedSins ?? INITIAL_SINS), [key]: value });
    };

    // The signed-in player's holes, for the summary card and score table
    const userHoles = (multiplayerScorecard?.holeScores ?? [])
        .filter(h => h.RoundPlayerId === userPlayerId)
        .sort((a, b) => a.HoleNumber - b.HoleNumber)
        .map(h => ({ holeNumber: h.HoleNumber, par: h.HolePar, score: h.Score }));
    // Everyone else in the round, with their score per hole, shown under "You" in the tables
    const otherPlayers: OtherPlayer[] = (multiplayerScorecard?.players ?? [])
        .filter(p => p.IsUser !== 1)
        .map(p => ({
            id: p.Id,
            name: p.PlayerName,
            scores: Object.fromEntries(
                (multiplayerScorecard?.holeScores ?? [])
                    .filter(h => h.RoundPlayerId === p.Id)
                    .map(h => [h.HoleNumber, h.Score])
            ),
        }));
    const showSummary = !edit.isEditing && userHoles.length > 0;
    const summaryStats = scoreBreakdown ?? { putts: 0, threePutts: 0, penalties: 0, upAndDown: '-', greensInRegulation: 0, holesWithPutting: 0 };

    return (
        <View testID={`scorecard-page-${roundId}`} style={{ width }}>
            <ScrollView style={styles.scrollContainer} contentContainerStyle={[styles.scrollContentContainer, landscapePadding, { flexGrow: 1, paddingBottom: 24 }]}>
                {!edit.isEditing && (
                    <View testID="scorecard-title-row" style={[styles.headerContainer, { flexDirection: 'row', alignItems: 'center', columnGap: 12 }]}>
                        <TouchableOpacity
                            testID="scorecard-back-button"
                            accessibilityRole="button"
                            accessibilityLabel="Back"
                            onPress={() => router.back()}
                            style={styles.pageHeader.circleButton}
                        >
                            <MaterialIcons name="chevron-left" size={28} color={colours.black} />
                        </TouchableOpacity>
                        <View style={{ flex: 1 }}>
                            {courseName ? (
                                <Text testID="scorecard-course-name" style={[styles.subHeaderText, { padding: 0, textAlign: 'center' }]}>
                                    {courseName}
                                </Text>
                            ) : null}
                            {roundDate ? (
                                <Text testID="scorecard-date" style={[styles.smallText, { textAlign: 'center' }]}>{roundDate}</Text>
                            ) : null}
                        </View>
                        {multiplayerScorecard && !edit.isEditing && !edit.showDeleteConfirm ? (
                            <TouchableOpacity
                                testID="edit-scorecard-button"
                                accessibilityRole="button"
                                onPress={handleEdit}
                                style={styles.pageHeader.editPill}
                            >
                                <Text style={styles.pageHeader.editPillText}>Edit</Text>
                            </TouchableOpacity>
                        ) : null}
                    </View>
                )}
                {multiplayerScorecard && (
                    <>
                        {edit.isEditing ? (
                            <>
                                {selectedEditHole ? (
                                    <>
                                        <EditHoleSheet
                                            holeNumber={selectedEditHole.HoleNumber}
                                            par={selectedEditHole.HolePar}
                                            strokes={selectedEditHole.Score}
                                            putting={{
                                                greenInRegulation: edit.puttingStats?.greenInRegulation ?? false,
                                                girManual: edit.puttingStats?.girManual ?? false,
                                                putts: edit.puttingStats?.putts ?? puttCountFor({ firstPutt: edit.puttingStats?.firstPutt, secondPutt: edit.puttingStats?.secondPutt, threePutts: edit.editedSins?.threePutts ?? false }),
                                                firstPutt: edit.puttingStats?.firstPutt,
                                                secondPutt: edit.puttingStats?.secondPutt,
                                                secondIsLong: edit.puttingStats?.secondIsLong ?? false,
                                            }}
                                            sins={edit.editedSins ?? INITIAL_SINS}
                                            otherPlayers={editOtherPlayers}
                                            onOtherStrokesChange={(playerId, delta) => stepStrokes(selectedEditHole.HoleNumber, playerId, delta)}
                                            onBack={handleBackFromHole}
                                            onSave={handleSaveHole}
                                            onParChange={handleParChange}
                                            onStrokesChange={handleStrokesStep}
                                            onPuttingChange={handlePuttingEntryChange}
                                            onGreenChange={handleGreenChange}
                                            onSinChange={handleSinToggle}
                                            showStats={showStats}
                                             renderFollowUp={(key) => {
                                                 if (key === 'threePutts') return null;
                                                 return (
                                                     <SinDetailsInput
                                                         sins={edit.editedSins ?? INITIAL_SINS}
                                                         only={key}
                                                         clubs={clubDistances}
                                                         selectedOffTeeClub={edit.selectedOffTeeClub}
                                                         onOffTeeClubChange={edit.setSelectedOffTeeClub}
                                                         showOffTeeClubError={edit.sinDetailsClubError}
                                                         selectedPenaltyType={edit.selectedPenaltyType}
                                                         onPenaltyTypeChange={edit.setSelectedPenaltyType}
                                                         showPenaltyTypeError={edit.sinDetailsPenaltyError}
                                                         selectedBogeysClub={edit.selectedBogeysClub}
                                                         onBogeysClubChange={edit.setSelectedBogeysClub}
                                                         showBogeysClubError={edit.sinDetailsBogeysClubError}
                                                         selectedDoubleChipReason={edit.selectedDoubleChipReason}
                                                         onDoubleChipReasonChange={edit.setSelectedDoubleChipReason}
                                                         showDoubleChipReasonError={edit.sinDetailsDoubleChipReasonError}
                                                     />
                                                 );
                                             }}
                                        />
                                    </>
                                ) : (
                                    <EditRoundSheet
                                        courseName={courseName ?? 'Round'}
                                        dateLabel={editRoundDateLabel}
                                        dateValue={shownRoundDate}
                                        onDateChange={setEditedDate}
                                        maximumDate={endOfToday}
                                        holes={editRoundHoles}
                                        total={editRoundTotal}
                                        onHolePress={handleSelectEditHole}
                                        onCancel={handleCancelEdit}
                                        onSave={handleSaveRound}
                                        onDeleteLastHole={canDeleteLastHole ? handleDeleteLastHolePress : undefined}
                                    />
                                )}
                            </>
                        ) : showSummary ? (
                            <>
                                <RoundSummaryCard
                                    holesPlayed={userHoles.length}
                                    totalScore={userHoles.reduce((sum, h) => sum + h.score, 0)}
                                    totalPar={userHoles.reduce((sum, h) => sum + h.par, 0)}
                                    putts={summaryStats.putts}
                                    threePutts={summaryStats.threePutts}
                                    penalties={summaryStats.penalties}
                                    upAndDown={summaryStats.upAndDown}
                                    greensInRegulation={summaryStats.greensInRegulation}
                                    holesWithPutting={summaryStats.holesWithPutting}
                                    showStats={!round?.IsScoreOnly}
                                />
                                <RoundScoreTable holes={userHoles} sinHoles={sinHoles} onSinPress={handleSinPress} otherPlayers={otherPlayers} />
                            </>
                        ) : (
                            <Scorecard
                                players={multiplayerScorecard.players}
                                holeScores={displayScores}
                                editable={false}
                                selectedScore={null}
                                onScoreSelect={handleScoreSelect}
                                sinHoles={sinHoles}
                                onSinPress={handleSinPress}
                                scoreBreakdown={round?.IsScoreOnly ? undefined : (scoreBreakdown ?? undefined)}
                            />
                        )}

                        <DeleteHoleSheet
                            visible={deleteHoleTarget !== null}
                            holeNumber={deleteHoleTarget?.holeNumber ?? 0}
                            deletesRound={deleteHoleTarget?.deletesRound ?? false}
                            onConfirm={handleConfirmDeleteLastHole}
                            onCancel={() => setDeleteHoleTarget(null)}
                        />
                        <DeleteRoundSheet
                            visible={edit.showDeleteConfirm}
                            onConfirm={handleConfirmDelete}
                            onCancel={handleCancelDelete}
                        />
                        <ScorecardActionButtons
                            isEditing={edit.isEditing}
                            onDelete={handleDelete}
                        />
                    </>
                )}
                {scorecard && (
                    <RoundScorecard
                        totalScore={scorecard.round.TotalScore}
                        holes={scorecard.holes}
                    />
                )}
            </ScrollView>
        </View>
    );
}

// Per-hole rows for the round sheet: the user's holes with their score, putts and sin count
const editedHolesWithCounts = (
    editedScores: RoundHoleScore[],
    userPlayerId: number | undefined,
    showStats: boolean,
    roundId: number,
) => editedScores
    .filter(h => h.RoundPlayerId === userPlayerId)
    .sort((a, b) => a.HoleNumber - b.HoleNumber)
    .map(h => {
        if (!showStats) return { holeNumber: h.HoleNumber, par: h.HolePar, score: h.Score, putts: 0, sins: 0 };
        const sinsForHole = getHoleDeadlySinsService(roundId, h.HoleNumber);
        const puttingForHole = getPuttingStatsService(roundId, h.HoleNumber);
        const sinCount = sinsForHole ? SIN_LABELS.filter(({ key }) => sinsForHole[key]).length : 0;
        const puttCount = countHolePutts(puttingForHole, Boolean(sinsForHole?.threePutts));
        return { holeNumber: h.HoleNumber, par: h.HolePar, score: h.Score, putts: puttCount, sins: sinCount };
    });

export default function ScorecardScreen() {
    const styles = useStyles();
    const { roundId } = useLocalSearchParams<{ roundId: string }>();
    const width = Dimensions.get('window').width;

    // Page across only the most recent rounds (history is newest-first). Older rounds
    // are rarely revisited, so tapping one from the history list opens it on its own.
    // Read once per round opened, not on every swipe (each swipe re-renders this screen).
    // The pager only needs each round's Id; a round opened from outside the recent list gets a placeholder.
    const { rounds, initialIndex } = useMemo(() => {
        const history = (getAllRoundHistoryService(MAX_PAGER_ROUNDS) ?? []).slice(0, MAX_PAGER_ROUNDS);
        const foundIndex = history.findIndex(r => String(r.Id) === roundId);
        const pagerRounds: { Id: number }[] = foundIndex >= 0 ? history : [{ Id: Number(roundId) }];
        return { rounds: pagerRounds, initialIndex: foundIndex >= 0 ? foundIndex : 0 };
    }, [roundId]);
    const [activeIndex, setActiveIndex] = useState(initialIndex);
    const [editingIds, setEditingIds] = useState<Set<string>>(() => new Set());

    const handleEditingChange = useCallback((id: string, isEditing: boolean) => {
        setEditingIds(prev => {
            if (isEditing === prev.has(id)) return prev;
            const next = new Set(prev);
            if (isEditing) next.add(id); else next.delete(id);
            return next;
        });
    }, []);

    const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
        const index = Math.round(e.nativeEvent.contentOffset.x / width);
        if (index !== activeIndex) setActiveIndex(index);
    };

    return (
        <GestureHandlerRootView style={styles.scrollContainer}>
            <FlatList<{ Id: number }>
                testID="scorecard-pager"
                style={styles.flexOne}
                data={rounds}
                keyExtractor={(r) => String(r.Id)}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                scrollEnabled={editingIds.size === 0}
                initialScrollIndex={initialIndex > 0 ? initialIndex : undefined}
                getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
                initialNumToRender={1}
                maxToRenderPerBatch={2}
                windowSize={3}
                onMomentumScrollEnd={onScroll}
                renderItem={({ item }) => (
                    <ScorecardPage roundId={String(item.Id)} width={width} onEditingChange={handleEditingChange} />
                )}
            />
            {rounds.length > 1 && (
                <View style={styles.pagerDotRow}>
                    {rounds.map((r, i) => (
                        <View
                            key={String(r.Id)}
                            testID={`scorecard-indicator-${i}`}
                            style={[styles.pagerDot, i === activeIndex && styles.pagerDotActive]}
                        />
                    ))}
                </View>
            )}
        </GestureHandlerRootView>
    );
}
