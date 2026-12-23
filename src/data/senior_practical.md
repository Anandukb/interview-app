=== practical | react | medium | hooks,data-fetching
# Build a useFetch Hook That Cancels
@@ prompt
Write a useFetch(load, key) hook that returns { data, error, loading }. Calls run again when key changes. When key changes or the component unmounts, the earlier request must be aborted so an old response can never replace a newer one. User 1 responds slowly, so switching quickly from 1 to 2 will show the bug if you miss it.
@@ code
import { useEffect, useState } from "react";

// Fake API: user 1 is slow, user 3 fails. Supports AbortSignal.
function fetchUser(id, signal) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      if (id === 3) reject(new Error("User not found"));
      else resolve({ id, name: "User " + id });
    }, id === 1 ? 1500 : 300);
    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    });
  });
}

function useFetch(load, key) {
  // Your code here
  return { data: null, error: null, loading: false };
}

function App() {
  const [id, setId] = useState(1);
  const { data, error, loading } = useFetch(fetchUser, id);

  return (
    <div>
      {[1, 2, 3].map((n) => (
        <button key={n} onClick={() => setId(n)}>User {n}</button>
      ))}
      {loading && <p>Loading…</p>}
      {error && <p role="alert">{error.message}</p>}
      {data && <p>{data.name}</p>}
    </div>
  );
}
@@ hint
Create an AbortController inside the effect, pass its signal to load, and call abort() in the cleanup function. Ignore errors whose name is AbortError.
@@ solution
import { useEffect, useState } from "react";

// Fake API: user 1 is slow, user 3 fails. Supports AbortSignal.
function fetchUser(id, signal) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      if (id === 3) reject(new Error("User not found"));
      else resolve({ id, name: "User " + id });
    }, id === 1 ? 1500 : 300);
    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    });
  });
}

function useFetch(load, key) {
  const [state, setState] = useState({ data: null, error: null, loading: true });

  useEffect(() => {
    const controller = new AbortController();
    setState({ data: null, error: null, loading: true });

    load(key, controller.signal)
      .then((data) => setState({ data, error: null, loading: false }))
      .catch((error) => {
        // An aborted request was replaced on purpose, so it isn't a failure
        if (error.name === "AbortError") return;
        setState({ data: null, error, loading: false });
      });

    return () => controller.abort();
  }, [load, key]);

  return state;
}

function App() {
  const [id, setId] = useState(1);
  const { data, error, loading } = useFetch(fetchUser, id);

  return (
    <div>
      {[1, 2, 3].map((n) => (
        <button key={n} onClick={() => setId(n)}>User {n}</button>
      ))}
      {loading && <p>Loading…</p>}
      {error && <p role="alert">{error.message}</p>}
      {data && <p>{data.name}</p>}
    </div>
  );
}

=== practical | react | hard | lld,portals
# Build a Toast Notification System
@@ prompt
Build a toast system with an API that works outside components: toast("Saved"). Show at most 3 toasts at once and queue the rest. Each toast disappears after 3 seconds, or when dismissed. Announce new toasts to screen readers.
@@ code
import { useEffect, useSyncExternalStore } from "react";

// 1. A small store that lives outside React
const store = {
  // subscribe, getSnapshot, add, dismiss
};

function toast(message) {
  // Your code here
}

function Toaster() {
  // 2. Read the store and render at most 3 toasts
  return null;
}

function App() {
  return (
    <div>
      <button onClick={() => toast("Saved at " + new Date().toLocaleTimeString())}>
        Show toast
      </button>
      <Toaster />
    </div>
  );
}
@@ hint
Keep an array in module scope and replace it on every change, so getSnapshot returns a new reference only when something changed. Give each visible toast its own component, so its timer starts only once it is on screen.
@@ solution
import { useEffect, useSyncExternalStore } from "react";

const MAX_VISIBLE = 3;
const DURATION = 3000;

let toasts = [];
let nextId = 1;
const listeners = new Set();

function update(next) {
  toasts = next; // always a new array, so React sees the change
  listeners.forEach((listener) => listener());
}

const store = {
  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  getSnapshot: () => toasts,
  add: (message) => update([...toasts, { id: nextId++, message }]),
  dismiss: (id) => update(toasts.filter((t) => t.id !== id)),
};

