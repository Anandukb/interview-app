=== theory | react | hard | performance,hooks
# When does useMemo actually help, and how would you prove it?
`useMemo` helps in two cases: the calculation is measurably slow, or the result is passed to something that compares by reference, such as a `React.memo` child or another hook's dependency array. Anywhere else it adds a comparison and a cached value for no gain.

**How to prove it**
1. Record the slow interaction in the React DevTools Profiler, using a production or profiling build. Development builds exaggerate render cost.
2. Find the component with the high render time, and check why it rendered.
3. Add `useMemo`, repeat the same interaction and compare the commit durations.

```tsx
// Worth it: expensive work, and rows is passed to a memoised table
const rows = useMemo(() => buildReport(orders, filters), [orders, filters]);

// Not worth it: cheaper to recompute than to cache
const fullName = useMemo(() => `${first} ${last}`, [first, last]);
```

**Common trap:** a dependency that is a new object on every render makes the memo recompute every time, so you pay for the cache and never use it.

=== theory | react | medium | performance,rendering
# Why does a component wrapped in React.memo still re-render?
`React.memo` only skips a render when the parent re-rendered and every prop is equal by `Object.is`. It still renders when:

- a prop is a new object, array or function created during the parent's render
- `children` is passed as JSX, because JSX creates a new element object each time
- the component's own state changes
- a context it reads changes

```tsx
const Row = React.memo(RowView);

// Breaks memo: new object and new function on every render
<Row style={{ padding: 8 }} onSelect={() => select(id)} />

// Keeps memo working
const rowStyle = { padding: 8 }; // module scope
const handleSelect = useCallback((rowId) => select(rowId), [select]);
<Row id={id} style={rowStyle} onSelect={handleSelect} />
```

Fix the props before reaching for a custom comparison function. A comparison that ignores a changed callback leaves the child calling an outdated closure.

=== theory | react | medium | performance,composition
# How can you reduce re-renders without React.memo?
Change where state lives, so fewer components sit below it.

**Move state down.** If only the search box needs the text, keep it in the search box rather than in the page.

**Pass content as children.** Elements created by a parent that did not re-render keep the same reference, so React skips them.

```tsx
function ScrollTracker({ children }) {
  const [y, setY] = useState(0);
  return (
    <div onScroll={(e) => setY(e.currentTarget.scrollTop)}>
      <Progress value={y} />
      {children}
    </div>
  );
}

// Scrolling re-renders ScrollTracker and Progress, not HeavyPage
<ScrollTracker>
  <HeavyPage />
</ScrollTracker>
```

Other options:
- keep values that don't affect the output in a ref
- subscribe to a narrow slice of a store instead of the whole object
- split one large context into several smaller ones

These changes keep working as the code grows. Memoisation can be broken by a single inline prop.

=== theory | react | medium | hooks,refs
# How do you read the previous value of a prop, and why not store it in state?
Keep it in a ref that is updated after the render commits.

```tsx
function usePrevious(value) {
  const ref = useRef(undefined);
  useEffect(() => {
    ref.current = value;
  }, [value]);
  return ref.current;
}
```

During a render, `ref.current` still holds the earlier value because effects run after the commit.

**Why not state?** Calling a setter from an effect schedules another render each time the prop changes. You render twice to record something the user may never see. A ref changes without rendering.

**A limit to mention:** the ref holds the value from the previous commit. If the component re-renders for another reason, current and previous are equal. If you need to react to the change itself, handle it in the event that caused it.

=== theory | react | hard | state,architecture
# What is server state, and why is copying it into Redux usually a mistake?
Server state is data your app doesn't own: it lives in a database, other people can change it, and your copy starts going stale as soon as it arrives. Client state, such as an open menu or a draft, belongs entirely to the browser.

Putting API responses in Redux means you must build these yourself:
- loading and error flags for each request
- deduplication when two components ask for the same thing
- cache expiry, background refetching and retries
- invalidation after a mutation

TanStack Query and RTK Query provide all of these. The bigger problem comes from copying a query result into a slice: you now have two sources of truth, and the copy won't update when the cache refetches.

```tsx
// Two sources of truth
const { data } = useQuery({ queryKey: ['user'], queryFn: getUser });
useEffect(() => { dispatch(setUser(data)); }, [data]);

// One source; derive what you need
const { data: name } = useQuery({
  queryKey: ['user'],
  queryFn: getUser,
  select: (user) => user.name,
});
```

**Reasonable exception:** an editable form draft that starts from server data. It is a deliberate fork, and it becomes client state from that point.

=== theory | react | medium | state,architecture
# How do you choose between local state, Context and a store like Redux?
Start with the closest option and move outwards only when something forces you to.

1. **Local state** when one component or a small subtree uses it.
2. **URL** when it should survive a refresh or be shareable: filters, tabs, page numbers.
3. **Query cache** when it comes from an API.
4. **Context** for values that many components read and that rarely change: theme, locale, current user.
5. **A store** (Redux Toolkit, Zustand) when many distant components read and write shared client state that changes often.

**Context vs Redux:** Context is a way to pass a value down, not a state manager. Every consumer re-renders when the value changes, and there is no selector to narrow that. A store lets each component subscribe to one slice, and Redux adds middleware, action history and time-travel debugging.

A strong answer names the cost. Context gets slow with frequent updates; a store adds concepts and code that a small app doesn't need.

=== theory | react | hard | redux,performance
# How does Redux avoid re-rendering every connected component?
React-Redux passes the store itself through Context, not the state. The store reference never changes, so Context never triggers an update.

Each `useSelector` subscribes to the store separately. After an action:
1. every selector runs against the new state
2. its result is compared with the previous one using `===`
3. the component re-renders only if the result changed

```tsx
// Re-renders on any change: a new array every time
const done = useSelector((s) => s.todos.filter((t) => t.done));

// Stable while todos is unchanged
const selectDone = createSelector(
  (s) => s.todos,
  (todos) => todos.filter((t) => t.done)
);
const done = useSelector(selectDone);
```

