import React, { memo } from 'react';
import { View } from 'react-native';
import PuttingStatsInput from './PuttingStatsInput';
import { DeadlySinsValues } from '../service/DbService';
import { PuttCount } from '../utils/puttingEntry';

interface Props {
    holePar: number;
    userScore?: number;
    deadlySinsValues: DeadlySinsValues;
    puttingStats: { firstPutt?: number; secondPutt?: number; secondIsLong: boolean; greenInRegulation: boolean; girManual?: boolean; putts?: PuttCount } | null;
    puttingFirstPuttError: boolean;
    puttingSecondPuttError: boolean;
    puttingSecondPuttRequiredError: boolean;
    showPuttingInfo: boolean;
    onStatsChange: (firstPutt: number | undefined, secondPutt: number | undefined, secondIsLong: boolean, greenInRegulation: boolean, girManual: boolean) => void;
    onPuttCountChange: (count: PuttCount) => void;
    onErrorChange: (hasError: boolean) => void;
    onShowInfo: (show: boolean) => void;
}

function PhasePutting({
    holePar,
    userScore,
    deadlySinsValues,
    puttingStats,
    puttingFirstPuttError,
    onStatsChange,
    onPuttCountChange,
    onErrorChange,
}: Props) {
    return (
        <View>
            <PuttingStatsInput
                holePar={holePar}
                userScore={userScore}
                threePuttSelected={deadlySinsValues.threePutts}
                onStatsChange={onStatsChange}
                onPuttCountChange={onPuttCountChange}
                initialFirstPutt={puttingStats?.firstPutt}
                initialSecondPutt={puttingStats?.secondPutt}
                initialSecondIsLong={puttingStats?.secondIsLong ?? false}
                initialPutts={puttingStats?.putts}
                initialGreen={puttingStats?.greenInRegulation}
                initialGirManual={puttingStats?.girManual}
                showFirstPuttError={puttingFirstPuttError}
                onSecondPuttErrorChange={onErrorChange}
            />
        </View>
    );
}

// Redrawn only when one of its props changes, so typing in the note does not redraw the putting entry
export default memo(PhasePutting);
