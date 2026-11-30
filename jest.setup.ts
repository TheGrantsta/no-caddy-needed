import { resetRoundFilterStoreForTests } from './hooks/useRoundFilter';
// The theme and styles are the same in every test, so they are mocked once here
jest.mock('./context/ThemeContext', () => ({
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    useThemeColours: () => require('./assets/colours').default,
}));

jest.mock('./hooks/useStyles', () => ({
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    useStyles: () => require('./assets/styles').default,
}));

// The native iOS wheel cannot be driven by the test renderer. This stand-in is a plain view that reports a change
// the same way the native picker does, so the wheel's onValueChange runs when a test fires a 'change' event.
jest.mock('@react-native-picker/picker', () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const React = require('react');
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { View } = require('react-native');
    const Picker = ({ testID, selectedValue, onValueChange, children }: any) => {
        // The same items and selected index the native picker is given, read from its Picker.Item children
        const items = React.Children.toArray(children).map((child: any) => ({ value: child.props.value, label: child.props.label }));
        const selectedIndex = items.findIndex((item: { value: unknown }) => item.value === selectedValue);
        return React.createElement(View, {
            testID,
            items,
            selectedIndex,
            onChange: (event: { nativeEvent: { newValue: unknown; newIndex: number } }) =>
                onValueChange?.(event.nativeEvent.newValue, event.nativeEvent.newIndex),
        });
    };
    Picker.Item = () => null;
    return { Picker };
});

jest.mock('firebase/app', () => ({
    initializeApp: jest.fn(() => 'MOCK_APP'),
    getApps: jest.fn(() => []),
    getApp: jest.fn(() => 'MOCK_APP'),
}));

jest.mock('firebase/firestore', () => ({
    getFirestore: jest.fn(() => 'MOCK_DB'),
    addDoc: jest.fn(),
    collection: jest.fn(() => 'MOCK_COLLECTION_REF'),
    serverTimestamp: jest.fn(() => 'MOCK_TIMESTAMP'),
}));

// Screens read the safe-area inset for the floating tab bar; with no provider in tests, report zero insets.
// Test files that need a specific inset mock the module themselves.
jest.mock('react-native-safe-area-context', () => ({
    ...jest.requireActual('react-native-safe-area-context'),
    useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

// The swipeable needs the native reanimated runtime, which Jest does not provide. Render its children and
// right actions inline so swipe-to-delete rows can be tested by pressing their actions.
jest.mock('react-native-gesture-handler/ReanimatedSwipeable', () => {
    const React = jest.requireActual<typeof import('react')>('react');
    const { View: MockView } = jest.requireActual<typeof import('react-native')>('react-native');
    const MockSwipeable = ({ children, renderRightActions }: any) =>
        React.createElement(MockView, null, children, renderRightActions?.());
    return { __esModule: true, default: MockSwipeable };
});

// The shared round filter reads and writes SQLite. Screen tests get a default that never touches the
// database; tests that need the real service or store mock or unmock it themselves.
jest.mock('./service/RoundFilterPreferenceService', () => ({
    getRoundFilterPreferenceService: jest.fn(() => 'all'),
    saveRoundFilterPreferenceService: jest.fn(() => Promise.resolve(true)),
}));

// Each test starts with no shared round filter, so one test's selection cannot leak into another
beforeEach(() => {
    resetRoundFilterStoreForTests();
});