This only works because reducers update immutably. Unchanged branches keep their reference, which makes the comparison cheap and correct. Internally React-Redux uses `useSyncExternalStore`, so concurrent renders all see the same state.

=== theory | react | medium | state,architecture
# How would you model a shopping cart where offers apply and items can be removed?
Store the smallest set of facts and calculate the rest.

```ts
interface CartState {
  items: Record<string, { productId: string; qty: number }>;
  offerCode: string | null;
}
```

- **Subtotal, discount and total are derived.** If you store them, every add, remove and offer change has to remember to update them, and one will be missed.
- **Removing an item needs no extra offer logic.** A selector checks whether the offer still qualifies and returns a zero discount if it doesn't.
- **Stock belongs to the server.** Removing an item from a cart must not add to inventory in the browser. The server reserves stock, usually at checkout, and the client refetches.
- **The server recalculates the price at checkout.** Totals in the browser are for display only.

The cart is shared by the header badge, product pages and checkout, so a store is a fair choice. Whether the offer input is open or half-typed stays local.

=== theory | react | hard | performance,debugging
# Typing lags on a page with a 10,000-row list. How do you fix it?
Measure first. Record a few keystrokes in the Performance panel and the React Profiler, and find out where the time goes:

- **JavaScript in render:** the list re-renders on every keystroke
- **Filtering or sorting:** the calculation is slow
- **Layout and paint:** there are too many DOM nodes

Then fix the cause, usually in this order:

1. **Isolate the input.** Keep its state away from the list so a keystroke doesn't render the rows.
2. **Virtualise.** Render only the visible rows, with TanStack Virtual or react-window. This brings 10,000 nodes down to about 30 and is normally the biggest win.
3. **Defer the list.** `useDeferredValue(query)` with a memoised list keeps the input responsive while the results catch up.
4. **Move the work.** Filter on the server, or in a Web Worker if the data must stay in the client.

Finish by repeating the same recording. Interaction to Next Paint should be under 200 ms.

**What to avoid saying:** "I'd add useMemo". It doesn't help if the cost is 10,000 DOM nodes.

=== theory | react | hard | concurrency,performance
# Debounce, useDeferredValue or useTransition: how do you choose?
They solve different problems.

- **Debounce** waits for a pause before doing the work. Use it to reduce how often something happens, such as network requests.
- **useDeferredValue** renders the urgent update first, then re-renders with the new value at low priority. Use it when you receive a value and the slow part is rendering.
- **useTransition** marks the state update itself as non-urgent and gives you `isPending`. Use it when you own the setter, for example when switching tabs.

```tsx
const [query, setQuery] = useState('');
const deferred = useDeferredValue(query);
const isStale = query !== deferred;

<input value={query} onChange={(e) => setQuery(e.target.value)} />
<Results query={deferred} dimmed={isStale} /> {/* Results is memoised */}
```

**Key difference:** a debounce delay is fixed, so fast devices wait for no reason. Deferred rendering adapts to the device and can be interrupted by the next keystroke. It doesn't reduce network calls, though, so a search box often uses both.

=== theory | react | hard | data-fetching,performance
# How do you avoid request waterfalls when a screen needs several APIs?
A waterfall happens when a request can't start until an earlier one finishes, even though it doesn't need that data. The usual cause is fetching inside nested components: the child only mounts, and only starts its request, after the parent's data arrives.

**Independent requests:** start them together.

```ts
const [user, orders] = await Promise.all([getUser(id), getOrders(id)]);
```

Use `Promise.allSettled` if the page is still useful when one of them fails.

**Dependent requests:** you can't make these parallel, so shorten the chain. Combine them in one endpoint or a backend-for-frontend, where the round trips happen between servers.

**Structural fixes**
- fetch in the route loader, so data and code load at the same time
- prefetch on hover or when the link becomes visible
- with Server Components, start promises early and pass them down to a `Suspense` boundary

The Network panel shows the problem clearly: a staircase means a waterfall, and bars that start together mean you've fixed it.

=== theory | react | hard | data-fetching,hooks
# How do you handle race conditions and duplicate requests in a data-fetching effect?
**The race:** the user moves from item 1 to item 2. Request 2 returns first, then request 1 arrives and overwrites it, so the page shows the wrong item.

Abort the previous request in the cleanup function:

```tsx
useEffect(() => {
  const controller = new AbortController();

  async function load() {
    try {
      const res = await fetch(`/api/items/${id}`, { signal: controller.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setItem(await res.json());
    } catch (err) {
      if (err.name !== 'AbortError') setError(err);
    }
  }

  load();
  return () => controller.abort();
}, [id]);
```

If the API can't be aborted, use an `ignore` flag that the cleanup sets to `true`.

**Duplicates** have separate causes:
- two components need the same data: share a promise or use a query library that deduplicates by key
- a user double-clicks Save: disable the button while pending and send an idempotency key, because the server must be protected too
- Strict Mode in development: expected, and the cleanup above already handles it

=== theory | react | hard | debugging,production
# How do you debug a production crash that leaves nothing useful in the console?
Work from evidence rather than trying to guess the steps.

1. **Capture it.** Use an error tracker such as Sentry with the release version, browser, route and user actions leading up to it. Error boundaries report render errors. `window.onerror` and `unhandledrejection` cover event handlers and promises, which boundaries don't catch.
2. **Make the stack readable.** Upload source maps to the tracker, and don't serve them publicly.
3. **Look for a pattern.** Is it one release, browser, locale or account? A spike straight after a deploy points to that diff.
4. **Reproduce with production conditions.** Run the production build with the same feature flags and data. Many of these bugs come from minification, missing environment variables or an unexpected `null` in real data.
5. **Reduce the harm first.** Roll back or switch off the flag, then investigate.

**Check for this one:** a `ChunkLoadError` after a deploy means an open tab asked for a file that no longer exists. Keep old assets for a while and prompt the user to reload.

After fixing it, add the test or alert that would have caught it.

=== theory | react | medium | ux,resilience
# What should a data-driven screen show besides the success state?
At least five states, and they need different messages:

