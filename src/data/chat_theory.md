=== theory | react | easy | fundamentals,jsx
# What is the difference between a React element, a component and an instance?
- **Component:** a function or class you write. It takes props and returns elements.
- **Element:** a plain, immutable object describing what should be on screen. JSX compiles to code that creates one.
- **Instance:** what React keeps for one rendered copy of a component, including its state. With function components you never touch it directly.

```jsx
function Button({ label }) {          // component
  return <button>{label}</button>;
}

const element = <Button label="Save" />; // element: { type: Button, props: { label: "Save" }, ... }
```

Creating an element does not run the component. React calls `Button` later, when it renders that element. This is why passing `<Button />` as a prop is cheap, and why you should not call `Button()` yourself: its Hooks would then belong to the component that called it.

=== theory | react | easy | fundamentals,react-dom
# What is the difference between React and ReactDOM?
`react` contains what is common to every platform: components, Hooks, context and element creation. It knows nothing about the browser.

`react-dom` is the renderer that turns elements into DOM nodes. React Native uses a different renderer with the same `react` package.

```jsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

createRoot(document.getElementById("root")).render(
  <StrictMode><App /></StrictMode>
);
```

`react-dom` also provides `createPortal` and `flushSync`, and `react-dom/server` renders to HTML. The older `ReactDOM.render` was removed in React 19 in favour of `createRoot`. Keep both packages on the same version, because a mismatch causes errors.

=== theory | react | medium | events
# What are synthetic events, and how does React event handling differ from HTML?
A synthetic event is React's wrapper around the browser event. It has the same interface in every browser, and the original is available as `event.nativeEvent`.

**Differences from inline HTML handlers**
- Names are camelCase: `onClick`, not `onclick`.
- You pass a function, not a string: `onClick={save}`. Writing `onClick={save()}` calls it during render.
- Returning `false` does nothing. Call `event.preventDefault()`.
- `onChange` on a text input fires on every keystroke, like the native `input` event.

**How it works:** React attaches most listeners once at the root container instead of on each node. Before React 17 they were attached to `document`.

**Common trap:** since handlers run at the root, a native listener on an element inside it runs before React's bubble handlers. Mixing the two makes `stopPropagation` behave in unexpected ways.

=== theory | react | easy | jsx,fundamentals
# What are Fragments, and why use one instead of a div?
A Fragment groups several children without adding a node to the DOM.

```jsx
function Columns() {
  return (
    <>
      <td>Name</td>
      <td>Age</td>
    </>
  );
}
```

A wrapping `<div>` here would be invalid inside a `<tr>`. Elsewhere an extra `div` can break flex or grid layouts, because the wrapper becomes the layout item instead of its children, and it makes the DOM deeper for no reason.

The short syntax `<>` takes no props. When mapping over a list, use the full form so you can set a key:

```jsx
{terms.map((t) => (
  <Fragment key={t.id}>
    <dt>{t.name}</dt>
    <dd>{t.meaning}</dd>
  </Fragment>
))}
```

=== theory | react | medium | redux,architecture
# What is the Flux pattern, and how does Redux differ from it?
Flux is Facebook's one-way data flow pattern: **action → dispatcher → store → view**. Views never change stores directly. They send an action, the dispatcher passes it to every store, and each store updates itself and notifies the views.

It was a response to MVC on the client, where models and views could update each other and a single change was hard to trace.

| | Flux | Redux |
|---|---|---|
| Stores | Several | One |
| Dispatcher | A separate object | None, `dispatch` is a store method |
| Updates | Stores change their own state | Pure reducers return new state |

Redux's three principles follow from this: a single source of truth, read-only state, and changes made by pure functions. Those are what make time-travel debugging possible.

=== theory | react | hard | redux,architecture
# How do you access the Redux store outside a component?
Hooks only work in components, but code such as an API client may need a token or need to dispatch a logout.

**Options, best first**
1. **Write a thunk or middleware.** It already receives `dispatch` and `getState`.
2. **Inject the store** into the module when the app starts:

```js
// api.js
let store;
export const injectStore = (s) => { store = s; };

api.interceptors.request.use((config) => {
  const token = store.getState().auth.token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// main.jsx
injectStore(store);
```

3. **Import the store directly.** It is the shortest, but it often creates a circular import: store → slice → api → store.

`getState()` is a snapshot, so read it when you need it instead of saving the result. On a server, a store shared at module level can leak one user's data to another, so create one per request.

=== theory | react | medium | patterns,architecture
# What are presentational and container components, and is the split still useful?
- **Presentational:** decides how things look. It gets data and callbacks through props and has no idea where they came from. It is often stateless.
- **Container:** decides how things work. It fetches data, reads the store and passes results down.

```jsx
function UserListContainer() {
  const { data = [] } = useUsers();
  return <UserList users={data} />;
}
```

Hooks replaced most of the reason for separate container components, because `useUsers()` can hold the logic without another layer in the tree.

The idea behind it still matters: a component that only takes props is easier to test, reuse and show in Storybook. Apply it where it helps rather than creating two files for everything.

=== theory | react | easy | props,composition
# What is the children prop, and when is it better than other props?
`children` is whatever you put between a component's tags. It can be text, elements, an array, a function or nothing.

```jsx
function Card({ title, children }) {
  return (
    <section>
      <h2>{title}</h2>
      {children}
    </section>
  );
}

<Card title="Profile"><Avatar user={user} /></Card>
```

**Why it helps**
- `Card` does not need to know about `Avatar`, so it stays reusable.
- `user` goes straight to `Avatar`, which avoids prop drilling.
- When `Card` updates its own state, elements passed as `children` keep the same reference, so React can skip them.

For more than one slot, pass elements as named props such as `header` and `footer`. Avoid `React.Children` and `cloneElement` where you can: they break when someone wraps a child in another component.