function toast(message) {
  store.add(message);
}

function Toast({ id, message }) {
  // The timer starts on mount, so queued toasts get their full time
  useEffect(() => {
    const timer = setTimeout(() => store.dismiss(id), DURATION);
    return () => clearTimeout(timer);
  }, [id]);

  return (
    <li>
      {message} <button onClick={() => store.dismiss(id)}>Dismiss</button>
    </li>
  );
}

function Toaster() {
  const all = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const waiting = Math.max(0, all.length - MAX_VISIBLE);

  return (
    <div role="status" aria-live="polite">
      <ul>
        {all.slice(0, MAX_VISIBLE).map((t) => (
          <Toast key={t.id} id={t.id} message={t.message} />
        ))}
      </ul>
      {waiting > 0 && <p>{waiting} more waiting</p>}
    </div>
  );
}

function App() {
  return (
    <div>
      <button onClick={() => toast("Saved at " + new Date().toLocaleTimeString())}>
        Show toast
      </button>
      <Toaster />
    </div>
  );
}

=== practical | react | hard | recursion,lld
# Build a Nested Comment Thread
@@ prompt
Render a comment thread with unlimited nesting. Every comment can be replied to and collapsed. State is stored flat, as { id, parentId, text }, so adding a reply must not copy a nested tree.
@@ code
import { useState } from "react";

const initial = [
  { id: 1, parentId: null, text: "Should we move to Vite?" },
  { id: 2, parentId: 1, text: "Yes, the dev server is much faster." },
  { id: 3, parentId: 2, text: "Agreed. The config is simpler too." },
  { id: 4, parentId: null, text: "Who is on call this week?" },
];

function Comment({ comment, childrenOf, onReply }) {
  // Render the text, a reply box, a collapse button and the nested replies
  return null;
}

function App() {
  const [comments, setComments] = useState(initial);
  // Group the comments by parentId, then render the top level
  return <ul></ul>;
}
@@ hint
Build a Map from parentId to its list of comments. The Comment component renders itself for each entry in childrenOf.get(comment.id).
@@ solution
import { useMemo, useState } from "react";

const initial = [
  { id: 1, parentId: null, text: "Should we move to Vite?" },
  { id: 2, parentId: 1, text: "Yes, the dev server is much faster." },
  { id: 3, parentId: 2, text: "Agreed. The config is simpler too." },
  { id: 4, parentId: null, text: "Who is on call this week?" },
];

function Comment({ comment, childrenOf, onReply }) {
  const [open, setOpen] = useState(true);
  const [draft, setDraft] = useState("");
  const replies = childrenOf.get(comment.id) ?? [];

  const submit = (e) => {
    e.preventDefault();
    if (!draft.trim()) return;
    onReply(comment.id, draft.trim());
    setDraft("");
    setOpen(true);
  };

  return (
    <li>
      <p>{comment.text}</p>
      <form onSubmit={submit}>
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Reply"
          aria-label={"Reply to: " + comment.text}
        />
        <button>Reply</button>
      </form>
      {replies.length > 0 && (
        <>
          <button aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? "Hide" : "Show"} replies ({replies.length})
          </button>
          {open && (
            <ul>
              {replies.map((r) => (
                <Comment key={r.id} comment={r} childrenOf={childrenOf} onReply={onReply} />
              ))}
            </ul>
          )}
        </>
      )}
    </li>
  );
}

function App() {
  const [comments, setComments] = useState(initial);

  const childrenOf = useMemo(() => {
    const map = new Map();
    for (const c of comments) {
      map.set(c.parentId, [...(map.get(c.parentId) ?? []), c]);
    }
    return map;
  }, [comments]);

  const addReply = (parentId, text) => {
    setComments((prev) => [...prev, { id: crypto.randomUUID(), parentId, text }]);
  };

  return (
    <ul>
      {(childrenOf.get(null) ?? []).map((c) => (
        <Comment key={c.id} comment={c} childrenOf={childrenOf} onReply={addReply} />
      ))}
    </ul>
  );
}