- **Loading:** a skeleton that matches the final layout, so content doesn't jump. Delay it slightly to avoid a flash on fast responses.
- **Empty:** say why it's empty and what to do next. "No orders yet" and "No results for this filter" are different states.
- **Error:** explain what failed and offer a retry. Keep anything the user typed.
- **Partial:** one failed widget shouldn't take down the page, so give each area its own error boundary.
- **Stale or offline:** keep showing the last data, mark it as outdated and refetch on reconnect.

Model them so that impossible combinations can't occur:

```ts
type State<T> =
  | { status: 'loading' }
  | { status: 'error'; error: Error }
  | { status: 'success'; data: T };
```

Separate `isLoading`, `isError` and `data` flags allow "loading and failed" at the same time.

**Timeouts:** `fetch` has none by default. Pass `AbortSignal.timeout(10_000)` so the user isn't left waiting indefinitely.

=== theory | react | hard | react-19,compiler
# What does the React Compiler do, and do you still need useMemo?
The React Compiler is a build-time tool that adds memoisation for you. It analyses each component and hook, works out which values depend on which inputs, and caches them. It can memoise more precisely than hand-written code, including after an early return, where hooks aren't allowed.

**What changes:** in most new code you can leave out `useMemo`, `useCallback` and `React.memo`.

**What doesn't change**
- It doesn't make slow work fast. The first calculation still runs, and 10,000 DOM nodes are still 10,000 DOM nodes.
- It relies on the Rules of React. If a component mutates props or reads a ref during render, the compiler skips it or its behaviour can change.
- Manual memoisation is still useful when a value is an effect dependency and you need its identity guaranteed.

**Adopting it:** fix the violations reported by `eslint-plugin-react-hooks`, enable the compiler for one directory, compare Profiler recordings, then expand. Don't remove existing `useMemo` calls in bulk; take them out gradually, with tests.

=== theory | react | hard | server-components,next.js
# What is the difference between Server Components and Client Components?
**Server Components** run only on the server, at request time or build time. They can be `async`, read a database directly and keep secrets. Their code is never sent to the browser. They can't use state, effects or event handlers.

**Client Components** are marked with `'use client'`. They support state, effects and browser APIs. They are still pre-rendered to HTML on the server and then hydrated, so the name doesn't mean "only runs in the browser".

```tsx
// Server Component
export default async function ProductPage({ id }) {
  const product = await db.product.find(id);
  return (
    <>
      <Description text={product.body} />
      <AddToCart productId={product.id} /> {/* client */}
    </>
  );
}
```

**Points that show experience**
- `'use client'` marks a boundary. Everything that file imports joins the client bundle, so place it low in the tree.
- Props crossing the boundary must be serialisable. Functions can't cross, except Server Functions.
- A Client Component can't import a Server Component, but it can receive one as `children`.
- This isn't the same as SSR. SSR produces the first HTML; Server Components reduce how much JavaScript is shipped, and can refetch without losing client state.

=== theory | react | hard | ssr,hydration
# What is hydration, and what causes a hydration mismatch?
Hydration is React attaching to HTML that the server already produced. It renders the components in the browser, expects the same output, and connects event handlers to the existing nodes instead of creating new ones.

A mismatch means the first client render was different. Usual causes:
- `Date.now()`, `Math.random()` or locale and time-zone formatting in render
- `typeof window !== 'undefined'` branches in JSX
- reading `localStorage`, such as a saved theme, during render
- invalid nesting like `<div>` inside `<p>`, which the browser rearranges
- browser extensions that change the page

**Fixes**
- Render the same thing on both sides, then update in an effect if it's client-only.
- Use `useId` for generated ids.
- Use `useSyncExternalStore` with a server snapshot for browser values.
- `suppressHydrationWarning` is for a single unavoidable difference, such as a timestamp. It only applies one level deep.

**Why it matters:** when React can't match, it discards the server HTML up to the nearest `Suspense` boundary and renders again on the client. You lose the speed that SSR gave you.

=== theory | react | hard | react-19,data-fetching
# What does the use() API do, and does it replace useEffect or TanStack Query?
`use` reads a promise or a context during render. With a promise, the component suspends until it resolves, and a rejection goes to the nearest error boundary. Unlike hooks, it can be called inside conditions and loops.

```tsx
function Comments({ commentsPromise }) {
  const comments = use(commentsPromise);
  return comments.map((c) => <p key={c.id}>{c.text}</p>);
}

<Suspense fallback={<Skeleton />}>
  <Comments commentsPromise={commentsPromise} />
</Suspense>
```

It works in Client Components as well as Server Components. A common pattern is to start the promise in a Server Component and read it with `use` in a Client Component. In a Server Component itself, `await` is normally the better choice.

**The trap:** don't create the promise during a client render. A new promise on each render suspends again and again. It must come from a cache, a framework or a Server Component.

**It replaces neither:**
- TanStack Query adds caching, refetching, retries and invalidation. `use` has none of these.
- `useEffect` is for synchronising with external systems such as timers, sockets and DOM libraries.

=== theory | react | medium | react-19,forms
# What are Actions in React 19, and what do useActionState and useFormStatus do?
An Action is an async function run inside a transition. React tracks the pending state, sends errors to error boundaries and resets uncontrolled forms after success. You can pass one directly to a form.

```tsx
async function save(prevState, formData) {
  const result = await updateName(formData.get('name'));
  return result.ok ? { message: 'Saved' } : { message: result.error };
}

function NameForm() {
  const [state, formAction, isPending] = useActionState(save, { message: '' });
  return (
    <form action={formAction}>
      <input name="name" />
      <SubmitButton />
      <p aria-live="polite">{state.message}</p>
    </form>
  );
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return <button disabled={pending}>{pending ? 'Saving…' : 'Save'}</button>;
}
```

- **useActionState** holds the last result and the pending flag, replacing several `useState` calls.
- **useFormStatus** reads the parent form's status without props. It must be called in a component rendered inside the form, not the one that renders the form.

Combined with Server Functions, these forms can submit before the JavaScript has loaded.