=== theory | react | easy | props,data-flow
# Why are props read-only, and how does a child change its parent's data?
Props belong to the parent. A component must be a pure function of its props and state, so changing props would make the output unpredictable and would be lost on the next render anyway. In development, React freezes the props object, so assigning to it throws in strict mode.

To change the data, the parent passes a callback:

```jsx
function Parent() {
  const [name, setName] = useState("Asha");
  return <NameField value={name} onChange={setName} />;
}

function NameField({ value, onChange }) {
  return <input value={value} onChange={(e) => onChange(e.target.value)} />;
}
```

**Common trap:** the freeze is shallow. `props.user.name = "x"` does not throw, but it silently changes the parent's object without a re-render.

=== theory | react | easy | state,immutability
# Why should you not mutate state directly?
React decides whether to re-render by comparing the old and new state with `Object.is`. If you change the existing object and set it again, the reference is the same, so React may skip the update.

```jsx
// Wrong: same array, so no re-render
items.push(item);
setItems(items);

// Right: new array
setItems((prev) => [...prev, item]);

// Nested: copy each level you change
setUser((u) => ({ ...u, address: { ...u.address, city: "Kochi" } }));
```

Mutation also breaks `React.memo`, `useMemo` and effect dependencies, which use the same comparison, and it changes what earlier renders see.

Watch for array methods that mutate: `sort`, `reverse` and `splice`. Use `toSorted`, `toReversed` and `toSpliced`, or copy first.

=== theory | react | medium | state,immutability,redux
# How does Immer let you write mutating code without mutating state?
Immer gives your function a **draft**, which is a Proxy around the current state. You change the draft, and Immer records what you touched and builds the next state from it.

```js
import { produce } from "immer";

const next = produce(state, (draft) => {
  draft.users[2].address.city = "Kochi";
});
```

Only the objects on the path to the change are copied. Everything else keeps its reference, so `React.memo` and selectors still work. This is called structural sharing. If nothing changed, you get the original object back.

Redux Toolkit uses Immer inside `createSlice`, which is why `state.count += 1` is safe there and wrong elsewhere.

**Common traps**
- Mutate the draft or return a new value, not both.
- `state = newValue` only reassigns a variable. Use `return newValue`.
- Logging a draft shows a Proxy. Use `current(draft)`.

=== theory | react | medium | rendering,class-components
# Can you re-render a component without changing its state?
A component also re-renders when its parent renders or when a context it reads changes. To force it directly:

```jsx
// Class component
this.forceUpdate(); // skips shouldComponentUpdate

// Function component
const [, forceRender] = useReducer((n) => n + 1, 0);
```

Needing this usually means the screen depends on something React does not know about. Better fixes:

- **The value is in a ref or a mutable object:** move it to state.
- **The value lives in an outside store or browser API:** subscribe with `useSyncExternalStore`.
- **You want to reset the component:** change its `key`.

In an interview, naming the cause matters more than knowing `forceUpdate`.

=== theory | react | easy | types,props
# What happened to PropTypes, and what should you use instead?
`prop-types` checked prop values at runtime and logged a warning in development. In React 19 those checks were removed: `propTypes` on a component is silently ignored. `defaultProps` was also removed for function components, in favour of default parameters.

```tsx
type ButtonProps = {
  label: string;
  size?: "sm" | "lg";
};

function Button({ label, size = "sm" }: ButtonProps) {
  return <button className={size}>{label}</button>;
}
```

TypeScript finds mistakes while you write instead of when the code runs. It does not exist at runtime though, so data from an API still needs a runtime check such as Zod.

**Common trap:** default parameters apply only to `undefined`. Passing `null` keeps `null`.

=== theory | react | easy | hooks,refs
# What is the difference between useState and useRef?
| | `useState` | `useRef` |
|---|---|---|
| Changing it re-renders | Yes | No |
| New value is visible | On the next render | Immediately |
| Read during render | Yes | No, apart from one-time setup |

**Rule:** if the value appears on screen, use state. If only your code needs it, use a ref.

Production uses for refs: focusing or measuring a DOM node, holding a timer or `AbortController`, keeping a third-party widget instance, or reading the latest value inside an old callback.

```jsx
const timer = useRef(null);

const start = () => { timer.current = setInterval(tick, 1000); };
const stop = () => clearInterval(timer.current);
```

A plain `let` in the component body would not work, because it is created again on every render.

=== theory | react | medium | hooks
# What are the rules of Hooks, and why do they exist?
1. Call Hooks only at the top level, never inside a condition, loop, nested function or after an early return.
2. Call them only from function components or other Hooks.

**Why:** React does not know your variable names. It stores Hook state as an ordered list for each component and matches it by call order. If a condition skips one Hook, every later Hook would read the wrong slot.

```jsx
// Wrong
if (user) {
  useEffect(() => track(user.id), [user]);
}

// Right: put the condition inside
useEffect(() => {
  if (user) track(user.id);
}, [user]);
```

`use()` is the exception: it can be called inside conditions and loops, though still only from a component or Hook. `eslint-plugin-react-hooks` checks these rules, so keep it turned on.

=== theory | react | easy | fundamentals
# What are the limitations of React?
- **It only covers the view.** Routing, data fetching and forms need other libraries or a framework, so teams must choose and maintain them.
- **Client rendering is slow to show content.** The browser downloads and runs JavaScript first, which hurts slow devices and can hurt SEO. Server rendering fixes this at the cost of complexity.
- **Re-rendering is easy to get wrong.** Updates run from the changed component downwards, so careless state placement causes wasted work. The React Compiler reduces this.
- **Hooks have sharp edges:** stale closures, dependency arrays and effects that run too often.
- **The ecosystem changes quickly,** so older advice goes out of date.