=== practical | react | easy | components,accessibility
# Build an Accordion with Single or Multiple Open Sections
@@ prompt
Build an Accordion that takes items and a multiple prop. With multiple set to false, opening one section closes the others. Clicking an open section closes it. Each header must be a real button that exposes its expanded state.
@@ code
import { useState } from "react";

const items = [
  { id: "ship", title: "Shipping", body: "Orders leave within 24 hours." },
  { id: "return", title: "Returns", body: "You have 30 days to return an item." },
  { id: "pay", title: "Payment", body: "We accept cards and UPI." },
];

function Accordion({ items, multiple = false }) {
  // Your code here
  return null;
}

function App() {
  return <Accordion items={items} />;
}
@@ hint
Store the open ids in one array for both modes. In single mode, the next array is either empty or holds just the clicked id.
@@ solution
import { useId, useState } from "react";

const items = [
  { id: "ship", title: "Shipping", body: "Orders leave within 24 hours." },
  { id: "return", title: "Returns", body: "You have 30 days to return an item." },
  { id: "pay", title: "Payment", body: "We accept cards and UPI." },
];

function Accordion({ items, multiple = false }) {
  const [openIds, setOpenIds] = useState([]);
  const baseId = useId();

  const toggle = (id) => {
    setOpenIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      return multiple ? [...prev, id] : [id];
    });
  };

  return (
    <div>
      {items.map((item) => {
        const open = openIds.includes(item.id);
        const panelId = baseId + item.id;
        return (
          <section key={item.id}>
            <h3>
              <button aria-expanded={open} aria-controls={panelId} onClick={() => toggle(item.id)}>
                {open ? "−" : "+"} {item.title}
              </button>
            </h3>
            <div id={panelId} hidden={!open}>{item.body}</div>
          </section>
        );
      })}
    </div>
  );
}

function App() {
  return <Accordion items={items} />;
}

=== practical | react | medium | components,accessibility
# Build Accessible Tabs with Arrow Keys
@@ prompt
Build a Tabs component that follows the ARIA tabs pattern. Left and Right move between tabs and wrap at the ends, and Home and End jump to the first and last. Only the active tab can be reached with the Tab key.
@@ code
import { useRef, useState } from "react";

const tabs = [
  { id: "overview", label: "Overview", content: "Project summary" },
  { id: "activity", label: "Activity", content: "12 commits this week" },
  { id: "settings", label: "Settings", content: "Visibility: private" },
];

function Tabs({ tabs }) {
  // Your code here
  return null;
}

function App() {
  return <Tabs tabs={tabs} />;
}
@@ hint
This is called a roving tabindex: the active tab has tabIndex 0 and the others have -1. Keep the buttons in a ref array and call focus() when the active index changes from the keyboard.
@@ solution
import { useRef, useState } from "react";

const tabs = [
  { id: "overview", label: "Overview", content: "Project summary" },
  { id: "activity", label: "Activity", content: "12 commits this week" },
  { id: "settings", label: "Settings", content: "Visibility: private" },
];

function Tabs({ tabs }) {
  const [active, setActive] = useState(0);
  const buttons = useRef([]);

  const onKeyDown = (e) => {
    const last = tabs.length - 1;
    const next = {
      ArrowRight: active === last ? 0 : active + 1,
      ArrowLeft: active === 0 ? last : active - 1,
      Home: 0,
      End: last,
    }[e.key];
    if (next === undefined) return;
    e.preventDefault(); // stop Home and End from scrolling the page
    setActive(next);
    buttons.current[next].focus();
  };

  return (
    <div>
      <div role="tablist" aria-label="Project" onKeyDown={onKeyDown}>
        {tabs.map((tab, i) => (
          <button
            key={tab.id}
            ref={(el) => { buttons.current[i] = el; }}
            role="tab"
            id={"tab-" + tab.id}
            aria-selected={i === active}
            aria-controls={"panel-" + tab.id}
            tabIndex={i === active ? 0 : -1}
            onClick={() => setActive(i)}
          >
            {i === active ? "● " : ""}{tab.label}
          </button>
        ))}
      </div>
      {tabs.map((tab, i) => (
        <div
          key={tab.id}
          role="tabpanel"
          id={"panel-" + tab.id}
          aria-labelledby={"tab-" + tab.id}
          hidden={i !== active}
        >
          <p>{tab.content}</p>
        </div>
      ))}
    </div>
  );
}

