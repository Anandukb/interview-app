=== output | react | medium | hooks,render-order
# Hook Execution Order on First Render
@@ code
import { useCallback, useEffect, useMemo } from "react";

export default function App() {
  useEffect(() => {
    console.log("effect");
  }, []);

  const save = useCallback(() => {
    console.log("callback");
  }, []);

  const total = useMemo(() => {
    console.log("memo");
    return 42;
  }, []);

  return <div>{console.log("jsx")}</div>;
}

// Production build, first render
@@ options
effect
callback
memo
jsx
@@ expected
memo
jsx
effect
@@ answer
`useMemo` runs its function straight away, during render, so `memo` is first. The JSX expression is evaluated next, giving `jsx`. Effects run after the commit, so `effect` is last.

`callback` is never logged. `useCallback` stores the function without calling it.

=== output | react | medium | closures,async
# setTimeout Reads State After Updates
@@ code
function App() {
  const [count, setCount] = useState(0);

  const handleClick = () => {
    setCount(count + 1);
    setTimeout(() => {
      console.log(count);
    }, 1000);
  };

  return <button onClick={handleClick}>{count}</button>;
}

// The button is clicked once. What is logged?
@@ options
0
1
undefined
NaN
@@ expected
0
@@ answer
The timeout callback closes over `count` from the render in which the click happened, where it was `0`. `setCount` doesn't change that variable. It asks for a new render with its own `count`.

To read the latest value later, keep it in a ref. To calculate from it, use the updater form: `setCount(c => c + 1)`.

=== output | react | hard | state,batching
# Mixing Direct and Functional Updates
@@ code
function App() {
  const [n, setN] = useState(0);

  const handleClick = () => {
    setN(n + 5);
    setN((x) => x + 1);
    setN(n + 2);
    setN((x) => x * 10);
  };

  console.log(n);
  return <button onClick={handleClick}>Go</button>;
}

// What is logged by the render after one click?
@@ options
20
60
80
2
@@ expected
20
@@ answer
React processes the queue in order, starting from `0`:

1. `n + 5` replaces the state with `5`
2. `x + 1` makes it `6`
3. `n + 2` uses `n` from the closure, still `0`, and replaces the state with `2`
4. `x * 10` makes it `20`

A plain value overwrites everything queued before it. All four updates produce a single render.

=== output | react | medium | effects,cleanup
# Effect Cleanup Order on Update
@@ code
function App({ id }) {
  console.log("render " + id);

  useEffect(() => {
    console.log("setup " + id);
    return () => console.log("cleanup " + id);
  }, [id]);

  return null;
}

// Already mounted with id = 1.
// The parent now passes id = 2. What is logged?
@@ options
render 2
setup 2
cleanup 1
cleanup 2
@@ expected
render 2
cleanup 1
setup 2
@@ answer
The component renders first. After the commit, React runs the cleanup from the previous effect, then the new setup.

The cleanup logs `1`, not `2`, because it closes over the values from the render that created it. This is what makes it safe to unsubscribe from the old `id`.

=== output | react | hard | effects,render-order
# Parent and Child Effect Order
@@ code
function Child() {
  console.log("child render");
  useEffect(() => console.log("child effect"), []);
  return null;
}

function App() {
  console.log("parent render");
  useEffect(() => console.log("parent effect"), []);
  return <Child />;
}

// Production build, first render
@@ options
parent render
child render
parent effect
child effect
@@ expected
parent render
child render
child effect
parent effect
@@ answer
Rendering goes from the top down: the parent has to run before React knows it has a child.

Effects run from the bottom up. When a parent's effect runs, its children are already in the DOM and their effects have finished, so the parent can safely measure or use them.

=== output | react | hard | effects,render-order
# useLayoutEffect vs useEffect Order
@@ code
function Child() {
  useLayoutEffect(() => console.log("child layout"), []);
  useEffect(() => console.log("child effect"), []);
  return null;
}

function App() {
  useEffect(() => console.log("parent effect"), []);
  useLayoutEffect(() => console.log("parent layout"), []);
  return <Child />;
}

// Production build, first render
@@ options
parent layout
child layout
parent effect
child effect
@@ expected
child layout
parent layout
child effect
parent effect
@@ answer
React runs all the layout effects in the tree first, then all the passive effects. Within each group it goes from child to parent.

The order in which the two hooks are written in `App` makes no difference, because they belong to different phases.

=== output | react | medium | refs,rendering
# Updating a Ref on Click
@@ code
function App() {
  const clicks = useRef(0);

  return (
    <button onClick={() => { clicks.current += 1; }}>
      Clicked {clicks.current} times
    </button>
  );
}