A good answer also says when React is a poor choice: a mostly static site, for example, is faster and simpler with plain HTML or a tool such as Astro.

=== theory | react | easy | fundamentals,comparison
# How is React different from Angular?
| | React | Angular |
|---|---|---|
| Type | UI library | Full framework |
| Language | JavaScript or TypeScript | TypeScript |
| Templates | JSX | HTML templates with directives |
| Data binding | One-way | One-way, with two-way through `[(ngModel)]` |
| Updates | Re-render and compare a virtual tree | Change detection, now with signals |
| Built in | Components and state | Router, HTTP client, forms, dependency injection |

**Choosing:** Angular gives a large team one agreed way to do things. React gives more freedom, a larger ecosystem and React Native, but the team must set its own conventions.

Avoid saying one is simply faster. For most apps, how the code is written matters far more than the framework.

=== theory | react | medium | testing
# What replaced ReactTestUtils, and what does act() do?
`react-dom/test-utils` was removed in React 19 apart from `act`, which now comes from `react`. Use **React Testing Library** instead. It tests what the user sees rather than component internals.

`act()` makes sure all state updates, effects and DOM changes are finished before you check the result.

```jsx
render(<Counter />);
await userEvent.click(screen.getByRole("button", { name: /add/i }));
expect(screen.getByText("Count: 1")).toBeInTheDocument();
```

Testing Library wraps `render`, `userEvent` and `findBy` queries in `act` for you.

**If you see "not wrapped in act(...)":** something updated state after your test stopped watching, usually a request finishing. Wait for the result with `await screen.findByText(...)` instead of adding `act` by hand.

=== theory | react | medium | tooling,build
# What do Babel and a bundler such as Webpack or Vite do in a React app?
Browsers cannot read JSX, and shipping hundreds of separate modules is slow.

- **Compiler (Babel, SWC, esbuild):** changes the syntax. JSX becomes function calls, TypeScript types are removed and newer syntax is converted for older browsers.
- **Bundler (Webpack, Rollup, Vite):** follows your imports, joins modules into a few files, splits chunks, removes unused code, handles CSS and images, and adds hashes to file names for caching.

```jsx
<h1 className="title">Hi</h1>
// becomes
_jsx("h1", { className: "title", children: "Hi" });
```

This automatic JSX transform is why you no longer need `import React` in each file.

Vite feels faster in development because it serves source files as native ES modules and compiles only what the page asks for, instead of bundling the whole app first.

=== theory | react | easy | tooling,setup
# Create React App is deprecated. How do you start a React project now?
Create React App and its `react-scripts` package, which hid the Webpack, Babel and Jest setup, were deprecated in February 2025.

- **Vite**, for a client-rendered app such as a dashboard behind a login.
- **A framework** such as Next.js or React Router's framework mode, when you need server rendering, SEO or server-side data.

```bash
npm create vite@latest my-app -- --template react-ts
```

**Changing the dev server port:** CRA used 3000 and read the `PORT` variable. Vite uses 5173:

```js
export default defineConfig({
  plugins: [react()],
  server: { port: 3000 },
});
```

**When migrating from CRA:** move `index.html` to the project root, rename `REACT_APP_*` variables to `VITE_*`, and read them from `import.meta.env`.

=== theory | react | medium | class-components,performance
# What does shouldComponentUpdate do, and what replaces it in function components?
It is a class method that runs before a re-render caused by new props or state. Returning `false` skips that render.

```jsx
class Price extends React.Component {
  shouldComponentUpdate(nextProps) {
    return nextProps.amount !== this.props.amount;
  }
  render() { return <b>{this.props.amount}</b>; }
}
```

- `PureComponent` does the same with a shallow comparison of all props and state.
- `React.memo` is the function component version, but it only compares **props**.

The optional second argument of `React.memo` works the other way round: return `true` when the props are **equal**, which skips the render.

It is a performance hint, not a way to control behaviour. A comparison that forgets a prop leaves old data on screen.

=== theory | react | medium | routing,keys
# Why does a page keep its old state when only the route parameter changes?
Going from `/users/1` to `/users/2` matches the same route, so React sees the same component in the same place and keeps its state. A half-filled form or an old tab selection stays on screen for the new user.

Give the component a key based on the parameter:

```jsx
function UserPage() {
  const { id } = useParams();
  return <UserEditor key={id} userId={id} />;
}
```

A new key makes React unmount the old editor and mount a new one with fresh state.

If you only need to refetch, put `id` in the query key or the effect's dependencies instead. Remounting everything also loses scroll position and focus, so put the key on the smallest part that needs a reset.

=== theory | react | easy | routing
# What changed between React Router v5 and v6?
| v5 | v6 and later |
|---|---|
| `<Switch>` | `<Routes>` |
| `component={Home}` | `element={<Home />}` |
| `useHistory()` | `useNavigate()` |
| `<Redirect to>` | `<Navigate to>` |
| `exact` | Matches exactly by default |

```jsx
<Routes>
  <Route path="/" element={<Layout />}>
    <Route index element={<Home />} />
    <Route path="users/:id" element={<User />} />
    <Route path="*" element={<NotFound />} />
  </Route>
</Routes>
```

- `history.push("/x")` is now `navigate("/x")`, and `history.replace` is `navigate("/x", { replace: true })`.
- Nested routes render in the parent's `<Outlet />`.
- The best match wins, whatever the order.
- Version 6.4 added data routers with `loader` and `action`, which fetch before the page renders.

=== theory | react | medium | hooks,debugging
# What is useDebugValue for?
It adds a label to a custom Hook in React DevTools. It has no effect on the app.

```jsx
function useOnlineStatus() {
  const online = useSyncExternalStore(subscribe, () => navigator.onLine);
  useDebugValue(online ? "Online" : "Offline");
  return online;
}
```

DevTools then shows `OnlineStatus: "Online"` instead of a bare value.

