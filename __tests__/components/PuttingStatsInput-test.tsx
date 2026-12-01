import React from 'react';
import { StyleSheet } from 'react-native';
import { fireEvent, render } from '@testing-library/react-native';
import PuttingStatsInput from '../../components/PuttingStatsInput';
import styles from '../../assets/styles';

jest.mock('@/hooks/useStyles', () => ({
    useStyles: () => require('../../assets/styles').default,
}));

jest.mock('@/context/ThemeContext', () => ({
    useThemeColours: () => require('../../assets/colours').default,
}));

const baseProps = {
    holePar: 4,
    threePuttSelected: false,
    onStatsChange: jest.fn(),
};

describe('PuttingStatsInput', () => {
    beforeEach(() => jest.clearAllMocks());

    describe('restoring a saved hole', () => {
        const ACTIVE_OPTION = StyleSheet.flatten(styles.holeScreen.segmentOptionActive);

        it('shouldSelectThreePlusWhenTheSavedCountIsThreeEvenIfTheDistancesWouldSayTwo', () => {
            const { getByTestId } = render(
                <PuttingStatsInput {...baseProps} initialFirstPutt={5} initialSecondPutt={2} initialPutts={3} />,
            );

            expect(StyleSheet.flatten(getByTestId('putts-option-3').props.style)).toEqual(expect.objectContaining(ACTIVE_OPTION));
        });

        it('shouldDeriveTheCountFromTheDistancesWhenNoSavedCountIsGiven', () => {
            const { getByTestId } = render(
                <PuttingStatsInput {...baseProps} initialFirstPutt={5} initialSecondPutt={2} />,
            );

            expect(StyleSheet.flatten(getByTestId('putts-option-2').props.style)).toEqual(expect.objectContaining(ACTIVE_OPTION));
        });
    });

    describe('choosing putts', () => {
        it('shouldEmitTwoPuttsWithTheDefaultDistances', () => {
            const onStatsChange = jest.fn();
            const { getByTestId } = render(<PuttingStatsInput {...baseProps} onStatsChange={onStatsChange} />);

            fireEvent.press(getByTestId('putts-option-2'));

            expect(onStatsChange).toHaveBeenLastCalledWith(10, 3, false, false, false);
        });

        it('shouldEmitAChipInAsZeroFirstAndSecondPutt', () => {
            const onStatsChange = jest.fn();
            const { getByTestId } = render(<PuttingStatsInput {...baseProps} onStatsChange={onStatsChange} />);

            fireEvent.press(getByTestId('putts-option-0'));

            expect(onStatsChange).toHaveBeenLastCalledWith(0, 0, false, false, false);
        });

        it('shouldEmitOnePuttWithZeroSecondPutt', () => {
            const onStatsChange = jest.fn();
            const { getByTestId } = render(<PuttingStatsInput {...baseProps} onStatsChange={onStatsChange} />);

            fireEvent.press(getByTestId('putts-option-1'));

            expect(onStatsChange).toHaveBeenLastCalledWith(10, 0, false, false, false);
        });

        it('shouldReportThreePuttsSoTheThreePuttSinCanBeSet', () => {
            const onPuttCountChange = jest.fn();
            const { getByTestId } = render(<PuttingStatsInput {...baseProps} onPuttCountChange={onPuttCountChange} />);

            fireEvent.press(getByTestId('putts-option-3'));

            expect(onPuttCountChange).toHaveBeenLastCalledWith(3);
        });

        it('shouldReportTheCountWhenItGoesBackBelowThree', () => {
            const onPuttCountChange = jest.fn();
            const { getByTestId } = render(<PuttingStatsInput {...baseProps} onPuttCountChange={onPuttCountChange} />);

            fireEvent.press(getByTestId('putts-option-3'));
            fireEvent.press(getByTestId('putts-option-2'));

            expect(onPuttCountChange).toHaveBeenLastCalledWith(2);
        });
    });

    describe('green in regulation', () => {
        it('shouldBeWorkedOutFromTheScoreParAndPutts', () => {
            const onStatsChange = jest.fn();
            const { getByTestId } = render(<PuttingStatsInput {...baseProps} userScore={4} onStatsChange={onStatsChange} />);

            fireEvent.press(getByTestId('putts-option-2'));

            expect(onStatsChange).toHaveBeenLastCalledWith(10, 3, false, true, false);
        });

        it('shouldBeFalseWhenTheScoreIsOverParWithTwoPutts', () => {
            const onStatsChange = jest.fn();
            const { getByTestId } = render(<PuttingStatsInput {...baseProps} userScore={5} onStatsChange={onStatsChange} />);

            fireEvent.press(getByTestId('putts-option-2'));

            expect(onStatsChange).toHaveBeenLastCalledWith(10, 3, false, false, false);
        });

        it('shouldUpdateWhenTheScoreIsEnteredAfterThePutts', () => {
            const onStatsChange = jest.fn();
            const { getByTestId, rerender } = render(<PuttingStatsInput {...baseProps} onStatsChange={onStatsChange} />);
            fireEvent.press(getByTestId('putts-option-2'));
            onStatsChange.mockClear();

            rerender(<PuttingStatsInput {...baseProps} userScore={4} onStatsChange={onStatsChange} />);

            expect(onStatsChange).toHaveBeenLastCalledWith(10, 3, false, true, false);
        });

        it('shouldNeverBeTrueForAChipIn', () => {
            const onStatsChange = jest.fn();
            const { getByTestId } = render(<PuttingStatsInput {...baseProps} userScore={4} onStatsChange={onStatsChange} />);

            fireEvent.press(getByTestId('putts-option-0'));

            expect(onStatsChange).toHaveBeenLastCalledWith(0, 0, false, false, false);
        });

        it('shouldHaveNoGreenInRegulationSwitch', () => {
            const { queryByTestId } = render(<PuttingStatsInput {...baseProps} />);

            expect(queryByTestId('gir-switch')).toBeNull();
        });
    });

    describe('short or long', () => {
        it('shouldRefuseAShortSecondPuttThatIsNotShorterThanTheFirst', () => {
            const onStatsChange = jest.fn();
            const onSecondPuttErrorChange = jest.fn();
            const { getByTestId, getByText } = render(
                <PuttingStatsInput
                    {...baseProps}
                    onStatsChange={onStatsChange}
                    initialFirstPutt={10}
                    initialSecondPutt={12}
                    initialSecondIsLong={false}
                    onSecondPuttErrorChange={onSecondPuttErrorChange}
                />
            );

            expect(getByText('Short second putt must be shorter than first putt')).toBeTruthy();
            expect(onSecondPuttErrorChange).toHaveBeenCalledWith(true);
            onStatsChange.mockClear();

            fireEvent.press(getByTestId('finished-short'));

            expect(onStatsChange).not.toHaveBeenCalled();
        });

        it('shouldAcceptALongSecondPuttThatIsLongerThanTheFirst', () => {
            const onStatsChange = jest.fn();
            const { getByTestId } = render(
                <PuttingStatsInput {...baseProps} onStatsChange={onStatsChange} initialFirstPutt={10} initialSecondPutt={12} initialSecondIsLong={false} />
            );

            fireEvent.press(getByTestId('finished-long'));

            expect(onStatsChange).toHaveBeenLastCalledWith(10, 12, true, false, false);
        });
    });

    describe('loading a saved hole', () => {
        it('shouldShowTheChipInWhenTheSavedFirstPuttIsZero', () => {
            const { getByTestId, queryByTestId } = render(
                <PuttingStatsInput {...baseProps} initialFirstPutt={0} initialSecondPutt={0} />
            );

            expect(getByTestId('chip-in-text')).toBeTruthy();
            expect(queryByTestId('second-putt-value')).toBeNull();
        });

        it('shouldShowOnePuttWhenTheSavedSecondPuttIsZero', () => {
            const { getByText, getByTestId, queryByTestId } = render(
                <PuttingStatsInput {...baseProps} initialFirstPutt={20} initialSecondPutt={0} />
            );

            expect(getByText('Holed from')).toBeTruthy();
            expect(getByTestId('first-putt-value')).toHaveTextContent('20 ft');
            expect(queryByTestId('second-putt-value')).toBeNull();
        });

        it('shouldShowTheSecondPuttWhenTheSavedHoleHasTwoPutts', () => {
            const { getByTestId } = render(
                <PuttingStatsInput {...baseProps} initialFirstPutt={20} initialSecondPutt={5} />
            );

            expect(getByTestId('second-putt-value')).toHaveTextContent('5 ft');
            expect(getByTestId('finished-short')).toBeTruthy();
        });
    });

    describe('errors', () => {
        it('shouldAskForAPuttCountWhenTheFirstPuttErrorIsShown', () => {
            const { getByTestId } = render(<PuttingStatsInput {...baseProps} showFirstPuttError />);

            expect(getByTestId('putts-required-error')).toBeTruthy();
        });
    });

    describe('green in regulation switch', () => {
        it('setsTheGreenFromTheScoreOnceAPuttCountIsChosen', () => {
            const { getByTestId } = render(<PuttingStatsInput {...baseProps} userScore={4} holePar={4} />);
            fireEvent.press(getByTestId('putts-option-2'));

            expect(getByTestId('gir-switch').props.value).toBe(true);
        });

        it('reportsAManualChoiceAsManualWhenTheSwitchIsFlipped', () => {
            const onStatsChange = jest.fn();
            const { getByTestId } = render(<PuttingStatsInput {...baseProps} onStatsChange={onStatsChange} userScore={4} holePar={4} />);
            fireEvent.press(getByTestId('putts-option-2'));

            fireEvent(getByTestId('gir-switch'), 'valueChange', false);

            expect(getByTestId('gir-switch').props.value).toBe(false);
            expect(onStatsChange).toHaveBeenLastCalledWith(expect.anything(), expect.anything(), expect.anything(), false, true);
        });

        it('keepsAManualChoiceWhenTheScoreChanges', () => {
            const { getByTestId, rerender } = render(<PuttingStatsInput {...baseProps} userScore={4} holePar={4} />);
            fireEvent.press(getByTestId('putts-option-2'));
            fireEvent(getByTestId('gir-switch'), 'valueChange', false);

            rerender(<PuttingStatsInput {...baseProps} userScore={3} holePar={4} />);

            expect(getByTestId('gir-switch').props.value).toBe(false);
        });

        it('startsFromASavedManualChoiceRatherThanTheScore', () => {
            const { getByTestId } = render(
                <PuttingStatsInput {...baseProps} userScore={4} holePar={4} initialPutts={2} initialGreen={false} initialGirManual={true} />,
            );

            expect(getByTestId('gir-switch').props.value).toBe(false);
        });
    });
});