// The button is clicked three times. What does it show?
@@ options
Clicked 0 times
Clicked 1 times
Clicked 3 times
Clicked undefined times
@@ expected
Clicked 0 times
@@ answer
`clicks.current` really is `3`, but changing a ref doesn't trigger a render, so the text is never updated.

If anything else re-rendered the component, it would jump to "Clicked 3 times". That inconsistency is why values shown on screen belong in state.

=== output | react | hard | memo,rendering
# React.memo with Children
@@ code
const Panel = React.memo(function Panel({ children }) {
  console.log("Panel");
  return <section>{children}</section>;
});

function App() {
  const [n, setN] = useState(0);
  return (
    <>
      <button onClick={() => setN(n + 1)}>{n}</button>
      <Panel>
        <p>Static text</p>
      </Panel>
    </>
  );
}

// After the first render, the button is clicked twice.
// How many times is "Panel" logged in total? (production)
@@ options
1
2
3
0
@@ expected
3
@@ answer
Once on mount and once for each click. `memo` doesn't help here.

`<p>Static text</p>` creates a new element object every time `App` renders, so the `children` prop is different by reference. To let `memo` work, move the element outside `App`, or move the `n` state into its own component.

=== output | react | hard | state,rendering
# Setting State During Render
@@ code
function App() {
  const [n, setN] = useState(0);
  console.log("render " + n);

  if (n < 2) {
    setN(n + 1);
  }

  return <p>{n}</p>;
}

// Production build. What happens?
@@ options
render 0
render 1
render 2
Error: Too many re-renders
@@ expected
render 0
render 1
render 2
@@ answer
Setting your own state during render is allowed when a condition stops it. React discards the current output and calls the component again immediately, until no more updates are queued.

The browser never shows `0` or `1`; only the last result is committed. Without the `if`, React would throw "Too many re-renders".

=== output | react | medium | keys,state
# Changing a Component's Key
@@ code
function Counter() {
  const [n, setN] = useState(0);
  return <button onClick={() => setN(n + 1)}>{n}</button>;
}

function App() {
  const [user, setUser] = useState("a");
  return (
    <>
      <Counter key={user} />
      <a onClick={() => setUser("b")}>Switch</a>
    </>
  );
}

// Counter is clicked 3 times, then Switch is clicked.
// What does Counter show?
@@ options
0
3
4
b
@@ expected
0
@@ answer
A new `key` tells React this is a different component. The old `Counter` is unmounted along with its state, and a new one starts at `0`.

Without the `key`, it would still show `3`, because React would keep the same instance in the same position.

=== output | js | hard | async,event-loop
# await Inside a Loop vs Promise.then
@@ code
async function run() {
  for (const n of [1, 2]) {
    await null;
    console.log("loop " + n);
  }
}

run();
Promise.resolve()
  .then(() => console.log("then 1"))
  .then(() => console.log("then 2"));
console.log("sync");
@@ options
loop 1
loop 2
then 1
then 2
sync
@@ expected
sync
loop 1
then 1
loop 2
then 2
@@ answer
`run()` stops at the first `await`, and `sync` is logged. The two microtask chains then take turns:

1. `loop 1` was queued first. Continuing the loop reaches the next `await`, which queues `loop 2`.
2. `then 1` runs and queues `then 2`.
3. `loop 2` runs, then `then 2`.

Each `await` gives other microtasks a turn, even when the value isn't a promise.

=== output | js | medium | objects,immutability
# Locking One Property with defineProperty
@@ code
"use strict";
const user = { id: 1, tags: ["a"] };

Object.defineProperty(user, "tags", { writable: false });

user.tags.push("b");
user.id = 2;

console.log(user.id + " " + user.tags.length);
@@ options
2 2
2 1
1 2
TypeError
@@ expected
2 2
@@ answer
`writable: false` only stops `user.tags` from being reassigned. The array it points to can still change, so `push` works.

`id` was never locked, so it becomes `2`. Writing `user.tags = []` would throw a `TypeError` in strict mode.

=== output | js | medium | async,error-handling
# return vs return await in try/catch
@@ code
const fail = () => Promise.reject(new Error("x"));

async function a() {
  try {
    return fail();
  } catch {
    return "caught in a";
  }
}

async function b() {
  try {
    return await fail();
  } catch {
    return "caught in b";
  }
}

b().then(console.log);
a().catch(() => console.log("escaped a"));
@@ options
caught in a
caught in b
escaped a
escaped b
@@ expected
caught in b
escaped a
@@ answer
In `b`, `await` waits inside the `try`, so the rejection is thrown there and caught.

In `a`, the promise is returned without waiting. The function leaves the `try` block before the promise rejects, so its `catch` never runs and the caller has to handle the error.

Use `return await` inside `try` when you want to catch the failure in the same function.