=== theory | react | hard | react-19,optimistic-ui
# How does useOptimistic work, and what happens when the request fails?
`useOptimistic` shows a temporary value while an Action is running. When the Action ends, React drops the temporary value and shows the real state again. That is why you don't write rollback code: if the real state never changed, the UI returns to it.

```tsx
function LikeButton({ post, onLike }) {
  const [likes, addLike] = useOptimistic(post.likes, (n) => n + 1);

  function handleClick() {
    startTransition(async () => {
      addLike();
      try {
        await onLike(post.id); // updates post.likes on success
      } catch {
        toast.error('Could not save your like');
      }
    });
  }

  return <button onClick={handleClick}>{likes} likes</button>;
}
```

**Details to know**
- The setter must be called inside an Action or `startTransition`.
- Success must update the real state before the Action finishes, or the value flickers back.
- Always tell the user about a failure. A like that silently disappears looks like a bug.

**When not to use it:** payments, deletes that can't be undone, or anything likely to be rejected. Showing success and then taking it back is worse than a short wait.

=== theory | react | hard | react-19,hooks
# What problem does useEffectEvent solve?
Sometimes an effect needs the latest value of something without re-running when it changes. Here the chat should reconnect when `roomId` changes, but not when the theme does:

```tsx
function Chat({ roomId, theme }) {
  const onConnected = useEffectEvent(() => {
    showNotification('Connected', theme); // always the latest theme
  });

  useEffect(() => {
    const connection = connect(roomId);
    connection.on('connected', () => onConnected());
    return () => connection.disconnect();
  }, [roomId]);
}
```

Before React 19.2 the choices were poor: add `theme` and reconnect on every theme change, disable the lint rule and risk a stale value, or copy the value into a ref by hand.

**Rules**
- Only call it from inside effects.
- Don't pass it to other components or hooks.
- Leave it out of the dependency array.

**Don't use it to silence the linter.** If a change to a value should re-run the effect, it's a dependency.

=== theory | react | medium | hooks,effects
# When should you not use useEffect?
Effects are for keeping something outside React in sync: a socket, a timer, a map widget. If no external system is involved, there is usually a simpler option.

- **Calculating from props or state:** do it during render.
- **Responding to a click or submit:** do it in the event handler, where you know what happened.
- **Resetting state when a prop changes:** give the component a `key`.
- **Telling a parent about a change:** call the callback in the same handler that sets the state.
- **Chains of effects that set each other's state:** work out the next state in one handler or reducer.

```tsx
// Extra render, and fullName is briefly out of date
const [fullName, setFullName] = useState('');
useEffect(() => setFullName(`${first} ${last}`), [first, last]);

// Correct
const fullName = `${first} ${last}`;
```

Fetching in an effect works, but you have to handle races, caching and errors yourself. A router loader or query library is usually the better choice.

=== theory | react | medium | hooks,effects
# What is the difference between useEffect, useLayoutEffect and useInsertionEffect?
All three run after React has worked out the changes. They differ in timing.

1. **useInsertionEffect** runs before layout effects. It exists for CSS-in-JS libraries to insert `<style>` rules. Application code shouldn't need it.
2. **useLayoutEffect** runs after the DOM is updated and before the browser paints. It blocks painting.
3. **useEffect** normally runs after the paint, so it doesn't delay what the user sees.

Use `useLayoutEffect` when you measure the DOM and then change it, such as positioning a tooltip. With `useEffect` the user would see it in the wrong place for one frame.

```tsx
useLayoutEffect(() => {
  const { height } = ref.current.getBoundingClientRect();
  setTooltipHeight(height); // re-renders before the paint
}, []);
```

**Precision point:** if an effect results from a discrete event such as a click, React may run `useEffect` before the paint. So don't rely on "always after paint".

Neither effect runs during server rendering.

=== theory | react | medium | strict-mode,effects
# Why does Strict Mode run effects twice in development?
In development, Strict Mode mounts each component, runs its effects, runs the cleanup, then runs the effects again. This checks that your cleanup really undoes the setup.

It matters because React may remove and restore a component while keeping its state. `<Activity>` does this when it hides and shows a screen. An effect with a missing cleanup would then subscribe twice.

Strict Mode also calls component bodies, state initialisers and updater functions twice, to reveal impure rendering.

```tsx
useEffect(() => {
  const socket = connect(roomId);
  return () => socket.close(); // without this, two connections stay open
}, [roomId]);
```

**Wrong fix:** a `didRun` ref that blocks the second run. It hides the bug and leaves the leak in place.

**Right fix:** write the missing cleanup. For work that should happen once per app load, run it outside the component. For something like a purchase, run it in the click handler.

None of this double-calling happens in production.

=== theory | react | medium | rendering,keys
# How does a key control state, and what goes wrong with index keys?
React matches children by their type and key. The same key in the same parent means the same component, so its state and DOM node are kept. A different key means unmount and start again.

**Index keys:** delete the first of three rows and the second row now has key `0`. React believes the last row was removed. Text in an uncontrolled input, focus and local state stay at the old position and appear next to the wrong data.

Index keys are safe only if the list never reorders, inserts or deletes, and its rows hold no state.

**Using a key on purpose:** change it to reset a component.

```tsx
// Switching user gives a fresh form with no reset effect
<ProfileForm key={user.id} user={user} />
```

**Another mistake:** `key={Math.random()}` remounts every row on every render. That loses focus and state, and it's slow. If the data has no id, generate one when the item is created, not while rendering.

=== theory | react | hard | rendering,state
# What happens if you call setState while rendering?
If a component sets **its own** state during render, React finishes that call, throws the output away and renders the component again immediately, before its children. With no condition, it repeats until React throws "Too many re-renders".

With a condition, it is a supported pattern for adjusting state when a prop changes:

```tsx
function List({ items }) {
  const [prevItems, setPrevItems] = useState(items);
  const [selected, setSelected] = useState(null);

  if (items !== prevItems) {
    setPrevItems(items);
    setSelected(null);
  }
  // ...
}
```

This is better than doing it in an effect, because children never render with the outdated selection. It's still a last resort. First try deriving the value, or resetting with a `key`.

