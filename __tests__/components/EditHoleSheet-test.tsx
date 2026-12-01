import React from 'react';
import { Text } from 'react-native';
import { fireEvent, render } from '@testing-library/react-native';
import EditHoleSheet from '../../components/EditHoleSheet';

const sins = { troubleOffTee: false, penalties: false, threePutts: true, bogeysInside9Iron: false, doubleChips: false, doubleBogeys: false, bogeysPar5: false };

const renderSheet = (overrides: object = {}) => {
    const handlers = {
        onBack: jest.fn(),
        onParChange: jest.fn(),
        onStrokesChange: jest.fn(),
        onPuttingChange: jest.fn(),
        onSinChange: jest.fn(),
        onSave: jest.fn(),
    };
    const utils = render(
        <EditHoleSheet
            holeNumber={3}
            par={4}
            strokes={4}
            putting={{ putts: 2, firstPutt: 18, secondPutt: 2, secondIsLong: false }}
            sins={sins as any}
            {...handlers}
            {...overrides}
        />
    );
    return { ...utils, ...handlers };
};

describe('EditHoleSheet', () => {
    it('shouldShowTheHoleHeadingAsASingleLine', () => {
        const { getByText } = renderSheet();
        const heading = getByText('Hole 3');

        expect(heading.props.numberOfLines).toBe(1);
    });

    it('shouldShowTheRoundBackButtonAndTheHoleTitle', () => {
        const { getByText, getByTestId, getByLabelText } = renderSheet();

        expect(getByText('Hole 3')).toBeTruthy();
        expect(getByTestId('edit-hole-back-button')).toBeTruthy();
        expect(getByLabelText('Back')).toBeTruthy();
    });

    it('shouldShowASaveButtonNextToTheHoleTitleThatCallsOnSave', () => {
        const { getByTestId, getByText, onSave } = renderSheet();

        expect(getByText('Save')).toBeTruthy();
        fireEvent.press(getByTestId('edit-hole-save-button'));
        expect(onSave).toHaveBeenCalledTimes(1);
    });

    it('shouldShowTheBackButtonAsACircleChevronWithNoRoundLabel', () => {
        const { getByTestId, queryByText } = renderSheet();

        expect(getByTestId('edit-hole-back-button')).toHaveStyle({ width: 44, height: 44, borderRadius: 22 });
        expect(queryByText('Round')).toBeNull();
    });

    it('shouldReturnToTheRoundWhenBackIsPressed', () => {
        const { getByTestId, onBack } = renderSheet();

        fireEvent.press(getByTestId('edit-hole-back-button'));

        expect(onBack).toHaveBeenCalledTimes(1);
    });

    it('shouldShowParAsThreeOptionsWithTheCurrentParSelected', () => {
        const { getByTestId } = renderSheet({ par: 4 });

        expect(getByTestId('edit-hole-par-4')).toBeSelected();
        expect(getByTestId('edit-hole-par-3')).not.toBeSelected();
    });

    it('shouldReportThePar_WhenAnotherParIsPressed', () => {
        const { getByTestId, onParChange } = renderSheet();

        fireEvent.press(getByTestId('edit-hole-par-5'));

        expect(onParChange).toHaveBeenCalledWith(5);
    });

    it('shouldShowTheStrokesAndStepThemWithPlusAndMinus', () => {
        const { getByTestId, onStrokesChange } = renderSheet({ strokes: 4 });

        expect(getByTestId('edit-hole-strokes-value')).toHaveTextContent('4');
        fireEvent.press(getByTestId('edit-hole-strokes-increment'));
        fireEvent.press(getByTestId('edit-hole-strokes-decrement'));

        expect(onStrokesChange).toHaveBeenNthCalledWith(1, 1);
        expect(onStrokesChange).toHaveBeenNthCalledWith(2, -1);
    });

    it('shouldShowThePuttingEntryForTheHole', () => {
        const { getByTestId } = renderSheet();

        expect(getByTestId('putts-option-2')).toBeTruthy();
        expect(getByTestId('second-putt-value')).toHaveTextContent('2 ft');
    });

    it('shouldReportAChangeToThePuttingEntry', () => {
        const { getByTestId, onPuttingChange } = renderSheet();

        fireEvent.press(getByTestId('putts-option-1'));

        expect(onPuttingChange).toHaveBeenCalledWith({ putts: 1, firstPutt: 18, secondPutt: 2, secondIsLong: false });
    });

    it('shouldHaveNoGreenInRegulationSwitch', () => {
        const { queryByTestId } = renderSheet();

        expect(queryByTestId('edit-hole-gir-switch')).toBeNull();
    });

    it('shouldShowTheFiveDeadlySinSwitchesAndReportChanges', () => {
        const { getByText, getByTestId, onSinChange } = renderSheet();

        expect(getByText('Trouble off tee')).toBeTruthy();
        expect(getByText('3-putts')).toBeTruthy();
        expect(getByTestId('edit-hole-auto-three-putts').props.value).toBe(true);

        fireEvent(getByTestId('edit-hole-sin-troubleOffTee'), 'valueChange', true);

        expect(onSinChange).toHaveBeenCalledWith('troubleOffTee', true);
    });

    it('shouldHidePuttingAndSinSectionsForScoreOnlyRounds', () => {
        const { getByTestId, queryByTestId, queryByText } = renderSheet({ showStats: false });

        expect(getByTestId('edit-hole-strokes-value')).toBeTruthy();
        expect(queryByText('PUTTING')).toBeNull();
        expect(queryByText('DEADLY SINS')).toBeNull();
        expect(queryByTestId('putts-option-2')).toBeNull();
        expect(queryByTestId('edit-hole-sin-threePutts')).toBeNull();
    });

    it('shouldShowPuttingAndSinSectionsByDefault', () => {
        const { getByTestId, getByText } = renderSheet();

        expect(getByText('PUTTING')).toBeTruthy();
        expect(getByText('DEADLY SINS')).toBeTruthy();
        expect(getByTestId('putts-option-2')).toBeTruthy();
    });

    it('shouldShowTheFollowUpUnderASinOnlyWhileItIsTicked', () => {
        const renderFollowUp = jest.fn((key: string) => <Text>{`follow-up for ${key}`}</Text>);
        const { getByText, queryByText, getByTestId } = renderSheet({
            sins: { ...sins, threePutts: false, troubleOffTee: true },
            renderFollowUp,
        });

        expect(getByText('follow-up for troubleOffTee')).toBeTruthy();
        expect(getByTestId('edit-hole-follow-up-troubleOffTee')).toBeTruthy();
        expect(queryByText('follow-up for penalties')).toBeNull();
        expect(renderFollowUp).not.toHaveBeenCalledWith('penalties');
    });
    describe('other players', () => {
        it('shouldShowAStrokeRowForEachOtherPlayerWithTheirScore', () => {
            const { getByText, getByTestId } = renderSheet({ otherPlayers: [{ id: 2, name: 'Alice', strokes: 3 }], onOtherStrokesChange: jest.fn() });

            expect(getByText('Alice')).toBeTruthy();
            expect(getByTestId('edit-hole-player-2-strokes-value')).toHaveTextContent('3');
        });

        it('shouldLabelYourRowYouWhenOtherPlayersAreShown', () => {
            const { getByText } = renderSheet({ otherPlayers: [{ id: 2, name: 'Alice', strokes: 3 }], onOtherStrokesChange: jest.fn() });

            expect(getByText('You')).toBeTruthy();
        });

        it('shouldStepAnOtherPlayersStrokesFromTheirOwnRow', () => {
            const onOtherStrokesChange = jest.fn();
            const { getByTestId } = renderSheet({ otherPlayers: [{ id: 2, name: 'Alice', strokes: 3 }], onOtherStrokesChange });

            fireEvent.press(getByTestId('edit-hole-player-2-strokes-increment'));
            fireEvent.press(getByTestId('edit-hole-player-2-strokes-decrement'));

            expect(onOtherStrokesChange).toHaveBeenNthCalledWith(1, 2, 1);
            expect(onOtherStrokesChange).toHaveBeenNthCalledWith(2, 2, -1);
        });

        it('shouldShowNoOtherPlayerRowsWhenThereAreNone', () => {
            const { queryByTestId, getByText } = renderSheet({ otherPlayers: [] });

            expect(queryByTestId('edit-hole-player-2-strokes-value')).toBeNull();
            expect(getByText('Strokes')).toBeTruthy();
        });
    });

    describe('green in regulation', () => {
        it('showsTheGreenWorkedOutFromTheStrokesAndParWhenItWasNotSetByHand', () => {
            // Four strokes on a par four with two putts is a green
            const { getByTestId } = renderSheet({ putting: { putts: 2, firstPutt: 18, secondPutt: 2, secondIsLong: false, greenInRegulation: false, girManual: false } });

            expect(getByTestId('gir-switch').props.value).toBe(true);
        });

        it('showsTheGreenTheUserSetWhenItWasSetByHand', () => {
            const { getByTestId } = renderSheet({ putting: { putts: 2, firstPutt: 18, secondPutt: 2, secondIsLong: false, greenInRegulation: false, girManual: true } });

            expect(getByTestId('gir-switch').props.value).toBe(false);
        });

        it('reportsAFlipOfTheGreenSwitch', () => {
            const onGreenChange = jest.fn();
            const { getByTestId } = renderSheet({ onGreenChange, putting: { putts: 2, firstPutt: 18, secondPutt: 2, secondIsLong: false, greenInRegulation: true, girManual: false } });

            fireEvent(getByTestId('gir-switch'), 'valueChange', false);

            expect(onGreenChange).toHaveBeenCalledWith(false);
        });
    });
});