If formatting is slow, pass a function as the second argument. It only runs when someone inspects the component:

```jsx
useDebugValue(date, (d) => d.toISOString());
```

It is worth adding to Hooks in a shared library with complex internal state. For a simple app Hook it is noise.

=== theory | react | hard | suspense,concurrent
# How do you control the order in which several Suspense boundaries appear?
Separate boundaries appear as each one becomes ready, which can make the page jump around.

- **One boundary around everything:** all the content appears together, but waits for the slowest part.
- **Nested boundaries:** the outer content always appears before the inner content.
- **Fallbacks with a fixed size:** the order stays random, but nothing moves.

```jsx
<Suspense fallback={<PageSkeleton />}>
  <Header />
  <Suspense fallback={<FeedSkeleton />}>
    <Feed />
  </Suspense>
</Suspense>
```

`SuspenseList` was designed for this, with a `revealOrder` of `forwards`, `backwards` or `together`. It has only been available in experimental builds, so say that in an interview and do not plan production work around it.

When the content is already visible, wrap the update in `startTransition` so React keeps showing the old content instead of the fallback.

=== theory | react | medium | class-components
# Why do you call super(props) in a class component's constructor?
In a JavaScript subclass, `this` does not exist until `super()` has run. Using it earlier throws a `ReferenceError`. Passing `props` lets the base class set `this.props`, so you can read it inside the constructor.

```jsx
class Counter extends React.Component {
  constructor(props) {
    super(props);
    this.state = { count: props.start };
    this.add = this.add.bind(this);
  }
  add() { this.setState((s) => ({ count: s.count + 1 })); }
  render() { return <button onClick={this.add}>{this.state.count}</button>; }
}
```

With only `super()`, `this.props` is `undefined` in the constructor but works later, because React sets it after creating the instance.

The constructor is for initial state and binding methods. Class fields replace both: `state = { count: 0 }` and `add = () => { ... }`. Requests belong in `componentDidMount`.

=== theory | react | easy | data-flow,forms
# What is the difference between one-way and two-way data binding?
**One-way:** data goes from state to the screen, and changes come back only through an event you handle. This is React's model.

**Two-way:** the framework keeps the field and the variable in sync in both directions, as with `v-model` in Vue or `[(ngModel)]` in Angular.

```jsx
const [email, setEmail] = useState("");
<input value={email} onChange={(e) => setEmail(e.target.value)} />
```

React needs more code here, but every change goes through one visible place. You can validate, format or reject it there, and trace any value back to the update that caused it.

**Common trap:** `value` without `onChange` makes the field read-only. Use `defaultValue` if you want the DOM to keep the value.

=== theory | react | medium | debugging,tooling
# How do you debug a React application effectively?
Start with what kind of problem it is.

1. **It crashes:** read the first error and the component stack, not the last one.
2. **Wrong data on screen:** inspect props and state in React DevTools. Walk up the tree until the value is right. The bug is between those two components.
3. **Wrong data from the API:** check the Network tab before touching React code.
4. **Slow:** record it in the Profiler, and turn on "Record why each component rendered".
5. **An effect runs too often:** log its dependencies. Usually one is a new object each time.

Useful tools: conditional breakpoints, `debugger`, "Highlight updates" in DevTools, and `git bisect` for something that used to work.

Interviewers want to hear a method: reproduce it, narrow it down, test one idea at a time, then add a test so it cannot come back.

=== theory | react | easy | jsx,rendering
# What are the ways to render conditionally in JSX, and what can go wrong?
```jsx
if (loading) return <Spinner />;            // whole component

{isAdmin ? <AdminMenu /> : <UserMenu />}    // one or the other

{error && <Alert message={error} />}        // show or nothing

const VIEWS = { list: ListView, grid: GridView };  // several cases
const View = VIEWS[mode];
<View />
```

**The `&&` trap:** `{items.length && <List />}` prints `0` when the list is empty, because `0` is falsy but React still renders numbers. Write `items.length > 0 && ...`. The values `false`, `null`, `undefined` and `true` render nothing.

**State is lost** when the condition removes a component. To keep it, hide it with CSS or move the state up.

Never put a Hook after an early return.

=== theory | react | medium | styling,architecture
# How do you choose between CSS Modules, CSS-in-JS and utility classes?
| | Good at | Costs |
|---|---|---|
| CSS Modules | Plain CSS with scoped names and no runtime | Dynamic values need CSS variables |
| styled-components, Emotion | Styles based on props, kept with the component | Work at runtime, limited in Server Components |
| Tailwind | Fast to write, small CSS, consistent scale | Long class lists, a shared config to learn |

Runtime CSS-in-JS creates styles while rendering, which adds work and relies on context, so it only runs in Client Components. Tools such as vanilla-extract and Panda CSS move that work to build time. The styled-components team announced maintenance mode in 2025, which matters for new projects.

Whichever you choose, keep colours and spacing in shared design tokens. That is what makes a redesign or dark mode manageable.

=== theory | react | medium | state-management
# How does MobX differ from Redux?
**Redux:** state is one immutable tree. You dispatch an action, a reducer returns new state, and components choose what to read with selectors.

**MobX:** state is observable objects that you change directly. MobX records which values each component reads, and re-renders only those that used the changed value.

```js
class Cart {
  items = [];
  constructor() { makeAutoObservable(this); }
  get total() { return this.items.reduce((s, i) => s + i.price, 0); }
  add(item) { this.items.push(item); }
}

const CartTotal = observer(({ cart }) => <b>{cart.total}</b>);
```

**Trade-off:** MobX needs less code and gives precise updates without selectors. Redux is more explicit, with a log of every action that makes problems easier to trace in a big team.

**Common MobX trap:** forgetting `observer`, or destructuring values outside it, so the component never updates.