Setting **another** component's state during render is an error. React warns "Cannot update a component while rendering a different component". Move it to an event handler or an effect.

**Typical accidental case:** `onClick={setOpen(true)}` calls the setter during render. It should be `onClick={() => setOpen(true)}`.

=== theory | react | hard | concurrency,hooks
# What is tearing, and how does useSyncExternalStore prevent it?
Tearing is when parts of the same screen show different versions of the same data. Concurrent rendering can pause partway through. If an external store changes during that pause, components rendered earlier have the old value and the later ones have the new value.

React state is safe because React controls when it changes. Anything outside React, such as a store, `localStorage` or `navigator.onLine`, needs `useSyncExternalStore`:

```tsx
function subscribe(callback) {
  window.addEventListener('online', callback);
  window.addEventListener('offline', callback);
  return () => {
    window.removeEventListener('online', callback);
    window.removeEventListener('offline', callback);
  };
}

const isOnline = useSyncExternalStore(
  subscribe,
  () => navigator.onLine, // browser snapshot
  () => true              // server snapshot
);
```

React checks the snapshot again before committing. If it has changed, React re-renders synchronously so everything agrees.

**Common bug:** `getSnapshot` must return the same reference when nothing has changed. Returning `{ ...state }` causes an infinite loop.

Most developers only meet this hook through Redux or Zustand, which use it internally.

=== theory | react | hard | system-design,lld
# Design a toast notification system. How would you structure it?
**API first.** Any code should be able to call `toast.success('Saved')`, including code outside components, such as an API client.

**State:** a small module-level store with `subscribe`, `add` and `dismiss`, read through `useSyncExternalStore`. Context also works but can't be called from outside React, and it re-renders its consumers with every toast.

```ts
interface Toast {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
  duration: number | null; // null = stays until dismissed
}
```

**Rendering:** one `<Toaster />` near the root, in a portal, so parent `overflow` and `z-index` can't hide it.

**Behaviour**
- show at most three or so, and queue the rest
- each toast manages its own timer, paused on hover and focus
- merge repeats of the same message rather than stacking them
- keep errors with an action until the user dismisses them

**Accessibility:** the container must be in the page before the first toast. Use `role="status"` for normal messages and `role="alert"` only for urgent ones. Don't move focus, and don't put essential information only in a toast.

**Clean-up:** clear the timer on unmount, and let the exit animation finish before removing the item.

=== theory | react | hard | system-design,lld
# Design a comment thread with nested replies. How do you structure the data and rendering?
**Store it flat and render it as a tree.** With nested objects, updating one deep reply means copying every ancestor. A normalised shape changes one entry:

```ts
interface CommentState {
  byId: Record<string, { id: string; parentId: string | null; text: string }>;
  childIds: Record<string, string[]>; // parent id -> reply ids
  rootIds: string[];
}
```

**Recursive component:** each comment takes an id and reads only its own data.

```tsx
const Comment = React.memo(function Comment({ id }) {
  const comment = useComment(id);
  const replies = useReplyIds(id);
  return (
    <li>
      <p>{comment.text}</p>
      {replies.length > 0 && (
        <ul>{replies.map((r) => <Comment key={r} id={r} />)}</ul>
      )}
    </li>
  );
});
```

**Scale**
- load top-level comments in pages, and replies when expanded
- limit visual indentation after four or five levels, or phones run out of width
- virtualise only if hundreds are visible, since nested rows of varying height make it difficult

**Edge cases to raise:** a deleted parent stays as "Comment deleted" so its replies survive. A new comment gets a temporary id that is swapped for the server's id. Collapsed state is local to each comment.

=== theory | react | hard | system-design,lld
# Design a data table with sorting, filtering and pagination. What are the key decisions?
**The first decision is where the work happens.** Up to a few thousand rows, the client can sort and filter. Beyond that, do it on the server. Don't mix them: sorting only the current page on the client gives wrong results.

**State:** keep sort, filters and page in the URL, so refresh, back and shared links work. Rows are derived or fetched from it.

```ts
const query = { sort: 'name', dir: 'asc', status: 'active', page: 2 };
useQuery({
  queryKey: ['users', query],
  queryFn: () => getUsers(query),
  placeholderData: keepPreviousData, // no flash between pages
});
```

**Structure:** separate the logic from the markup. A headless hook (yours or TanStack Table) returns rows and handlers. Columns are described as data: `{ key, header, sortable, render }`.

**Details that get missed**
- changing a filter resets the page to 1
- offset pages skip or repeat rows when data changes, so use a cursor for live data
- selection is stored by row id, not index
- a sort needs a tie-breaker, or equal rows move between pages

**Accessibility:** use a real `<table>`, sort buttons inside `<th>`, and `aria-sort` on the active column.

=== theory | react | hard | system-design,lld
# How would you build a live chat in React?
**Transport:** WebSocket for two-way messages. Polling is acceptable for low traffic. Server-Sent Events suit one-way updates.

**Keep the socket outside the component tree.** One module or provider owns the connection, and components subscribe. A socket opened in a message list closes when the user changes tab.

**Sending a message**
1. add it at once with a client-generated id and status `sending`
2. send it with that id
3. on acknowledgement, attach the server's id and time
4. on failure, mark it `failed` and offer a retry

The client id also lets the server and UI ignore duplicates after a retry.

**Reconnecting:** use exponential backoff with random jitter, so thousands of clients don't return at once. Then request everything after the last message id you received. Skipping that step is the most common cause of missing messages.

**Rendering**
- group bursts of incoming messages into one state update
- virtualise long histories, and load older ones on scroll-up without moving the reader's position
- scroll to the bottom only if the user is already there; otherwise show "New messages"

**Typing indicators:** throttle sending to about once every three seconds, and expire them on the receiving side in case the "stopped" event never arrives.

=== theory | react | medium | dom,accessibility
# How do you close a modal on an outside click but not an inside click?
The simplest way is to compare targets on the backdrop. No `stopPropagation` is needed:

```tsx
<div
  className="backdrop"
  onMouseDown={(e) => {
    if (e.target === e.currentTarget) onClose();
  }}
>
  <div role="dialog" aria-modal="true" aria-labelledby="title">…</div>
</div>
```

