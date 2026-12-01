import { useState, useCallback } from 'react';
import { DeadlySinsValues } from '../service/DbService';
import { HOLES_PER_ROUND } from '../utils/holeOrder';
import type { PuttCount } from '../utils/puttingEntry';

export interface PuttingStats {
    firstPutt?: number;
    secondPutt?: number;
    secondIsLong: boolean;
    greenInRegulation: boolean;
    // True when the user set the green by hand, so it is not worked out from the score again
    girManual?: boolean;
    // The putt count chosen on the hole (0, 1, 2 or 3 for 3+)
    putts?: PuttCount;
}

const INITIAL_SINS: DeadlySinsValues = {
    threePutts: false,
    doubleBogeys: false,
    bogeysPar5: false,
    bogeysInside9Iron: false,
    doubleChips: false,
    troubleOffTee: false,
    penalties: false,
};

export function useHoleLifecycle() {
    const [currentHole, setCurrentHole] = useState(1);
    const [skipStatsFlow, setSkipStatsFlow] = useState(false);
    const [deadlySinsValues, setDeadlySinsValues] = useState<DeadlySinsValues>(INITIAL_SINS);
    const [puttingStats, setPuttingStats] = useState<PuttingStats | null>(null);
    const [puttingFirstPuttError, setPuttingFirstPuttError] = useState(false);
    const [puttingSecondPuttError, setPuttingSecondPuttError] = useState(false);
    const [puttingSecondPuttRequiredError, setPuttingSecondPuttRequiredError] = useState(false);
    const [selectedOffTeeClub, setSelectedOffTeeClub] = useState<string | undefined>(undefined);
    const [sinDetailsClubError, setSinDetailsClubError] = useState(false);
    const [selectedPenaltyType, setSelectedPenaltyType] = useState<string | undefined>(undefined);
    const [sinDetailsPenaltyError, setSinDetailsPenaltyError] = useState(false);
    const [selectedBogeysClub, setSelectedBogeysClub] = useState<string | undefined>(undefined);
    const [sinDetailsBogeysClubError, setSinDetailsBogeysClubError] = useState(false);
    const [selectedDoubleChipReason, setSelectedDoubleChipReason] = useState<string | undefined>(undefined);
    const [sinDetailsDoubleChipReasonError, setSinDetailsDoubleChipReasonError] = useState(false);
    const [showBadHoleReassurance, setShowBadHoleReassurance] = useState(false);
    const [reassuranceMessage, setReassuranceMessage] = useState('');

    const setCurrentHoleValue = useCallback((hole: number) => {
        setCurrentHole(Math.max(1, Math.min(HOLES_PER_ROUND, hole)));
    }, []);

    const advanceHole = useCallback(() => {
        setCurrentHole(prev => (prev < HOLES_PER_ROUND ? prev + 1 : HOLES_PER_ROUND));
    }, []);

    const goBackHole = useCallback(() => {
        setCurrentHole(prev => (prev > 1 ? prev - 1 : 1));
    }, []);

    const resetForNewHole = useCallback(() => {
        setDeadlySinsValues(INITIAL_SINS);
        setPuttingStats(null);
        setPuttingFirstPuttError(false);
        setPuttingSecondPuttError(false);
        setPuttingSecondPuttRequiredError(false);
        setSelectedOffTeeClub(undefined);
        setSinDetailsClubError(false);
        setSelectedPenaltyType(undefined);
        setSinDetailsPenaltyError(false);
        setSelectedBogeysClub(undefined);
        setSinDetailsBogeysClubError(false);
        setSelectedDoubleChipReason(undefined);
        setSinDetailsDoubleChipReasonError(false);
        setShowBadHoleReassurance(false);
    }, []);

    const validatePuttingStats = useCallback((stats: PuttingStats | null) => {
        let hasError = false;

        if (!stats || stats.firstPutt === undefined) {
            setPuttingFirstPuttError(true);
            hasError = true;
        } else {
            setPuttingFirstPuttError(false);
        }

        // A chip-in (first putt = 0) has no second putt, so a 3-putt cannot apply to it
        const isChipIn = stats?.firstPutt === 0;
        if (deadlySinsValues.threePutts && !isChipIn && (!stats || stats.secondPutt === undefined)) {
            setPuttingSecondPuttRequiredError(true);
            hasError = true;
        } else {
            setPuttingSecondPuttRequiredError(false);
        }

        return !hasError;
    }, [deadlySinsValues.threePutts]);

    const validateSinDetails = useCallback((clubDistances: any[], needsClub: boolean, needsPenalty: boolean, needsBogeysClub: boolean, needsDoubleChipReason: boolean) => {
        let blocked = false;

        if (needsClub && clubDistances.length > 0 && !selectedOffTeeClub) {
            setSinDetailsClubError(true);
            blocked = true;
        } else {
            setSinDetailsClubError(false);
        }

        if (needsPenalty && !selectedPenaltyType) {
            setSinDetailsPenaltyError(true);
            blocked = true;
        } else {
            setSinDetailsPenaltyError(false);
        }

        if (needsBogeysClub && clubDistances.length > 0 && !selectedBogeysClub) {
            setSinDetailsBogeysClubError(true);
            blocked = true;
        } else {
            setSinDetailsBogeysClubError(false);
        }

        if (needsDoubleChipReason && !selectedDoubleChipReason) {
            setSinDetailsDoubleChipReasonError(true);
            blocked = true;
        } else {
            setSinDetailsDoubleChipReasonError(false);
        }

        return !blocked;
    }, [selectedOffTeeClub, selectedPenaltyType, selectedBogeysClub, selectedDoubleChipReason]);

    const resetAll = useCallback(() => {
        setCurrentHole(1);
        setSkipStatsFlow(false);
        setDeadlySinsValues(INITIAL_SINS);
        setPuttingStats(null);
        setPuttingFirstPuttError(false);
        setPuttingSecondPuttError(false);
        setPuttingSecondPuttRequiredError(false);
        setSelectedOffTeeClub(undefined);
        setSinDetailsClubError(false);
        setSelectedPenaltyType(undefined);
        setSinDetailsPenaltyError(false);
        setSelectedBogeysClub(undefined);
        setSinDetailsBogeysClubError(false);
        setSelectedDoubleChipReason(undefined);
        setSinDetailsDoubleChipReasonError(false);
        setShowBadHoleReassurance(false);
        setReassuranceMessage('');
    }, []);

    return {
        currentHole,
        setCurrentHoleValue,
        skipStatsFlow,
        setSkipStatsFlow,
        deadlySinsValues,
        setDeadlySinsValues,
        puttingStats,
        setPuttingStats,
        puttingFirstPuttError,
        setPuttingFirstPuttError,
        puttingSecondPuttError,
        setPuttingSecondPuttError,
        puttingSecondPuttRequiredError,
        setPuttingSecondPuttRequiredError,
        selectedOffTeeClub,
        setSelectedOffTeeClub,
        sinDetailsClubError,
        setSinDetailsClubError,
        selectedPenaltyType,
        setSelectedPenaltyType,
        sinDetailsPenaltyError,
        setSinDetailsPenaltyError,
        selectedBogeysClub,
        setSelectedBogeysClub,
        sinDetailsBogeysClubError,
        setSinDetailsBogeysClubError,
        selectedDoubleChipReason,
        setSelectedDoubleChipReason,
        sinDetailsDoubleChipReasonError,
        setSinDetailsDoubleChipReasonError,
        showBadHoleReassurance,
        setShowBadHoleReassurance,
        reassuranceMessage,
        setReassuranceMessage,
        advanceHole,
        goBackHole,
        resetForNewHole,
        validatePuttingStats,
        validateSinDetails,
        resetAll,
    };
}
