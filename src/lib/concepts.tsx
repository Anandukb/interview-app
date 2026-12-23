import type { ReactNode } from 'react';
import { LOOP_CODE, LOOP_STEPS } from './eventLoop';
import { LoopView } from '../components/EventLoop';
import {
  ClosureView, DebounceView, KeysView, ReferenceView, RenderView,
  type ClosureState, type DebounceState, type KeysState, type ReferenceState, type RenderState,
} from '../components/ConceptViews';

interface Step<S> {
  /** Zero-based line being run. */
  line?: number;
  note: string;
  state: S;
  /** Time on screen in ms. Defaults to long enough to read the note. */
  ms?: number;
}

interface ConceptInput<S> {
  id: string;
  name: string;
  /** Platform key of the track that covers it. */
  track: string;
  code: string;
  steps: Step<S>[];
  view: (state: S, before?: S) => ReactNode;
}

const concept = <S,>({ steps, view, ...rest }: ConceptInput<S>) => ({
  ...rest,
  steps: steps.map(({ line, note }) => ({ line, note })),
  durations: steps.map(({ note, ms }) => ms ?? Math.max(2000, 900 + note.length * 38)),
  view: (at: number) => view(steps[at].state, steps[at - 1]?.state),
});

export const CONCEPTS = [
  concept({
    id: 'event-loop',
    name: 'Event loop',
    track: 'js',
    code: LOOP_CODE,
    steps: LOOP_STEPS,
    view: (state, before) => <div className="flex h-full flex-col justify-center"><LoopView state={state} before={before} /></div>,
  }),
  concept<ClosureState>({
    id: 'closures',
    name: 'Closures',
    track: 'js',
    code: `function createCounter() {
  let count = 0;
  return () => ++count;
}

const a = createCounter();
const b = createCounter();

a();
a();
b();`,
    steps: [
      { note: 'createCounter returns a function. What happens to count afterwards?', state: {} },
      { line: 5, note: 'Calling createCounter creates a variable, count.', state: { making: 'a', a: 0 } },
      { line: 2, note: 'It returns a function, and that function keeps count with it.', state: { a: 0 } },
      { line: 6, note: 'A second call creates a second count. The two are separate.', state: { a: 0, b: 0 } },
      { line: 8, note: 'a() adds one to its own count.', state: { calling: 'a', a: 1, b: 0 } },
      { line: 9, note: 'It is the same count as last time, so now it is 2.', state: { calling: 'a', a: 2, b: 0 } },
      { line: 10, note: 'b() uses its own count, which was still 0.', state: { calling: 'b', a: 2, b: 1 } },
      { note: 'A function plus the variables it remembers: that is a closure.', state: { a: 2, b: 1 } },
    ],
    view: (state) => <ClosureView state={state} />,
  }),
  concept<ReferenceState>({
    id: 'references',
    name: 'References',
    track: 'js',
    code: `const a = { likes: 1 };
const b = a;
b.likes = 5;

const c = { ...a };
c.likes = 9;

console.log(a.likes);`,
    steps: [
      { note: 'If you change b, does a change too?', state: { vars: [] } },
      { line: 0, note: 'a does not hold the object. It points to it.', state: { vars: ['a'], first: 1 } },
      { line: 1, note: 'This copies the pointer, not the object. Both point to the same one.', state: { vars: ['a', 'b'], first: 1 } },
      { line: 2, note: 'Change it through b, and a sees the change.', state: { vars: ['a', 'b'], first: 5, hot: 'first' } },
      { line: 4, note: 'Spread makes a new object with the same values. Nested objects would still be shared.', state: { vars: ['a', 'b', 'c'], first: 5, copy: 5 } },
      { line: 5, note: 'So changing c leaves a and b alone.', state: { vars: ['a', 'b', 'c'], first: 5, copy: 9, hot: 'copy' } },
      { line: 7, note: 'It logs 5: the change made through b, not the one made through c.', state: { vars: ['a', 'b', 'c'], first: 5, copy: 9, hot: 'first' } },
    ],
    view: (state) => <ReferenceView state={state} />,
  }),
  concept<DebounceState>({
    id: 'debounce',
    name: 'Debounce',
    track: 'js',
    code: `const search = debounce(load, 300);

input.oninput = () => {
  search(input.value);
};`,
    steps: [
      { note: 'Someone types "react". How many requests should that send?', state: { text: '', timer: 'off' } },
      { line: 3, note: 'The first key sends nothing. It starts a 300 ms timer.', state: { text: 'r', timer: 'running' } },
      { line: 3, note: 'Another key before time is up, so the timer starts again.', state: { text: 're', timer: 'running' } },
      { line: 3, note: 'And again.', state: { text: 'rea', timer: 'running' }, ms: 900 },
      { line: 3, note: 'And again.', state: { text: 'reac', timer: 'running' }, ms: 900 },
      { line: 3, note: 'Every key cancels the timer before it.', state: { text: 'react', timer: 'running' } },
      { line: 0, note: 'Then 300 ms pass with no key. Now load runs.', state: { text: 'react', timer: 'fired' } },
      { note: 'Five key presses, one request.', state: { text: 'react', timer: 'fired' } },
    ],
    view: (state) => <DebounceView state={state} />,
  }),
  concept<RenderState>({
    id: 're-renders',
    name: 'React re-renders',
    track: 'react',
    code: `function App() {
  const [n, setN] = useState(0);

  return (
    <>
      <Counter n={n} setN={setN} />
      <Logo />
    </>
  );
}`,
    steps: [
      { note: 'You click the counter. Which components run again?', state: { n: 0, renders: { App: 1, Counter: 1, Logo: 1 } } },
      { line: 1, note: 'The click calls setN. That state lives in App, so App runs again.', state: { n: 1, renders: { App: 2, Counter: 1, Logo: 1 }, running: 'App' } },
      { line: 5, note: 'Counter gets the new n and runs too.', state: { n: 1, renders: { App: 2, Counter: 2, Logo: 1 }, running: 'Counter' } },
      { line: 6, note: 'So does Logo. Nothing about it changed, but its parent rendered.', state: { n: 1, renders: { App: 2, Counter: 2, Logo: 2 }, running: 'Logo' } },
      { line: 6, note: 'Now wrap Logo in memo, and click again.', state: { n: 1, renders: { App: 2, Counter: 2, Logo: 2 }, memo: true } },
      { line: 1, note: 'App runs again.', state: { n: 2, renders: { App: 3, Counter: 2, Logo: 2 }, running: 'App', memo: true }, ms: 1500 },
      { line: 5, note: 'So does Counter, because n changed.', state: { n: 2, renders: { App: 3, Counter: 3, Logo: 2 }, running: 'Counter', memo: true } },
      { line: 6, note: 'Logo has the same props as before, so React skips it.', state: { n: 2, renders: { App: 3, Counter: 3, Logo: 2 }, memo: true, skipped: true } },
      { note: 'On the page itself, React only touches what is different: the number.', state: { n: 2, renders: { App: 3, Counter: 3, Logo: 2 }, memo: true, skipped: true, page: true } },
    ],
    view: (state) => <RenderView state={state} />,
  }),
  concept<KeysState>({
    id: 'keys',
    name: 'Keys in lists',
    track: 'react',
    code: `// Left
items.map((item, i) => (
  <Row key={i} name={item.name} />
));

// Right
items.map((item) => (
  <Row key={item.id} name={item.name} />
));`,
    steps: [
      { note: 'Two lists with one difference: the key.', state: {} },
      { note: 'Tick Milk in both. The tick is state inside that row.', state: { ticked: true } },
      { note: 'Now add Eggs to the top. Watch the ticks.', state: { ticked: true, added: true } },
      { line: 2, note: 'Key 0 is still the first row, so its tick stays there. Now Eggs is ticked.', state: { ticked: true, added: true, focus: 'index' } },
      { line: 7, note: 'With an id, React knows which row is Milk, so the tick moves with it.', state: { ticked: true, added: true, focus: 'id' } },
      { note: 'If a list can change order, use a stable id as the key.', state: { ticked: true, added: true } },
    ],
    view: (state) => <KeysView state={state} />,
  }),
];

export type Concept = (typeof CONCEPTS)[number];