**Why `mousedown` and not `click`?** If a user selects text inside and releases the mouse over the backdrop, `click` fires on the backdrop and the modal closes unexpectedly.

For a dropdown with no backdrop, listen on `document` and check `ref.current.contains(e.target)`. Remove the listener in the cleanup.

**Portals:** React events bubble through the React tree, not the DOM tree. A click in a portalled modal still reaches `onClick` handlers on its React parents.

**A complete modal also needs:** Escape to close, focus moved inside on open and returned on close, Tab kept inside, and no background scrolling. The native `<dialog>` element with `showModal()` provides most of this.

=== theory | react | hard | accessibility
# What does an accessible autocomplete need beyond keyboard support?
Arrow keys alone aren't enough. A screen reader also has to be told what is happening. This is the ARIA combobox pattern:

```tsx
<label htmlFor="city">City</label>
<input
  id="city"
  role="combobox"
  aria-expanded={open}
  aria-controls="city-list"
  aria-autocomplete="list"
  aria-activedescendant={activeId}
/>
<ul id="city-list" role="listbox">
  <li id="city-0" role="option" aria-selected={active === 0}>Kochi</li>
</ul>
```

- **Focus stays in the input.** `aria-activedescendant` points to the highlighted option, so the user can keep typing.
- **Keys:** arrows move, Enter selects, Escape closes, and Tab leaves without getting trapped.
- **Announce results:** a polite live region says "5 results" or "No results". Debounce it, or it interrupts on every keystroke.
- **Loading and errors** must be announced too, not only shown.
- **Don't rely on colour alone** for the active option, and scroll it into view.
- **Pointer use:** act on `mousedown` or prevent its default, because the input's `blur` can close the list before `click` fires.

In practice, use a tested library such as React Aria or Downshift. Test with VoiceOver and NVDA, since automated tools find only some of these problems.

=== theory | react | medium | forms
# Why do large forms get slow, and how does React Hook Form help?
In a fully controlled form, each keystroke sets state in the form component, which re-renders every field. That's fine for five fields and noticeable with fifty, especially with validation running on each change.

React Hook Form keeps values in the DOM through refs (uncontrolled inputs). Typing doesn't re-render the form. Components subscribe only to what they read, such as one field's error.

```tsx
const { register, handleSubmit, formState: { errors } } = useForm({
  resolver: zodResolver(schema),
});

<form onSubmit={handleSubmit(onSave)}>
  <input {...register('email')} aria-invalid={!!errors.email} />
  {errors.email && <p role="alert">{errors.email.message}</p>}
</form>
```

**Trade-offs**
- Custom inputs such as date pickers need the `Controller` wrapper.
- `watch()` at the top of the form brings the re-renders back. Use `useWatch` in a small component.
- One schema gives you validation and TypeScript types together. The server must still validate.

For a login form, `useState` or a plain form Action is enough. Moving each field's state into its own component also fixes many slow forms with no library.

=== theory | react | hard | security
# How can a React app still be vulnerable to XSS?
React escapes text placed in JSX, which stops the most common attack. These gaps remain:

- **dangerouslySetInnerHTML** with user or CMS content. Clean it first with a library such as DOMPurify.
- **URLs:** `<a href={user.website}>` may contain `javascript:`. Allow only `https:`, `http:` and `mailto:`.
- **Direct DOM access** through refs, such as `ref.current.innerHTML = value`.
- **Server-rendered state:** putting `JSON.stringify(state)` in a `<script>` tag lets `</script>` in the data break out. Escape `<`.
- **Dependencies:** a compromised package runs with full access to the page.

**Limit the damage**
- set a Content Security Policy that uses nonces and doesn't allow `unsafe-inline`
- keep session tokens in `HttpOnly` cookies so scripts can't read them
- audit and pin dependencies

**Other points a senior should raise:** anything in the bundle is public, including `VITE_` and `NEXT_PUBLIC_` variables. Hiding a button isn't authorisation. The server must check every request.

=== theory | react | hard | architecture,micro-frontends
# When would you use micro-frontends, and what do they cost?
Micro-frontends split one product into parts that separate teams build and deploy independently. They solve an **organisational** problem: many teams blocking each other on one release. They don't make an app faster.

**Good reasons**
- several teams need their own release schedules
- a legacy app is being replaced one section at a time

**Costs**
- duplicated libraries, unless you share them and then coordinate versions
- React must be a single shared instance, or hooks fail
- inconsistent design without a strong shared design system
- harder local development, testing and debugging across boundaries
- one team's broken deploy can affect everyone's page

**Options**
- **Module Federation:** loads other builds at runtime, with shared dependencies
- **Route-based split:** each path is a separate app. The simplest, with a full page load between sections.
- **iframes:** strong isolation, poor experience

Keep communication small: the URL, custom events and a typed contract. Avoid a shared global store.

**Often the better answer:** a monorepo with clear module boundaries and code owners. It gives most of the independence without the runtime complexity.

=== theory | react | hard | performance,web-vitals
# How do Core Web Vitals relate to decisions in a React app?
There are three, measured at the 75th percentile of real visits:

**LCP (Largest Contentful Paint), good at 2.5 s or less.** Client-only rendering shows nothing until the JavaScript has loaded and run. Use SSR or static rendering, preload the main image, and don't lazy-load it.

**INP (Interaction to Next Paint), good at 200 ms or less.** Long renders block the response to a click. Split long tasks, use `useTransition` for heavy updates, virtualise lists and delay third-party scripts.

**CLS (Cumulative Layout Shift), good at 0.1 or less.** Content that arrives late pushes the page around. Set image dimensions, make skeletons the same size as the content, and reserve space for banners.

**Measuring**
- Field data (the `web-vitals` library, Chrome UX Report) shows what users experience
- Lab data (Lighthouse, Performance panel) helps you find the cause

A Lighthouse score of 100 on a fast laptop says little about a mid-range phone. Note too that Lighthouse can't measure INP without a user, so it reports Total Blocking Time as a stand-in.

