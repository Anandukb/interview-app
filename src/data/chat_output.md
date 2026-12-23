=== output | react | easy | jsx,rendering
# Rendering an Empty List with &&
@@ code
function App() {
  const items = [];

  return <div>{items.length && <p>You have items</p>}</div>;
}

// What appears on the screen?
@@ options
0
false
You have items
Nothing
@@ expected
0
@@ answer
`items.length` is `0`, which is falsy, so `&&` returns `0` itself. React skips `false`, `null`, `undefined` and `true`, but it renders numbers, so the user sees `0`.

Use a real boolean: `items.length > 0 && <p>...</p>`.

=== output | react | medium | state,props
# useState with a Changing Prop
@@ code
function Label({ text }) {
  const [value] = useState(text);
  return <p>{value}</p>;
}

function App() {
  const [text, setText] = useState("first");

  return (
    <div>
      <Label text={text} />
      <button onClick={() => setText("second")}>Change</button>
    </div>
  );
}

// The button is clicked once. What does Label show?
@@ options
first
second
undefined
An empty paragraph
@@ expected
first
@@ answer
`useState(text)` uses its argument only on the first render. When the prop changes to `second`, `Label` re-renders but keeps its stored state.

Use the prop directly if you don't need to edit it. To start again with the new value, give the component a key: `<Label key={text} text={text} />`.

=== output | react | medium | events
# Click Order with a Capture Handler
@@ code
function App() {
  return (
    <div
      onClickCapture={() => console.log("div capture")}
      onClick={() => console.log("div bubble")}
    >
      <button onClick={() => console.log("button")}>Click</button>
    </div>
  );
}

// The button is clicked once.
@@ options
div bubble
button
div capture
@@ expected
div capture
button
div bubble
@@ answer
Events travel down first (capture) and then back up (bubble). `onClickCapture` on the parent runs on the way down, then the button's own handler, then the parent's `onClick` on the way up.

Calling `event.stopPropagation()` in the button would stop `div bubble`, but not `div capture`, which has already run.

=== output | react | medium | elements,rendering
# Creating an Element Without Rendering It
@@ code
function Child() {
  console.log("child");
  return <p>Hi</p>;
}

function App() {
  const element = <Child />;
  console.log(typeof element);
  console.log(element.type === Child);
  return null;
}

// Production build, first render
@@ options
child
function
object
true
false
@@ expected
object
true
@@ answer
JSX creates a plain object that describes what to render. Its `type` is the `Child` function itself.

`child` is never logged, because React only calls a component when its element is part of the returned output. Here `App` returns `null`.

=== output | react | easy | props
# Default Values with undefined and null
@@ code
function Size({ value = "medium" }) {
  console.log(value);
  return null;
}

function App() {
  return (
    <>
      <Size />
      <Size value={undefined} />
      <Size value={null} />
    </>
  );
}

// Production build, first render
@@ options
medium
undefined
null
@@ expected
medium
medium
null
@@ answer
Default parameters apply only when the value is `undefined`. A missing prop and `value={undefined}` both give `medium`, but `null` counts as a real value and is kept.

APIs often send `null` for empty fields, so use `value ?? "medium"` when both should fall back.

=== output | js | easy | arrays,sorting
# sort() Without a Compare Function
@@ code
const numbers = [10, 9, 1, 100];
numbers.sort();

console.log(numbers.join(" "));
@@ options
1 9 10 100
1 10 100 9
10 9 1 100
100 10 9 1
@@ expected
1 10 100 9
@@ answer
Without a compare function, `sort` turns the items into strings and compares them character by character. `"100"` comes before `"9"` because `"1"` is less than `"9"`.

For numbers, use `numbers.sort((a, b) => a - b)`.

=== output | js | easy | arrays,equality
# Finding NaN in an Array
@@ code
const values = [1, NaN, 3];

console.log(values.indexOf(NaN));
console.log(values.includes(NaN));
console.log(values.findIndex(Number.isNaN));
@@ options
-1
0
1
true
false
@@ expected
-1
true
1
@@ answer
`indexOf` uses `===`, and `NaN === NaN` is `false`, so it returns `-1`. `includes` uses a comparison that treats `NaN` as equal to itself, so it returns `true`.

To get the position, test each item: `findIndex(Number.isNaN)` returns `1`.

=== output | js | medium | arrays,mutation
# Reversing a Copied Reference
@@ code
const original = [1, 2, 3];
const reversed = original.reverse();
const copy = [...original].reverse();

console.log(original.join(""));
console.log(reversed === original);
console.log(copy.join(""));
@@ options
123
321
true
false
@@ expected
321
true
123
@@ answer
`reverse()` changes the array in place and returns the same array, so `original` is now `321` and `reversed === original` is `true`.

`copy` spreads the already reversed array into a new one and reverses that, giving `123`. Use `toReversed()` to leave the original alone.

=== output | js | medium | promises,async
# Promise.allSettled, any and all with One Failure
@@ code
const ok = Promise.resolve("A");
const bad = Promise.reject(new Error("B"));

async function run() {
  const results = await Promise.allSettled([bad, ok]);
  console.log(results.map((r) => r.status).join(" "));

  console.log(await Promise.any([bad, ok]));

  try {
    console.log(await Promise.all([bad, ok]));
  } catch (error) {
    console.log("caught " + error.message);
  }
}

run();
@@ options
rejected fulfilled
fulfilled rejected
A
B
caught B
@@ expected
rejected fulfilled
A
caught B
@@ answer
- `allSettled` never rejects. It waits for every promise and keeps the input order, so `bad` comes first.
- `any` ignores the failure and gives the first success, `A`. It rejects only if all of them fail.
- `all` rejects as soon as one fails, so the `catch` block runs and the value `A` is lost.