=== theory | react | medium | patterns,composition
# Why does React prefer composition over inheritance?
With inheritance, a component extends another and depends on its internals. A change in the base class can break every subclass, and a component cannot extend two bases.

With composition you build components from others through props and `children`:

```jsx
function Dialog({ title, children, actions }) {
  return (
    <div role="dialog" aria-label={title}>
      <h2>{title}</h2>
      {children}
      <footer>{actions}</footer>
    </div>
  );
}

function DeleteDialog({ onDelete }) {
  return (
    <Dialog title="Delete file?" actions={<button onClick={onDelete}>Delete</button>}>
      <p>You can't undo this.</p>
    </Dialog>
  );
}
```

`DeleteDialog` is a special case of `Dialog` without extending it. To share behaviour rather than markup, write a custom Hook.

The only class you normally extend is `React.Component`, mostly for error boundaries.

=== theory | react | medium | architecture,design-system
# What is component-driven development?
You build the UI from the smallest parts up: buttons and inputs, then form fields and cards, then whole sections, then pages. Each part is developed and tested on its own before it goes into a screen.

**In practice**
- Components are built in **Storybook**, with a story for each state: default, loading, error, empty and very long text.
- Those stories are used for visual, accessibility and interaction tests.
- Colours and spacing come from design tokens shared with the designers.

**Benefits:** states that are hard to reach in the real app are easy to see, work can happen in parallel, and the documentation is always current.

**Costs:** stories need upkeep, and it is tempting to generalise too early. Wait until something is used two or three times before making it shared.

=== theory | react | medium | integration,refs
# How do you add a charting library to a React app?
**If the library has React components** (Recharts, visx, Nivo), pass data as props.

**If it draws to the DOM itself** (Chart.js, D3, ECharts), give it a node through a ref and manage its lifecycle in effects:

```jsx
function SalesChart({ config, data }) {
  const canvas = useRef(null);
  const chart = useRef(null);

  useEffect(() => {
    chart.current = new Chart(canvas.current, config);
    return () => chart.current.destroy();
  }, [config]); // keep config stable, e.g. at module level

  useEffect(() => {
    chart.current.data = data;
    chart.current.update();
  }, [data]);

  return <canvas ref={canvas} role="img" aria-label="Sales by month" />;
}
```

**What interviewers look for**
- Destroying the chart on unmount. Without it, Strict Mode's second mount fails or leaks.
- Loading it with `React.lazy`, because chart libraries are large.
- Grouping data before drawing thousands of points.
- A text or table version for screen readers.

=== theory | react | hard | lld,performance
# How would you load and display a very long chat history?
Never load it all. Load the latest page and go backwards as the user scrolls up.

1. **Fetch with a cursor:** `GET /messages?before=<oldestId>&limit=50`. Page numbers shift when new messages arrive.
2. **Trigger it** with an `IntersectionObserver` on an element at the top of the list.
3. **Keep the scroll position.** Adding messages above pushes everything down. Measure `scrollHeight` before and after in `useLayoutEffect`, and add the difference to `scrollTop`.
4. **Virtualise** the list, so only visible messages are in the DOM. Heights vary, so measure each row and cache the result.
5. **New messages:** scroll down only if the user is already at the bottom. Otherwise show a "New messages" button.
6. **Store by id,** so a message that arrives both over the socket and in a page is not shown twice.

Apps such as WhatsApp also keep messages in a local database, so old chats open at once and only the changes are fetched. On the web that is IndexedDB.

=== theory | react | medium | lld,responsive,accessibility
# Design a responsive sidebar. What are the key decisions?
**Layout:** a fixed column on desktop and a drawer over the page on mobile. Do this with CSS media queries where possible, because choosing by `window.innerWidth` in JavaScript causes a flash and hydration mismatches.

**Data:** describe the menu as a tree and render it recursively:

```js
const menu = [
  { label: "Home", to: "/" },
  { label: "Reports", children: [{ label: "Sales", to: "/reports/sales" }] },
];
```

**State**
- The drawer being open is local state. Close it when the route changes.
- Which submenu is open should start from the current URL, so a refresh keeps the right section open.
- Save the collapsed setting in `localStorage`.

**Accessibility:** use `<nav>`, `aria-expanded` on submenu buttons and `aria-current="page"` on the active link. The mobile drawer should trap focus and close with Escape.

**Animation:** animate `transform`, not `width` or `left`, and respect `prefers-reduced-motion`.

=== theory | react | medium | nextjs,data-fetching
# How does data fetching differ between the Next.js Pages Router and App Router?
**Pages Router:** special functions, only in page files.
- `getStaticProps` runs at build time, with `revalidate` for refreshing.
- `getServerSideProps` runs on every request.

**App Router:** any Server Component can be async and fetch its own data.