function App() {
  return <Tabs tabs={tabs} />;
}

=== practical | react | medium | tables,derived-state
# Build a Sortable, Filterable Table
@@ prompt
Build a table with a search box and sortable columns. Clicking a header sorts ascending, clicking it again sorts descending. Visible rows must be calculated, not stored in state, and the original array must not be changed.
@@ code
import { useState } from "react";

const people = [
  { id: 1, name: "Meera", age: 34, city: "Kochi" },
  { id: 2, name: "Arjun", age: 28, city: "Pune" },
  { id: 3, name: "Zoya", age: 41, city: "Delhi" },
  { id: 4, name: "Dev", age: 28, city: "Kochi" },
];

const columns = [
  { key: "name", label: "Name" },
  { key: "age", label: "Age" },
  { key: "city", label: "City" },
];

function App() {
  // Your code here
  return null;
}
@@ hint
Store only the search text and { key, dir }. Copy the array before sorting, because sort() changes it in place. Compare numbers by subtraction and strings with localeCompare.
@@ solution
import { useMemo, useState } from "react";

const people = [
  { id: 1, name: "Meera", age: 34, city: "Kochi" },
  { id: 2, name: "Arjun", age: 28, city: "Pune" },
  { id: 3, name: "Zoya", age: 41, city: "Delhi" },
  { id: 4, name: "Dev", age: 28, city: "Kochi" },
];

const columns = [
  { key: "name", label: "Name" },
  { key: "age", label: "Age" },
  { key: "city", label: "City" },
];

const compare = (a, b) =>
  typeof a === "number" ? a - b : a.localeCompare(b);