=== theory | react | medium | testing
# How do you decide what to cover with unit, integration and end-to-end tests?
Ask which test would catch the failure at the lowest cost.

- **Unit tests** for logic with many cases: price rules, date handling, reducers. Fast and precise.
- **Integration tests** for components working together. Render a screen with React Testing Library, fake the network with MSW, and act as a user would. This is where most React tests should be.
- **End-to-end tests** with Playwright or Cypress for the few journeys that must not break, such as sign-in and checkout. They're realistic, but slower and more fragile.

```tsx
test('shows an error when saving fails', async () => {
  server.use(http.post('/api/profile', () => new HttpResponse(null, { status: 500 })));
  render(<ProfilePage />);
  await userEvent.click(screen.getByRole('button', { name: /save/i }));
  expect(await screen.findByRole('alert')).toHaveTextContent(/could not save/i);
});
```

**Principles**
- test what the user sees, not internal state. A refactor shouldn't break tests.
- find elements by role and name. If you can't, a screen reader probably can't either.
- every fixed bug gets a test
- fix or remove flaky tests, because a suite people ignore protects nothing

Coverage shows what isn't tested. It doesn't show that the rest is tested well.

=== theory | react | medium | architecture,components
# What makes a component API reusable at scale?
**Accept content rather than adding flags.** A growing list of booleans is a warning sign:

```tsx
// Hard to extend, and allows contradictory combinations
<Card title="Plan" showIcon isCompact hasFooter footerText="Buy" />

// Flexible
<Card>
  <Card.Header icon={<Star />}>Plan</Card.Header>
  <Card.Footer><Button>Buy</Button></Card.Footer>
</Card>
```

**Guidelines**
- use one `variant="danger"` prop instead of `isDanger` and `isPrimary`, so invalid mixes can't be written
- extend the native element's props and pass the rest through, so `aria-*`, `type` and `ref` work
- support controlled and uncontrolled use: `value` with `onChange`, or `defaultValue`
- keep data fetching and business rules out of shared components
- build accessibility in, because consumers won't add it later

**Don't generalise too early.** Two similar components may change for different reasons. Wait for a third real use before extracting one, since the wrong abstraction costs more to remove than duplicated code.

Once other teams depend on it, treat it as a product: versioned changes, documented examples and a migration path.

=== theory | js | medium | async,fetch
# How does AbortController cancel a fetch request?
You create a controller, pass its `signal` to `fetch`, and call `abort()`. The browser stops the request and the promise rejects with an `AbortError`.

```js
const controller = new AbortController();

fetch('/api/report', { signal: controller.signal })
  .then((res) => res.json())
  .catch((err) => {
    if (err.name === 'AbortError') return; // expected, not a failure
    showError(err);
  });

controller.abort();
```

**Useful details**
- A controller works once. After `abort()`, create a new one.
- One signal can cancel several requests, and event listeners: `addEventListener('scroll', fn, { signal })`.
- `AbortSignal.timeout(5000)` adds a timeout. It rejects with `TimeoutError`, not `AbortError`.
- `AbortSignal.any([a, b])` combines signals.

**The important limit:** aborting stops the client from waiting. The server may already have done the work, so cancelling a POST doesn't undo it.

=== theory | js | medium | async,fetch
# Why does reading a fetch response take two awaits?
Because the response arrives in two stages.

```js
const res = await fetch('/api/users'); // headers have arrived
const data = await res.json();         // body has been read and parsed
```

The first promise resolves once the status and headers are in, while the body may still be downloading. That lets you check `res.ok` early and avoid downloading a body you don't need.

**Two frequent mistakes**
- `fetch` doesn't reject on 404 or 500, only on network failures. Check `res.ok` yourself.
- The body can be read only once. Use `res.clone()` if two places need it.

**Reading in chunks:** `res.body` is a stream, which is how AI chat replies appear word by word.

```js
const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
while (true) {
  const { value, done } = await reader.read();
  if (done) break; // the whole response has arrived
  append(value);
}
```

`done: true` tells you the response is complete. A chunk can end anywhere, even in the middle of a JSON object, so buffer until you have a full message.

=== theory | js | medium | objects
# How do you make only one property of an object immutable?
Use `Object.defineProperty` with `writable: false`. `Object.freeze` isn't suitable, because it locks every property.

```js
const user = { id: 7, name: 'Asha' };

Object.defineProperty(user, 'id', {
  writable: false,     // can't be reassigned
  configurable: false, // can't be deleted or redefined
});

user.name = 'Ravi'; // works
user.id = 9;        // ignored, or a TypeError in strict mode
```

**Details**
- On an existing property, attributes you leave out keep their values. On a new property they default to `false`, so it is also hidden from `Object.keys`.
- It is shallow. If the property holds an object, that object's contents can still change.
- ES modules and classes are always strict, so there you get the error.

**Alternatives:** a getter with no setter, or a private `#id` field with a public getter. In TypeScript, `readonly` only checks at compile time and does nothing at runtime.

=== theory | js | medium | data-structures
# When would you use a Map instead of a plain object?
Use a `Map` when keys are added and removed while the program runs. Use an object for a fixed, known shape.

**What Map gives you**
- keys of any type, including objects. Object keys become strings, so `obj[1]` and `obj['1']` are the same.
- a direct `size`
- iteration in insertion order. Objects move integer-like keys to the front.
- no inherited keys. With `{}`, a user-supplied key such as `constructor` already exists.
- better performance with frequent adds and deletes

```js
const visits = new Map();
for (const page of log) {
  visits.set(page, (visits.get(page) ?? 0) + 1);
}
```

**What objects do better**
- `JSON.stringify` works. A Map becomes `{}` unless you convert it with `Object.fromEntries(map)`.
- destructuring, literals and TypeScript types are simpler

**In React:** calling `map.set()` on a Map in state keeps the same reference, so React won't re-render. Copy it first: `setItems(new Map(items).set(id, item))`.

=== theory | ts | hard | validation,api
# How do you make sure an API response really matches its TypeScript type?
TypeScript types disappear when the code is compiled. `as User` is a promise you make to the compiler, and nothing checks it. If the backend renames a field, the failure appears later in some unrelated component.