```jsx
export default async function Page({ params }) {
  const { id } = await params;
  const res = await fetch(`https://api.example.com/posts/${id}`, {
    next: { revalidate: 60 },
  });
  const post = await res.json();
  return <Article post={post} />;
}
```

| Pages Router | App Router |
|---|---|
| `getStaticProps` | `fetch` with `cache: "force-cache"` |
| `revalidate: 60` | `next: { revalidate: 60 }` |
| `getServerSideProps` | `cache: "no-store"` |
| `getStaticPaths` | `generateStaticParams` |

**Common trap:** caching defaults changed. Next.js 14 cached `fetch` by default and Next.js 15 does not, so set it explicitly.

=== theory | react | medium | testing,e2e
# How do Cypress, Playwright and Selenium differ?
All three drive a real browser through whole user journeys.

| | Cypress | Playwright | Selenium |
|---|---|---|---|
| Runs | Inside the browser | Outside, over browser protocols | Outside, through WebDriver |
| Languages | JavaScript, TypeScript | JS/TS, Python, Java, .NET | Many |
| Safari engine | Experimental | WebKit | Real Safari |
| Waiting | Automatic | Automatic | Mostly manual |
| Several tabs | Limited | Yes | Yes |

**Choosing:** Playwright is a strong default for new projects because it is fast, runs tests in parallel for free and covers three browser engines. Cypress has a very friendly interactive runner. Selenium suits existing suites and unusual browsers.

**To avoid flaky tests:** find elements by role or label, never use fixed sleeps, create the data each test needs, and keep these tests for the few journeys that matter most.

=== theory | js | easy | types,fundamentals
# What are the data types in JavaScript?
**Seven primitives:** `string`, `number`, `boolean`, `undefined`, `null`, `bigint` and `symbol`. **Everything else is an object,** including arrays, functions, dates and maps.

| | Primitive | Object |
|---|---|---|
| Can be changed in place | No | Yes |
| Assigning copies | The value | The reference |
| `===` compares | The value | The reference |

```js
let a = "x"; let b = a; b = "y";      // a is still "x"
const o = { n: 1 }; const p = o; p.n = 2; // o.n is 2
```

**Checking types**
- `typeof null` is `"object"`, an old bug that cannot be fixed. Use `value === null`.
- `typeof []` is also `"object"`. Use `Array.isArray`.
- `typeof NaN` is `"number"`. Use `Number.isNaN`.

`"abc".length` works because JavaScript briefly wraps the primitive in an object.

=== theory | js | easy | arrays,immutability
# Which array methods change the original array?
**Change it:** `push`, `pop`, `shift`, `unshift`, `splice`, `sort`, `reverse`, `fill`, `copyWithin`.

**Leave it alone:** `map`, `filter`, `slice`, `concat`, `flat`, `flatMap`, `join`, `reduce`, `find`, `includes`, and the newer `toSorted`, `toReversed`, `toSpliced` and `with`.

```js
const scores = [3, 1, 2];

const wrong = scores.sort();      // scores is now [1, 2, 3] too
const right = scores.toSorted();  // scores is unchanged
const older = [...scores].sort(); // for older browsers
```

This matters in React, where sorting a prop or state array during render changes data you do not own.

**Performance:** `push` and `pop` are fast because they work at the end. `shift` and `unshift` move every other item, so they are slow on large arrays.

=== theory | js | easy | arrays
# When do you use find, filter, some, includes or indexOf?
| Method | Returns | Use it to |
|---|---|---|
| `find` | First matching item, or `undefined` | Get one item by a condition |
| `findIndex` | Its position, or `-1` | Replace or remove one item |
| `filter` | Array of all matches | Get several items |
| `some` | `true` or `false` | Check whether anything matches |
| `includes` | `true` or `false` | Look for a simple value |
| `indexOf` | Position, or `-1` | Find where a simple value is |

```js
users.find((u) => u.id === 7);
roles.includes("admin");
```

**Common traps**
- `users.filter(...)[0]` checks every item. `find` stops at the first.
- `if (arr.indexOf(x))` is wrong, because position `0` is falsy and `-1` is truthy.
- `includes({ id: 1 })` is always `false` for a new object, since objects compare by reference.
- `includes(NaN)` works, and `indexOf(NaN)` never does.

=== theory | js | medium | promises,async
# When do you use Promise.allSettled or Promise.any?
| Method | Resolves when | Rejects when |
|---|---|---|
| `all` | All succeed | Any one fails |
| `allSettled` | All finish, either way | Never |
| `race` | The first to finish succeeds | The first to finish fails |
| `any` | The first success | All fail, with an `AggregateError` |

```js
const results = await Promise.allSettled([getProfile(), getOrders(), getOffers()]);
const [profile, orders, offers] = results.map((r) =>
  r.status === "fulfilled" ? r.value : null
);
```

- Use `all` when you need everything.
- Use `allSettled` for a dashboard, where one failed panel should not blank the page.
- Use `any` to take the fastest of several mirrors.

**Common trap:** none of these cancel the others. After `all` rejects, the remaining requests still run. Pass an `AbortSignal` if you want them stopped.

=== theory | js | medium | api,rest,graphql
# REST or GraphQL: how do you choose?
**REST** has many URLs, each returning a fixed shape. **GraphQL** has one endpoint, and the client asks for the fields it needs.

| | REST | GraphQL |
|---|---|---|
| Too much or too little data | Common | Client chooses the fields |
| Caching | HTTP and CDN caching just work | Needs a client cache or persisted queries |
| Errors | Status codes | Often `200` with an `errors` array |
| File upload | Simple | Awkward |

**Choose GraphQL** when several clients need different shapes of connected data, or one screen needs many REST calls.

**Choose REST** for simple resources, public APIs and content that caches well.

GraphQL moves work to the server: you must prevent N+1 queries with batching, and limit query depth so one request cannot overload it.

**Common trap:** checking only `res.ok` with GraphQL misses errors that arrive with a `200`.

=== theory | js | medium | http,api
# Which HTTP methods are idempotent, and why does it matter?
Idempotent means sending the same request several times leaves the server in the same state as sending it once.

| Method | Use | Idempotent |
|---|---|---|
| `GET` | Read | Yes, and it changes nothing |
| `PUT` | Replace the whole resource | Yes |
| `DELETE` | Remove | Yes |
| `PATCH` | Change some fields | Not guaranteed |
| `POST` | Create or run an action | No |

**Why it matters:** when a request times out, you cannot tell whether it worked. Retrying an idempotent call is safe. Retrying a `POST` may charge the customer twice.

For a `POST` that must be safe to retry, send a unique **idempotency key**. The server stores the first result and returns it for repeats:

```js
const key = crypto.randomUUID(); // create once per attempt to pay, not per retry
fetch("/payments", { method: "POST", headers: { "Idempotency-Key": key }, body });
```

`PATCH { "stock": 5 }` happens to be idempotent. `PATCH` that adds 1 is not.

=== theory | js | hard | performance,browser
# What is layout thrashing, and how do you avoid it?
Changing the DOM marks the layout as out of date, and the browser normally recalculates it once before the next frame. If you then read a measurement, it must recalculate immediately to give a correct answer. Doing this in a loop is layout thrashing.

```js
// Bad: read, write, read, write...
boxes.forEach((b) => { b.style.width = `${b.offsetWidth + 10}px`; });

