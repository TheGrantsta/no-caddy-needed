import React from 'react';
import { Text, View } from 'react-native';
import { useStyles } from '@/hooks/useStyles';
import { useThemeColours } from '@/context/ThemeContext';

type Props = {
    holesPlayed: number;
    totalScore: number;
    totalPar: number;
    // Null when the round did not record putting (for example a score-only round)
    putts: number | null;
    threePutts: number;
    penalties: number;
    // Up-and-down rate for the round, shown as a stat tile
    upAndDown?: string;
    // Greens in regulation out of the holes with putting data, shown as a stat tile
    greensInRegulation?: number;
    holesWithPutting?: number;
    // Score-only rounds record no stats, so the tiles are hidden
    showStats?: boolean;
};

// Saved round headline: the score against par, then putts, three-putts and penalties as tiles
export default function RoundSummaryCard({ holesPlayed, totalScore, totalPar, putts, threePutts, penalties, upAndDown, greensInRegulation = 0, holesWithPutting = 0, showStats = true }: Props) {
    const styles = useStyles();
    const colours = useThemeColours();
    const s = styles.roundDetail;
    const difference = totalScore - totalPar;
    const toPar = difference === 0 ? 'Even par' : difference > 0 ? `+${difference}` : `-${Math.abs(difference)}`;

    // Related stats share a tile: putts with the 3-putts count, and up & down with the greens in regulation
    const greens = holesWithPutting > 0 ? `${greensInRegulation} of ${holesWithPutting}` : '-';
    const tiles = [
        { key: 'putts', label: 'Putts', value: putts ?? '–', detail: `3-putts ${threePutts}` },
        { key: 'up-down', label: 'Up & down', value: upAndDown ?? '-', detail: `GIR ${greens}` },
    ];

    return (
        <View testID="round-summary-card" style={s.summaryCard}>
            <Text style={s.summaryMeta}>{`You · ${holesPlayed} holes`}</Text>
            <View style={s.scoreRow}>
                <Text testID="round-summary-score" style={s.scoreText}>{String(totalScore)}</Text>
                <Text style={[s.toParText, difference < 0 && { color: colours.red }]}>{toPar}</Text>
            </View>
            {showStats && <Text testID="round-summary-penalties" style={s.tileLabel}>{`Penalties ${penalties}`}</Text>}
            {showStats && (
                <View testID="round-summary-tile-row" style={s.tileRow}>
                    {tiles.map(tile => (
                        <View key={tile.key} testID={`round-summary-tile-${tile.key}`} style={s.tile}>
                            <Text style={s.tileLabel}>{tile.label}</Text>
                            <Text style={s.tileValue}>{String(tile.value)}</Text>
                            <Text style={s.tileLabel}>{tile.detail}</Text>
                        </View>
                    ))}
                </View>
            )}
        </View>
    );
}