function App() {
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState({ key: "name", dir: 1 });

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return people
      .filter((p) => (p.name + " " + p.city).toLowerCase().includes(q)) // filter copies
      .sort((a, b) => compare(a[sort.key], b[sort.key]) * sort.dir || a.id - b.id);
  }, [search, sort]);

  const sortBy = (key) =>
    setSort((s) => ({ key, dir: s.key === key ? -s.dir : 1 }));

  return (
    <div>
      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search name or city"
        aria-label="Search name or city"
      />
      <table>
        <thead>
          <tr>
            {columns.map((c) => {
              const active = sort.key === c.key;
              const direction = sort.dir === 1 ? "ascending" : "descending";
              return (
                <th key={c.key} aria-sort={active ? direction : "none"}>
                  <button onClick={() => sortBy(c.key)}>
                    {c.label} {active ? (sort.dir === 1 ? "▲" : "▼") : ""}
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {rows.map((p) => (
            <tr key={p.id}>
              <td>{p.name}</td>
              <td>{p.age}</td>
              <td>{p.city}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === 0 && <p>No one matches "{search}".</p>}
    </div>
  );
}

=== practical | react | medium | optimistic-ui,state
# Build a Like Button with Optimistic Updates
@@ prompt
Update the like count as soon as the button is clicked, before the server replies. If the request fails, return to the previous value and show a message. Ignore further clicks while a request is running. The fake API fails on every third call.
@@ code
import { useState } from "react";

let calls = 0;
function saveLike(liked) {
  calls += 1;
  const fails = calls % 3 === 0;
  return new Promise((resolve, reject) =>
    setTimeout(() => (fails ? reject(new Error("Network error")) : resolve({ liked })), 700)
  );
}

function LikeButton({ initialLiked, initialCount }) {
  // Your code here
  return null;
}

function App() {
  return <LikeButton initialLiked={false} initialCount={12} />;
}
@@ hint
Save the current { liked, count } in a variable before changing the state. In the catch block, set the state back to that saved value.
@@ solution
import { useState } from "react";

let calls = 0;
function saveLike(liked) {
  calls += 1;
  const fails = calls % 3 === 0;
  return new Promise((resolve, reject) =>
    setTimeout(() => (fails ? reject(new Error("Network error")) : resolve({ liked })), 700)
  );
}

function LikeButton({ initialLiked, initialCount }) {
  const [like, setLike] = useState({ liked: initialLiked, count: initialCount });
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const toggle = async () => {
    if (pending) return;
    const previous = like;
    const next = {
      liked: !previous.liked,
      count: previous.count + (previous.liked ? -1 : 1),
    };

    setLike(next); // show the result straight away
    setPending(true);
    setError("");
    try {
      await saveLike(next.liked);
    } catch {
      setLike(previous); // roll back
      setError("Could not save your like. Try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <div>
      <button onClick={toggle} aria-pressed={like.liked} aria-busy={pending}>
        {like.liked ? "♥" : "♡"} {like.count}
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}

function App() {
  return <LikeButton initialLiked={false} initialCount={12} />;
}

=== practical | react | medium | dom,accessibility
# Build a Modal That Closes on Outside Click
@@ prompt
Build a Modal that closes on Escape or a click outside, but not on a click inside. Selecting text inside and releasing the mouse outside must not close it. Move focus into the modal when it opens and return it to the opening button when it closes.
@@ code
import { useEffect, useRef, useState } from "react";

function Modal({ title, onClose, children }) {
  // Your code here
  return null;
}

function App() {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button onClick={() => setOpen(true)}>Open modal</button>
      {open && (
        <Modal title="Delete project?" onClose={() => setOpen(false)}>
          <p>This can't be undone.</p>
          <button onClick={() => setOpen(false)}>Cancel</button>
        </Modal>
      )}
    </div>
  );
}
@@ hint
Use onMouseDown on the backdrop and compare e.target with e.currentTarget. In an effect, save document.activeElement, focus the dialog, and restore focus in the cleanup.
@@ solution
import { useEffect, useRef, useState } from "react";

const backdrop = {
  position: "fixed",
  inset: 0,
  display: "grid",
  placeItems: "center",
  background: "rgba(0, 0, 0, 0.5)",
  zIndex: 50,
};
const panel = { background: "white", color: "black", padding: 24, borderRadius: 8 };

function Modal({ title, onClose, children }) {
  const dialog = useRef(null);

  useEffect(() => {
    const opener = document.activeElement;
    dialog.current.focus();
    return () => opener?.focus();
  }, []);

  return (
    <div
      style={backdrop}
      onMouseDown={(e) => {
        // Only a press that starts on the backdrop itself counts as outside
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") onClose();
      }}
    >
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        tabIndex={-1}
        style={panel}
      >
        <h2 id="modal-title">{title}</h2>
        {children}
      </div>
    </div>
  );
}

function App() {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button onClick={() => setOpen(true)}>Open modal</button>
      {open && (
        <Modal title="Delete project?" onClose={() => setOpen(false)}>
          <p>This can't be undone.</p>
          <button onClick={() => setOpen(false)}>Cancel</button>
        </Modal>
      )}
    </div>
  );
}

=== practical | react | hard | accessibility,data-fetching
# Build an Accessible Autocomplete
@@ prompt
Build a city autocomplete. Wait 250 ms after typing before searching, and make sure an old response can't replace a newer one. Support Up, Down, Enter and Escape, and expose the combobox roles so a screen reader announces the highlighted option.
@@ code
import { useEffect, useState } from "react";

const CITIES = ["Kochi", "Kolkata", "Kota", "Mumbai", "Mysuru", "Pune", "Delhi", "Dehradun"];

function searchCities(query) {
  return new Promise((resolve) =>
    setTimeout(
      () => resolve(CITIES.filter((c) => c.toLowerCase().includes(query.toLowerCase()))),
      Math.random() * 600
    )
  );
}

function App() {
  // Your code here
  return null;
}
@@ hint
Do the debounce and the stale check in one effect: start a timer, set an ignore flag in the cleanup, and clear the timer there too. Keep focus in the input and point aria-activedescendant at the highlighted option.
@@ solution
import { useEffect, useState } from "react";

const CITIES = ["Kochi", "Kolkata", "Kota", "Mumbai", "Mysuru", "Pune", "Delhi", "Dehradun"];

function searchCities(query) {
  return new Promise((resolve) =>
    setTimeout(
      () => resolve(CITIES.filter((c) => c.toLowerCase().includes(query.toLowerCase()))),
      Math.random() * 600
    )
  );
}

function App() {
  const [text, setText] = useState("");
  const [query, setQuery] = useState(""); // what to search; empty after choosing
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  useEffect(() => {
    if (!query.trim()) return;
    let ignore = false;
    const timer = setTimeout(async () => {
      const found = await searchCities(query);
      if (ignore) return; // a newer search has started
      setResults(found);
      setActive(-1);
      setOpen(true);
    }, 250);
    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [query]);

  const change = (value) => {
    setText(value);
    setQuery(value);
    if (!value.trim()) setOpen(false);
  };

  const choose = (city) => {
    setText(city);
    setQuery("");
    setOpen(false);
  };

  const onKeyDown = (e) => {
    if (!open || results.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (i + 1) % results.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (i <= 0 ? results.length - 1 : i - 1));
    } else if (e.key === "Enter" && active >= 0) {
      e.preventDefault();
      choose(results[active]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div>
      <label htmlFor="city">City</label>{" "}
      <input
        id="city"
        role="combobox"
        aria-expanded={open}
        aria-controls="city-list"
        aria-autocomplete="list"
        aria-activedescendant={open && active >= 0 ? "city-" + active : undefined}
        autoComplete="off"
        value={text}
        onChange={(e) => change(e.target.value)}
        onKeyDown={onKeyDown}
        onBlur={() => setOpen(false)}
      />
      <ul id="city-list" role="listbox" aria-label="Cities" hidden={!open}>
        {results.map((city, i) => (
          <li
            key={city}
            id={"city-" + i}
            role="option"
            aria-selected={i === active}
            style={{ cursor: "pointer", fontWeight: i === active ? 700 : 400 }}
            onMouseDown={(e) => e.preventDefault()} // keep focus in the input
            onClick={() => choose(city)}
          >
            {i === active ? "› " : ""}{city}
          </li>
        ))}
      </ul>
      <p role="status">{open ? results.length + " results" : ""}</p>
    </div>
  );
}

=== practical | react | medium | data-visualisation
# Build a Bar Chart Without a Library
@@ prompt
Render a bar chart from an array of { label, value }. Scale each bar against the highest value, show a tooltip on hover and keyboard focus, and let the user sort by value. An empty array and all-zero data must not break it.
@@ code
import { useState } from "react";

const data = [
  { label: "Mon", value: 12 },
  { label: "Tue", value: 30 },
  { label: "Wed", value: 7 },
  { label: "Thu", value: 22 },
  { label: "Fri", value: 0 },
];

function BarChart({ data, height = 160 }) {
  // Your code here
  return null;
}

function App() {
  return <BarChart data={data} />;
}
@@ hint
Bar height = (value / max) * height. If max is 0 you would divide by zero, so fall back to 1. Math.max() of an empty array is -Infinity, so handle the empty case first.
@@ solution
import { useState } from "react";

const data = [
  { label: "Mon", value: 12 },
  { label: "Tue", value: 30 },
  { label: "Wed", value: 7 },
  { label: "Thu", value: 22 },
  { label: "Fri", value: 0 },
];

function BarChart({ data, height = 160 }) {
  const [sorted, setSorted] = useState(false);
  const [active, setActive] = useState(null);

  if (data.length === 0) return <p>No data for this period.</p>;

  const max = Math.max(...data.map((d) => d.value)) || 1;
  const bars = sorted ? [...data].sort((a, b) => b.value - a.value) : data;

  return (
    <div>
      <button aria-pressed={sorted} onClick={() => setSorted(!sorted)}>
        {sorted ? "Original order" : "Sort by value"}
      </button>
      <ul
        style={{ display: "flex", alignItems: "flex-end", gap: 12, height: height + 48, padding: 0, listStyle: "none" }}
      >
        {bars.map((d) => (
          <li key={d.label} style={{ textAlign: "center" }}>
            <div style={{ height: 20 }}>{active === d.label ? d.value : ""}</div>
            <div
              role="img"
              tabIndex={0}
              aria-label={d.label + ": " + d.value}
              onMouseEnter={() => setActive(d.label)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(d.label)}
              onBlur={() => setActive(null)}
              style={{
                width: 40,
                height: Math.max(2, (d.value / max) * height), // keep zero visible
                background: active === d.label ? "#1d4ed8" : "#3b82f6",
                transition: "height 200ms",
              }}
            />
            <div>{d.label}</div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function App() {
  return <BarChart data={data} />;
}

=== practical | react | hard | performance,virtualisation
# Build a Virtualised List
@@ prompt
Render 10,000 rows of equal height and keep scrolling smooth, by putting only the visible rows plus a small buffer in the DOM. The scrollbar must behave as if every row existed.
@@ code
import { useState } from "react";

const items = Array.from({ length: 10000 }, (_, i) => "Row " + (i + 1));

function VirtualList({ items, rowHeight, height, overscan = 3 }) {
  // Your code here
  return null;
}

function App() {
  return <VirtualList items={items} rowHeight={32} height={240} />;
}
@@ hint
Inside the scroll container, add one element with the full height (items.length * rowHeight). Work out the first and last visible index from scrollTop, then position each row absolutely at index * rowHeight.
@@ solution
import { useState } from "react";

const items = Array.from({ length: 10000 }, (_, i) => "Row " + (i + 1));

function VirtualList({ items, rowHeight, height, overscan = 3 }) {
  const [scrollTop, setScrollTop] = useState(0);

  // Rows drawn above and below the viewport hide gaps during fast scrolling
  const first = Math.max(0, Math.floor(scrollTop / rowHeight) - overscan);
  const last = Math.min(items.length, Math.ceil((scrollTop + height) / rowHeight) + overscan);

  return (
    <div>
      <p>{last - first} of {items.length} rows in the DOM</p>
      <div
        style={{ height, overflowY: "auto" }}
        onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
      >
        <div style={{ height: items.length * rowHeight, position: "relative" }}>
          {items.slice(first, last).map((item, i) => {
            const index = first + i;
            return (
              <div
                key={index} // safe: rows hold no state and never reorder
                style={{
                  position: "absolute",
                  top: index * rowHeight,
                  height: rowHeight,
                  left: 0,
                  right: 0,
                }}
              >
                {item}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function App() {
  return <VirtualList items={items} rowHeight={32} height={240} />;
}

=== practical | react | easy | hooks,refs
# Write a usePrevious Hook
@@ prompt
Write usePrevious(value), which returns the value from the previous render, or undefined on the first one. Use it to show whether the price went up or down. The hook must not cause extra renders.
@@ code
import { useEffect, useRef, useState } from "react";

function usePrevious(value) {
  // Your code here
}

function App() {
  const [price, setPrice] = useState(100);
  const previous = usePrevious(price);

  return (
    <div>
      <p>Price: {price}</p>
      <p>{/* Show: up, down or no change */}</p>
      <button onClick={() => setPrice(price + 5)}>+5</button>
      <button onClick={() => setPrice(price - 5)}>-5</button>
    </div>
  );
}
@@ hint
Effects run after the render has been committed, so a ref written in an effect still holds the old value while the next render is running.
@@ solution
import { useEffect, useRef, useState } from "react";

function usePrevious(value) {
  const ref = useRef(undefined);
  useEffect(() => {
    ref.current = value; // written after the commit, without a re-render
  });
  return ref.current;
}

function App() {
  const [price, setPrice] = useState(100);
  const previous = usePrevious(price);

  let trend = "no change";
  if (previous !== undefined && price > previous) trend = "up from " + previous;
  if (previous !== undefined && price < previous) trend = "down from " + previous;

  return (
    <div>
      <p>Price: {price}</p>
      <p>Trend: {trend}</p>
      <button onClick={() => setPrice(price + 5)}>+5</button>
      <button onClick={() => setPrice(price - 5)}>-5</button>
    </div>
  );
}

=== practical | js | medium | recursion,data-transformation
# Flatten a Nested Category Tree
@@ prompt
Convert a nested category tree into a flat array. Each entry needs its id, name, parentId, depth, and a path such as "Electronics / Phones". Keep parents before their children, and don't change the input.
@@ code
const categories = [
  {
    id: 1,
    name: "Electronics",
    children: [
      { id: 2, name: "Phones", children: [{ id: 3, name: "Android" }] },
      { id: 4, name: "Laptops" },
    ],
  },
  { id: 5, name: "Books" },
];

function flattenCategories(categories) {
  // Your code here
}

console.log(flattenCategories(categories));
@@ hint
Write a recursive function that receives the parent's id, depth and path. flatMap lets you return the node followed by its flattened children.
@@ solution
const categories = [
  {
    id: 1,
    name: "Electronics",
    children: [
      { id: 2, name: "Phones", children: [{ id: 3, name: "Android" }] },
      { id: 4, name: "Laptops" },
    ],
  },
  { id: 5, name: "Books" },
];

function flattenCategories(nodes, parent = null) {
  return nodes.flatMap(({ children = [], id, name }) => {
    const node = {
      id,
      name,
      parentId: parent ? parent.id : null,
      depth: parent ? parent.depth + 1 : 0,
      path: parent ? parent.path + " / " + name : name,
    };
    return [node, ...flattenCategories(children, node)];
  });
}

flattenCategories(categories).forEach((c) => console.log(c.depth, c.path));

=== practical | js | medium | arrays,map
# Find the Second Most Frequent Numbers
@@ prompt
Return the numbers with the second highest frequency in an array. If several numbers share that frequency, return all of them. If there is no second frequency, return an empty array.
@@ code
function secondMostFrequent(numbers) {
  // Your code here
}

console.log(secondMostFrequent([1, 1, 1, 2, 2, 3, 3, 4])); // [2, 3]
console.log(secondMostFrequent([5, 5, 5]));                // []
console.log(secondMostFrequent([]));                       // []
@@ hint
Count with a Map, then take the unique counts and sort them in descending order. The second one is the frequency you need.
@@ solution
function secondMostFrequent(numbers) {
  const counts = new Map();
  for (const n of numbers) {
    counts.set(n, (counts.get(n) ?? 0) + 1);
  }

  // A Set removes ties, so index 1 is really the second frequency
  const target = [...new Set(counts.values())].sort((a, b) => b - a)[1];

  return [...counts].filter(([, count]) => count === target).map(([n]) => n);
}

console.log(secondMostFrequent([1, 1, 1, 2, 2, 3, 3, 4])); // [2, 3]
console.log(secondMostFrequent([5, 5, 5]));                // []
console.log(secondMostFrequent([]));                       // []

=== practical | js | medium | polyfills,prototypes
# Write Polyfills for filter() and find()
@@ prompt
Implement Array.prototype.myFilter and Array.prototype.myFind. Pass the value, index and array to the callback, support the optional thisArg, and match how the native methods treat gaps in an array: filter skips them, find does not.
@@ code
Array.prototype.myFilter = function (callback, thisArg) {
  // Your code here
};

Array.prototype.myFind = function (callback, thisArg) {
  // Your code here
};

console.log([1, 2, 3, 4].myFilter((n) => n % 2 === 0)); // [2, 4]
console.log([5, 8, 12].myFind((n) => n > 6));           // 8
@@ hint
Use callback.call(thisArg, value, index, array). To detect a gap, check whether the index exists with: i in this.
@@ solution
Array.prototype.myFilter = function (callback, thisArg) {
  if (typeof callback !== "function") {
    throw new TypeError(callback + " is not a function");
  }
  const result = [];
  for (let i = 0; i < this.length; i++) {
    // Skip gaps, as the native filter does
    if (i in this && callback.call(thisArg, this[i], i, this)) {
      result.push(this[i]);
    }
  }
  return result;
};

Array.prototype.myFind = function (callback, thisArg) {
  if (typeof callback !== "function") {
    throw new TypeError(callback + " is not a function");
  }
  for (let i = 0; i < this.length; i++) {
    // No gap check: the native find visits gaps as undefined
    if (callback.call(thisArg, this[i], i, this)) return this[i];
  }
  return undefined;
};

console.log([1, 2, 3, 4].myFilter((n) => n % 2 === 0)); // [2, 4]
console.log([5, 8, 12].myFind((n) => n > 6));           // 8

const sparse = [1, , 3];
console.log(sparse.myFilter(() => true).length); // 2
let visits = 0;
sparse.myFind(() => { visits++; return false; });
console.log(visits); // 3

// Clean up so the polyfills don't affect the rest of the page
delete Array.prototype.myFilter;
delete Array.prototype.myFind;