// Good: all reads, then all writes
const widths = boxes.map((b) => b.offsetWidth);
boxes.forEach((b, i) => { b.style.width = `${widths[i] + 10}px`; });
```

**Reads that force layout:** `offsetWidth`, `clientHeight`, `scrollTop`, `getBoundingClientRect()`, `getComputedStyle()` for size values.

**Changes that cause reflow:** size, position, font, adding or removing nodes. Changing only `color` or `background` causes a repaint. `transform` and `opacity` can often skip both.

In React, measure in `useLayoutEffect`. In Chrome's Performance panel, look for "Forced reflow".

=== theory | js | medium | bundling,performance
# What is tree shaking, and what stops it from working?
Tree shaking removes exports nobody imports. It needs ES modules, because `import` and `export` are fixed and can be analysed without running the code.

**What stops it**
- **CommonJS packages.** `require` can be called anywhere with any value. `import { debounce } from "lodash"` may bring in the whole library. Use `lodash-es` or `lodash/debounce`.
- **Side effects.** A file that changes a global or imports CSS cannot be dropped safely. Packages use `"sideEffects": false` in `package.json` to say it is safe, listing exceptions such as `["*.css"]`.
- **One big object.** `export default { a, b, c }` is kept whole. Use named exports.
- **A compiler turning ES modules into CommonJS** before the bundler sees them.

**Check it** with a bundle analyser instead of assuming. Tree shaking removes code you never use. Code you use later needs code splitting.

=== theory | js | medium | api,pagination
# What is the difference between offset and cursor pagination?
**Offset:** `?page=3&limit=20`. Skip 40 rows and take 20.

**Cursor:** `?after=<lastId>&limit=20`. Take 20 rows after this one.

| | Offset | Cursor |
|---|---|---|
| Jump to page 7 | Yes | No |
| Total number of pages | Easy | Separate query |
| New rows while browsing | Items repeat or get skipped | Stays correct |
| Deep pages | Slow, the database reads the skipped rows | Fast with an index |

**Choose offset** for admin tables where people jump between pages. **Choose cursor** for feeds, chats and infinite scroll.

The cursor needs a unique, stable order. Sorting by `createdAt` alone can lose rows with the same time, so combine it with the id.

=== theory | node | easy | npm,tooling
# How do npm, Yarn and pnpm differ?
They all install packages from the same registry and write a lockfile. The main difference is how they store files.

| | npm | Yarn | pnpm |
|---|---|---|---|
| Lockfile | `package-lock.json` | `yarn.lock` | `pnpm-lock.yaml` |
| Storage | Flat `node_modules` | Flat, or Plug'n'Play without `node_modules` | One shared store, linked into each project |
| Clean install | `npm ci` | `yarn install --immutable` | `pnpm install --frozen-lockfile` |

**Why teams choose pnpm:** it uses much less disk space, installs quickly, and is strict. With a flat `node_modules` you can import a package you never listed, because another one installed it. That works until it suddenly does not.

**Good practice whichever you use:** commit one lockfile, use the clean install command in CI, and set `packageManager` in `package.json` so everyone uses the same tool and version.

=== theory | html | easy | css,selectors
# What is the difference between id and class, and when do you use each?
An `id` must be unique on the page. A `class` can be shared by many elements, and one element can have several.

**Use `id` for**
- linking a label to a field: `<label for="email">`
- page anchors: `/docs#install`
- ARIA references such as `aria-describedby`

**Use `class` for** styling.

Avoid styling by `id`. One id outweighs any number of classes, so overriding it later pushes people towards `!important`.

```html
<label for="email">Email</label>
<input id="email" class="field field--wide" aria-describedby="email-help" />
<p id="email-help" class="hint">We never share it.</p>
```

In React, a hard-coded id breaks as soon as the component is used twice on a page. Use `useId()`.

=== theory | html | medium | accessibility
# What is WCAG, and how do you meet it in a frontend app?
The Web Content Accessibility Guidelines have three levels: A, AA and AAA. Most laws and contracts ask for **AA**. The four principles are perceivable, operable, understandable and robust.

**What covers most problems**
- Use real elements: `<button>`, `<a href>`, `<label>`. They bring keyboard support and names for free.
- Contrast of at least 4.5:1 for normal text and 3:1 for large text.
- Everything works with a keyboard, in a sensible order, with a visible focus outline.
- Images have useful `alt` text, or `alt=""` when decorative.
- Errors are written in text, not shown by colour alone.
- In a single-page app, move focus and update the title when the route changes.

**How to check:** automated tools such as axe or Lighthouse catch only part of it. Then use the page with only a keyboard, at 200% zoom, and with a screen reader such as VoiceOver or NVDA.

The first rule of ARIA is not to use it when an HTML element already does the job.

=== theory | html | medium | attributes,files
# How does the download attribute work, and when is it ignored?
It tells the browser to save the link's target instead of opening it. The value suggests a file name.

```html
<a href="/files/report.pdf" download="sales-2026.pdf">Download report</a>
```

**It is ignored for cross-origin URLs,** such as a file on a CDN with another domain. The browser simply opens the file. Fixes:

- Have the server send `Content-Disposition: attachment; filename="report.pdf"`. This works everywhere.
- Or fetch the file (CORS must allow it) and download a blob:

```js
const blob = await (await fetch(url)).blob();
const link = document.createElement("a");
link.href = URL.createObjectURL(blob);
link.download = "report.pdf";
link.click();
URL.revokeObjectURL(link.href);
```

The blob method holds the whole file in memory, so use the header for large files.

=== theory | html | easy | forms,mobile
# How do you open the phone camera from a file input?
Use `capture` together with `accept`:

```html
<input type="file" accept="image/*" capture="environment" />
```

- `capture="environment"` asks for the back camera, for documents or receipts.
- `capture="user"` asks for the front camera, for a selfie.

It only affects mobile devices. Desktop browsers show the normal file picker.

**Trade-offs**
- With `capture`, many phones skip the gallery, so people cannot choose an existing photo. Leave it out if they might want to.
- `accept` is a hint, not validation. Check the file type and size on the server.
- Phone photos are large, so resize them before uploading.

For a live preview or scanning, use `navigator.mediaDevices.getUserMedia()`, which needs HTTPS and permission.

=== theory | html | easy | seo,accessibility
# What does a meta refresh do, and why is it usually a bad idea?
```html
<meta http-equiv="refresh" content="10" />
<meta http-equiv="refresh" content="0; url=/new-page" />
```

The first reloads the page every 10 seconds. The second redirects.

**Problems**
- A reload loses form input, scroll position and focus. It also makes a screen reader start again.
- WCAG requires people to be able to turn off, change or extend time limits, and a timed refresh offers none of these.
- Everything downloads again, even if nothing changed.

**Use instead**
- For fresh data: polling with `fetch`, Server-Sent Events or WebSockets, so only the changed part updates.
- For a moved page: a `301` or `308` from the server, which is faster and clearer to search engines.

The redirect form is acceptable on static hosting where you cannot set response codes, with a delay of `0`.

=== theory | html | easy | media,performance
# What does the video poster attribute do, and how do you load video efficiently?
`poster` is the image shown until the video plays. Without it, the browser shows the first frame once it has loaded, which is often blank.

```html
<video controls preload="none" poster="/intro.webp" width="1280" height="720">
  <source src="/intro.webm" type="video/webm" />
  <source src="/intro.mp4" type="video/mp4" />
  <track kind="captions" src="/intro.vtt" srclang="en" label="English" default />
</video>
```

- `preload="none"` downloads nothing until play, `metadata` gets the length and size, and `auto` may fetch the whole file.
- `width` and `height` reserve the space, so the page does not jump.
- The browser plays the first `<source>` it supports.
- Autoplay generally works only with `muted`, and iPhones also need `playsinline`.

The poster can be the page's largest element, so compress it as you would a hero image.

=== theory | css | easy | layout
# What is the difference between inline, inline-block and flex?
| | `inline` | `inline-block` | `flex` |
|---|---|---|---|
| Starts on a new line | No | No | Yes (`inline-flex` does not) |
| `width` and `height` | Ignored | Work | Work |
| Vertical margin | No effect | Works | Works |
| Affects its children | No | No | Yes, they become flex items |

- **`inline`** for text such as links and `<strong>`.
- **`inline-block`** for a badge or button inside a sentence.
- **`flex`** for arranging children in a row or column.

**Common trap:** spaces between `inline-block` elements in the HTML show up as gaps of a few pixels. Use flex with `gap` for rows of items.

Vertical padding on an inline element is drawn but does not push other lines away, so it can overlap them.

=== theory | css | easy | layout,flexbox,grid
# How do you centre an element vertically and horizontally?
```css
/* One child, shortest */
.parent { display: grid; place-items: center; }

/* Flexbox */
.parent { display: flex; justify-content: center; align-items: center; }

/* On top of other content */
.child { position: absolute; inset: 0; margin: auto; width: fit-content; height: fit-content; }
```

**Why it often "doesn't work":** the parent is only as tall as its content, so there is no space to centre in. Give it a height such as `min-height: 100dvh`.

**Remember the axes:** `justify-content` works along `flex-direction` and `align-items` works across it. In a column they swap, so vertical centring uses `justify-content`.

Use `min-height` rather than `height`. If the content is taller than a fixed height, the top overflows and cannot be reached.

=== theory | css | medium | grid,layout
# How do you place items in specific rows and columns with CSS Grid?
Grid lines are numbered from 1, and negative numbers count from the end.

```css
.page {
  display: grid;
  grid-template-columns: 240px 1fr 1fr;
  gap: 16px;
}
.header { grid-column: 1 / -1; }      /* full width */
.sidebar { grid-row: 2 / span 2; }    /* two rows tall */
```

For whole-page layouts, named areas are easier to read:

```css
.page {
  grid-template-areas:
    "header header"
    "nav    main";
}
.header { grid-area: header; }
```

**Common traps**
- `-1` is the end of the grid you **defined**. It does not include rows the browser added automatically.
- A long word can stretch a `1fr` column. Use `minmax(0, 1fr)`.
- Placement changes what people see, not the reading or tab order. Keep the HTML in a sensible order.

=== theory | css | medium | responsive
# How do you build a responsive layout with few media queries?
Let the layout adapt to the space it has.

```css
/* Columns appear and disappear on their own */
.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
  gap: clamp(1rem, 3vw, 2rem);
}

/* Text that scales between two limits */
h1 { font-size: clamp(1.75rem, 1rem + 3vw, 3rem); }

img { max-width: 100%; height: auto; }
```

- `flex-wrap: wrap` handles toolbars and tags.
- **Container queries** let a card respond to its own width, so it works in both a sidebar and a wide column.
- Keep **media queries** for changes to the whole page, such as a sidebar becoming a drawer. Write the small screen first and add `min-width` queries.

Include a `rem` part in fluid text. Sizes in `vw` alone do not grow when someone zooms in.