Validate at the boundary and derive the type from the schema:

```ts
import { z } from 'zod';

const User = z.object({
  id: z.number(),
  email: z.string(),
  role: z.enum(['admin', 'member']),
});
type User = z.infer<typeof User>;

async function getUser(id: number): Promise<User> {
  const res = await fetch(`/api/users/${id}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return User.parse(await res.json()); // throws at the source
}
```

The rest of the app can now trust the type, and there is a single definition.

**Handling failures:** `safeParse` returns a result instead of throwing. Report the mismatch to your error tracker so you notice contract changes.

**Alternative:** generate types from an OpenAPI or GraphQL schema. That keeps the types correct at build time, but it still doesn't check what the server actually sends. Validate as well wherever you don't control the API.

=== theory | node | medium | express,error-handling
# How do you handle errors in async Express middleware?
It depends on the version.

**Express 4** ignores the promise a handler returns. A rejection never reaches the error handler, so the request hangs. You must pass it on:

```js
const wrap = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

app.get('/users/:id', wrap(async (req, res) => {
  const user = await findUser(req.params.id);
  if (!user) throw new NotFoundError('User not found');
  res.json(user);
}));
```

**Express 5** forwards rejected promises to `next` automatically, so no wrapper is needed.

In both versions, use one central error handler, registered last. The four parameters are what identify it as an error handler:

```js
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err.status ?? 500;
  if (status >= 500) logger.error({ err, path: req.path });
  res.status(status).json({
    error: status >= 500 ? 'Something went wrong' : err.message,
  });
});
```

- Don't send stack traces or database messages to the client.
- Errors thrown inside a callback such as `setTimeout` escape both versions. Wrap it in a promise or call `next(err)`.

=== theory | node | hard | resilience,microservices
# What is a circuit breaker, and when do you need one?
When a service you depend on slows down, your requests to it pile up and hold connections and memory. Soon your own service is failing too. A circuit breaker stops calling a dependency that keeps failing.

**Three states**
1. **Closed:** calls pass through, and failures are counted.
2. **Open:** too many failures. Calls fail immediately, or use a fallback, without reaching the service.
3. **Half-open:** after a pause, a few trial calls go through. Success closes the circuit; failure opens it again.

```js
import CircuitBreaker from 'opossum';

const breaker = new CircuitBreaker(getRecommendations, {
  timeout: 2000,
  errorThresholdPercentage: 50,
  resetTimeout: 10_000,
});
breaker.fallback(() => []); // the page works without them
```

**Use it with**
- **timeouts**, which come first. Without one, a slow call never counts as a failure.
- **retries** with exponential backoff and jitter, only for operations that are safe to repeat. Retrying a struggling service without limits makes the outage worse.
- **bulkheads**, so one dependency can't use every connection

Count only failures that show poor health. A 404 or a validation error shouldn't open the circuit.

=== theory | html | medium | performance,resource-hints
# What is the difference between preload, prefetch and preconnect?
All three are hints on `<link>` that tell the browser about something before it would find it.

```html
<link rel="preload" href="/fonts/inter.woff2" as="font" type="font/woff2" crossorigin>
<link rel="prefetch" href="/checkout.js">
<link rel="preconnect" href="https://api.example.com">
```

- **preload:** needed for this page. Fetched soon, at high priority. Good for a font or hero image that the browser discovers late.
- **prefetch:** probably needed for the next page. Fetched at low priority when the browser is idle.
- **preconnect:** open the connection now (DNS, TCP and TLS), with no download. Good for an origin you'll call shortly.

**Common mistakes**
- Preloading too much. If everything is a priority, nothing is, and it competes with critical CSS.
- Leaving out `as`, or leaving `crossorigin` off a font. Either can cause the file to download twice.
- Preconnecting to many origins. Two or three is a sensible limit.

For ES modules use `modulepreload`, which also parses the module. For an image that is already in the HTML, `fetchpriority="high"` is usually enough.

=== theory | html | medium | pwa,service-worker
# What makes a web app a PWA, and what does the service worker do?
A Progressive Web App is a website that can be installed and can keep working on a poor connection or none. It needs HTTPS and a **web app manifest** with its name, icons, start URL and display mode. Offline support comes from a **service worker**.

A service worker is a script that runs separately from the page, sits between the app and the network, and can answer requests from a cache. It has no access to the DOM.

**Caching strategies**
- **Cache first:** hashed JS, CSS and fonts, which never change
- **Network first:** HTML and data that should be fresh, with the cache as a backup
- **Stale while revalidate:** show the cached copy now, and update it for next time

**Life cycle:** install, wait, activate. A new version waits until all tabs using the old one are closed. That is why users can stay on an old version after a deploy. Show an "Update available" prompt instead of forcing `skipWaiting`, which can mix old pages with new assets.

**Be careful with**
- caching HTML cache-first, which can leave users unable to get a fix
- caching private API responses on shared devices

Use Workbox rather than writing the caching code by hand.

=== theory | css | medium | performance,animation
# Why are transform and opacity the preferred properties to animate?
To update the screen, the browser may go through three steps:

1. **Layout** (reflow): work out sizes and positions
2. **Paint:** draw the pixels
3. **Composite:** combine the layers

Changing `width`, `top` or `margin` starts at layout, which can affect many other elements. Changing `background-color` starts at paint. Changing `transform` or `opacity` on its own layer needs only the composite step. That can run on the compositor thread, so it stays smooth even when JavaScript is busy.

```css
/* Causes layout on every frame */
.panel { transition: left 200ms; }

/* Composite only */
.panel { transition: transform 200ms; }
.panel.open { transform: translateX(240px); }
```

**Layout thrashing** is the related JavaScript problem. Reading `offsetHeight` after changing a style forces an immediate layout. Doing that in a loop is slow, so do all the reads first and then all the writes.

**Don't add `will-change` everywhere.** Each layer uses memory. Apply it just before an animation and remove it afterwards.

Also respect `prefers-reduced-motion`.
