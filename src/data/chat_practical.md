=== practical | react | medium | forms,validation
# Build a Form with Real-Time Validation
@@ prompt
Build a sign-up form with name, email and password. Name is required, email must look valid, and password needs at least 8 characters. Show a field's error only after the user leaves that field, then update it as they type. Submitting shows every error and moves focus to the first invalid field. Use one change handler for all fields, and connect errors to inputs for screen readers.
@@ code
import { useRef, useState } from "react";

const FIELDS = [
  { name: "name", label: "Name", type: "text" },
  { name: "email", label: "Email", type: "email" },
  { name: "password", label: "Password", type: "password" },
];

function validate(values) {
  // Return an object such as { email: "Enter a valid email" }
  return {};
}

function App() {
  const [values, setValues] = useState({ name: "", email: "", password: "" });

  // Your code here

  return (
    <form noValidate>
      {FIELDS.map((f) => (
        <p key={f.name}>
          <label htmlFor={f.name}>{f.label}</label>{" "}
          <input id={f.name} name={f.name} type={f.type} />
        </p>
      ))}
      <button>Sign up</button>
    </form>
  );
}
@@ hint
Errors can be calculated from the values on every render, so they don't need state. You only need to store which fields have been touched. Use event.target.name to update the right value.
@@ solution
import { useRef, useState } from "react";

const FIELDS = [
  { name: "name", label: "Name", type: "text" },
  { name: "email", label: "Email", type: "email" },
  { name: "password", label: "Password", type: "password" },
];

function validate(values) {
  const errors = {};
  if (!values.name.trim()) errors.name = "Enter your name";
  if (!/^\S+@\S+\.\S+$/.test(values.email)) errors.email = "Enter a valid email";
  if (values.password.length < 8) errors.password = "Use at least 8 characters";
  return errors;
}

function App() {
  const [values, setValues] = useState({ name: "", email: "", password: "" });
  const [touched, setTouched] = useState({});
  const [done, setDone] = useState(false);
  const formRef = useRef(null);

  // Calculated from values, so it can never be out of date
  const errors = validate(values);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((v) => ({ ...v, [name]: value }));
  };

  const handleBlur = (e) => {
    const { name } = e.target;
    setTouched((t) => ({ ...t, [name]: true }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setTouched({ name: true, email: true, password: true });
    const firstInvalid = FIELDS.find((f) => errors[f.name]);
    if (firstInvalid) formRef.current.elements[firstInvalid.name].focus();
    else setDone(true);
  };

  if (done) return <p role="status">Welcome, {values.name}!</p>;

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate>
      {FIELDS.map((f) => {
        const error = touched[f.name] && errors[f.name];
        return (
          <p key={f.name}>
            <label htmlFor={f.name}>{f.label}</label>{" "}
            <input
              id={f.name}
              name={f.name}
              type={f.type}
              value={values[f.name]}
              onChange={handleChange}
              onBlur={handleBlur}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? f.name + "-error" : undefined}
            />
            {error && (
              <span id={f.name + "-error"} style={{ color: "crimson" }}> {error}</span>
            )}
          </p>
        );
      })}
      <button>Sign up</button>
    </form>
  );
}

=== practical | react | hard | data-fetching,performance
# Build an Infinite Scroll List
@@ prompt
Load items 10 at a time as the user scrolls to the bottom of a box. Never request the same page twice, show a loading message, stop when there is nothing left, and offer a Retry button when a page fails. Page 3 fails the first time.
@@ code
import { useCallback, useEffect, useRef, useState } from "react";

// Fake API: 35 items, and page 3 fails once
let failedOnce = false;
function fetchPage(page) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (page === 3 && !failedOnce) {
        failedOnce = true;
        reject(new Error("Network error"));
        return;
      }
      const start = (page - 1) * 10;
      const count = Math.max(0, Math.min(10, 35 - start));
      const items = Array.from({ length: count }, (_, i) => "Item " + (start + i + 1));
      resolve({ items, hasMore: start + 10 < 35 });
    }, 400);
  });
}

function App() {
  // Your code here
  return <div style={{ height: 200, overflow: "auto", border: "1px solid gray" }} />;
}
@@ hint
Put an empty element after the list and watch it with an IntersectionObserver whose root is the box. Keep a "busy" flag in a ref, because state would still be old if the observer fires twice quickly.
@@ solution
import { useCallback, useEffect, useRef, useState } from "react";

// Fake API: 35 items, and page 3 fails once
let failedOnce = false;
function fetchPage(page) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (page === 3 && !failedOnce) {
        failedOnce = true;
        reject(new Error("Network error"));
        return;
      }
      const start = (page - 1) * 10;
      const count = Math.max(0, Math.min(10, 35 - start));
      const items = Array.from({ length: count }, (_, i) => "Item " + (start + i + 1));
      resolve({ items, hasMore: start + 10 < 35 });
    }, 400);
  });
}

function App() {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState("idle"); // idle | loading | error | done
  const nextPage = useRef(1);
  const busy = useRef(false);
  const box = useRef(null);
  const sentinel = useRef(null);

  const loadMore = useCallback(async () => {
    // A ref updates at once, so two quick calls can't both get through
    if (busy.current) return;
    busy.current = true;
    setStatus("loading");
    try {
      const page = await fetchPage(nextPage.current);
      nextPage.current += 1;
      setItems((prev) => [...prev, ...page.items]);
      setStatus(page.hasMore ? "idle" : "done");
    } catch {
      setStatus("error");
    } finally {
      busy.current = false;
    }
  }, []);

  // Observing again after each load also covers a page too short to fill the box
  useEffect(() => {
    if (status !== "idle") return;
    const observer = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && loadMore(),
      { root: box.current, rootMargin: "50px" }
    );
    observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, [status, loadMore]);

  return (
    <div ref={box} style={{ height: 200, overflow: "auto", border: "1px solid gray" }}>
      <ul>
        {items.map((item) => <li key={item}>{item}</li>)}
      </ul>
      <div ref={sentinel} style={{ height: 1 }} />
      <p role="status">
        {status === "loading" && "Loading…"}
        {status === "done" && "That's everything."}
        {status === "error" && "Couldn't load more. "}
        {status === "error" && <button onClick={loadMore}>Retry</button>}
      </p>
    </div>
  );
}

=== practical | react | medium | lld,navigation,accessibility
# Build a Sidebar with Nested Submenus
@@ prompt
Render a sidebar from the menu tree, to any depth. Items with children expand and collapse. The section containing the current page starts open and the current link is marked. A button collapses the whole sidebar. Use buttons, aria-expanded and aria-current.
@@ code
import { useState } from "react";

const MENU = [
  { id: "home", label: "Home" },
  {
    id: "reports",
    label: "Reports",
    children: [
      { id: "sales", label: "Sales" },
      { id: "regions", label: "Regions", children: [{ id: "kerala", label: "Kerala" }] },
    ],
  },
  { id: "settings", label: "Settings", children: [{ id: "team", label: "Team" }] },
];

function MenuItem({ item, current, onSelect }) {
  // Your code here
  return <li>{item.label}</li>;
}

function App() {
  const [current, setCurrent] = useState("kerala");

  return (
    <nav aria-label="Main">
      <ul>
        {MENU.map((item) => (
          <MenuItem key={item.id} item={item} current={current} onSelect={setCurrent} />
        ))}
      </ul>
    </nav>
  );
}
@@ hint
MenuItem can render itself for each child. Write a helper that checks whether an item or any of its descendants is the current page, and use it as the starting value of the open state.
@@ solution
import { useState } from "react";

const MENU = [
  { id: "home", label: "Home" },
  {
    id: "reports",
    label: "Reports",
    children: [
      { id: "sales", label: "Sales" },
      { id: "regions", label: "Regions", children: [{ id: "kerala", label: "Kerala" }] },
    ],
  },
  { id: "settings", label: "Settings", children: [{ id: "team", label: "Team" }] },
];

const contains = (item, id) =>
  item.id === id || (item.children ?? []).some((child) => contains(child, id));

function MenuItem({ item, current, onSelect }) {
  const [open, setOpen] = useState(() => contains(item, current));

  if (!item.children) {
    const active = item.id === current;
    return (
      <li>
        <button
          aria-current={active ? "page" : undefined}
          style={{ fontWeight: active ? 700 : 400 }}
          onClick={() => onSelect(item.id)}
        >
          {item.label}
        </button>
      </li>
    );
  }

  return (
    <li>
      <button aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {open ? "▾" : "▸"} {item.label}
      </button>
      {open && (
        <ul>
          {item.children.map((child) => (
            <MenuItem key={child.id} item={child} current={current} onSelect={onSelect} />
          ))}
        </ul>
      )}
    </li>
  );
}

function App() {
  const [current, setCurrent] = useState("kerala");
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div style={{ display: "flex", gap: 16 }}>
      <nav aria-label="Main" style={{ width: collapsed ? 60 : 200 }}>
        <button aria-expanded={!collapsed} onClick={() => setCollapsed((c) => !c)}>
          Menu
        </button>
        {/* Hidden, not removed, so open submenus are remembered */}
        <ul hidden={collapsed}>
          {MENU.map((item) => (
            <MenuItem key={item.id} item={item} current={current} onSelect={setCurrent} />
          ))}
        </ul>
      </nav>
      <main>Page: {current}</main>
    </div>
  );
}

=== practical | react | medium | hooks,throttle
# Build a Button That Ignores Rapid Clicks
@@ prompt
Write a useThrottledCallback(fn, delay) hook. The first click runs at once, and more clicks within the delay are ignored. The returned function must keep the same reference between renders and always call the latest fn. Count the clicks and the API calls to prove it works.
@@ code
import { useCallback, useLayoutEffect, useRef, useState } from "react";

function useThrottledCallback(fn, delay) {
  // Your code here
  return fn;
}

function App() {
  const [clicks, setClicks] = useState(0);
  const [calls, setCalls] = useState(0);

  const callApi = useThrottledCallback(() => setCalls((c) => c + 1), 1000);

  return (
    <div>
      <button onClick={() => { setClicks((c) => c + 1); callApi(); }}>Save</button>
      <p>Clicks: {clicks}, API calls: {calls}</p>
    </div>
  );
}
@@ hint
Keep the time of the last call in a ref, because changing it shouldn't cause a render. Keep fn in another ref that you update after each render.
@@ solution
import { useCallback, useLayoutEffect, useRef, useState } from "react";

function useThrottledCallback(fn, delay) {
  const latest = useRef(fn);
  const lastCall = useRef(-Infinity);

  // Always call the newest fn, without changing the returned function
  useLayoutEffect(() => {
    latest.current = fn;
  });

  return useCallback((...args) => {
    const now = performance.now();
    if (now - lastCall.current < delay) return;
    lastCall.current = now;
    latest.current(...args);
  }, [delay]);
}

function App() {
  const [clicks, setClicks] = useState(0);
  const [calls, setCalls] = useState(0);

  const callApi = useThrottledCallback(() => setCalls((c) => c + 1), 1000);

  return (
    <div>
      <button onClick={() => { setClicks((c) => c + 1); callApi(); }}>Save</button>
      <p>Clicks: {clicks}, API calls: {calls}</p>
    </div>
  );
}

// For a real save, also disable the button until the request finishes:
// a slow request can take longer than any fixed delay.

=== practical | react | easy | effects,timers
# Build a Digital Clock with Pause
@@ prompt
Show the current time as HH:MM:SS, updated every second, with a Pause / Resume button. No timer may be left running while the clock is paused or after it unmounts.
@@ code
import { useEffect, useState } from "react";

function App() {
  const [now, setNow] = useState(() => new Date());
  const [running, setRunning] = useState(true);

  // Your code here

  return (
    <div>
      <p>00:00:00</p>
      <button>Pause</button>
    </div>
  );
}
@@ hint
Start the interval in an effect that depends on running, and clear it in the cleanup. Read a new Date() on each tick instead of adding a second, because timers are often late.
@@ solution
import { useEffect, useState } from "react";

const pad = (n) => String(n).padStart(2, "0");
const format = (d) =>
  [d.getHours(), d.getMinutes(), d.getSeconds()].map(pad).join(":");

function App() {
  const [now, setNow] = useState(() => new Date());
  const [running, setRunning] = useState(true);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, [running]);

  const toggle = () => {
    if (!running) setNow(new Date()); // catch up at once
    setRunning(!running);
  };

  return (
    <div>
      <time style={{ fontSize: 32, fontVariantNumeric: "tabular-nums" }}>{format(now)}</time>
      <p><button onClick={toggle}>{running ? "Pause" : "Resume"}</button></p>
    </div>
  );
}

=== practical | react | medium | state,reducers
# Build a Quiz App
@@ prompt
Show one question at a time. After an answer is chosen, show whether it was right and lock the choices, then allow Next. At the end show the score and a Restart button. Store as little state as possible.
@@ code
import { useState } from "react";

const QUESTIONS = [
  { text: "Which Hook runs after the browser paints?", options: ["useMemo", "useEffect", "useRef"], answer: 1 },
  { text: "What does JSX compile to?", options: ["HTML", "Function calls", "Strings"], answer: 1 },
  { text: "Which value does React render?", options: ["false", "null", "0"], answer: 2 },
];

function App() {
  // Your code here
  return <p>{QUESTIONS[0].text}</p>;
}
@@ hint
An array of chosen answers and the current position are enough. The score, whether a question is answered and whether the quiz is finished can all be calculated.
@@ solution
import { useState } from "react";

const QUESTIONS = [
  { text: "Which Hook runs after the browser paints?", options: ["useMemo", "useEffect", "useRef"], answer: 1 },
  { text: "What does JSX compile to?", options: ["HTML", "Function calls", "Strings"], answer: 1 },
  { text: "Which value does React render?", options: ["false", "null", "0"], answer: 2 },
];

function App() {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState([]);

  // Calculated, so it can't disagree with the answers
  const score = answers.filter((a, i) => a === QUESTIONS[i].answer).length;

  if (index === QUESTIONS.length) {
    return (
      <div>
        <p role="status">You scored {score} of {QUESTIONS.length}</p>
        <button onClick={() => { setIndex(0); setAnswers([]); }}>Restart</button>
      </div>
    );
  }

  const question = QUESTIONS[index];
  const chosen = answers[index];
  const answered = chosen !== undefined;

  return (
    <div>
      <p>Question {index + 1} of {QUESTIONS.length}</p>
      <h3>{question.text}</h3>
      {question.options.map((option, i) => (
        <button key={option} disabled={answered} onClick={() => setAnswers([...answers, i])}>
          {option}
        </button>
      ))}
      <p role="status">
        {answered && (chosen === question.answer
          ? "Correct!"
          : "The answer is " + question.options[question.answer])}
      </p>
      {answered && <button onClick={() => setIndex(index + 1)}>Next</button>}
    </div>
  );
}

=== practical | react | medium | hooks,storage
# Build a To-Do List That Survives a Reload
@@ prompt
Build a to-do list where you can add, complete, delete and filter items (All, Active, Done). Write a useLocalStorage(key, initial) hook so the list is still there after a reload. The app must keep working when the saved data is damaged or storage is blocked.
@@ code
import { useEffect, useState } from "react";

function useLocalStorage(key, initial) {
  // Your code here
  return useState(initial);
}

function App() {
  const [todos, setTodos] = useLocalStorage("demo-todos", []);
  const [text, setText] = useState("");

  return (
    <form onSubmit={(e) => e.preventDefault()}>
      <input aria-label="New task" value={text} onChange={(e) => setText(e.target.value)} />
      <button>Add</button>
    </form>
  );
}
@@ hint
Read storage once with a lazy initial state function, wrapped in try/catch. Save in an effect. The filtered list should be calculated, not stored.
@@ solution
import { useEffect, useState } from "react";

function useLocalStorage(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      const saved = localStorage.getItem(key);
      return saved === null ? initial : JSON.parse(saved);
    } catch {
      return initial; // damaged JSON or blocked storage
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage is full or blocked: keep working in memory
    }
  }, [key, value]);

  return [value, setValue];
}

const FILTERS = {
  All: () => true,
  Active: (t) => !t.done,
  Done: (t) => t.done,
};

function App() {
  const [todos, setTodos] = useLocalStorage("demo-todos", []);
  const [text, setText] = useState("");
  const [filter, setFilter] = useState("All");

  const add = (e) => {
    e.preventDefault();
    const title = text.trim();
    if (!title) return;
    setTodos((list) => [...list, { id: Date.now() + Math.random(), title, done: false }]);
    setText("");
  };

  const toggle = (id) =>
    setTodos((list) => list.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  const remove = (id) => setTodos((list) => list.filter((t) => t.id !== id));

  return (
    <div>
      <form onSubmit={add}>
        <input aria-label="New task" value={text} onChange={(e) => setText(e.target.value)} />
        <button>Add</button>
      </form>
      {Object.keys(FILTERS).map((name) => (
        <button key={name} aria-pressed={filter === name} onClick={() => setFilter(name)}>
          {name}
        </button>
      ))}
      <ul>
        {todos.filter(FILTERS[filter]).map((t) => (
          <li key={t.id}>
            <label style={{ textDecoration: t.done ? "line-through" : "none" }}>
              <input type="checkbox" checked={t.done} onChange={() => toggle(t.id)} /> {t.title}
            </label>{" "}
            <button aria-label={"Delete " + t.title} onClick={() => remove(t.id)}>✕</button>
          </li>
        ))}
      </ul>
      <p>{todos.filter(FILTERS.Active).length} left</p>
    </div>
  );
}

=== practical | react | medium | components,algorithms
# Build a Page Number Bar with Gaps
@@ prompt
Build a Pagination component that takes page, total and onChange. Always show the first and last pages, the current page and one neighbour on each side, with … for gaps. Page 5 of 10 shows 1 … 4 5 6 … 10. Never show … for a gap of a single page: show that page instead.
@@ code
import { useState } from "react";

function getPages(page, total) {
  // Return an array such as [1, "…", 4, 5, 6, "…", 10]
  return [];
}

function Pagination({ page, total, onChange }) {
  // Your code here
  return null;
}

function App() {
  const [page, setPage] = useState(5);
  return <Pagination page={page} total={10} onChange={setPage} />;
}
@@ hint
Collect the numbers to show first, then walk through them in order. When two neighbours differ by 2, add the missing page. When they differ by more, add the gap.
@@ solution
import { useState } from "react";

function getPages(page, total) {
  const shown = [1, page - 1, page, page + 1, total]
    .filter((n) => n >= 1 && n <= total);
  const sorted = [...new Set(shown)].sort((a, b) => a - b);

  const result = [];
  sorted.forEach((n, i) => {
    const gap = i === 0 ? 1 : n - sorted[i - 1];
    if (gap === 2) result.push(n - 1);
    if (gap > 2) result.push("…");
    result.push(n);
  });
  return result;
}

function Pagination({ page, total, onChange }) {
  return (
    <nav aria-label="Pages">
      <button disabled={page === 1} onClick={() => onChange(page - 1)}>Previous</button>
      {getPages(page, total).map((p, i) =>
        p === "…" ? (
          <span key={"gap-" + i}> … </span>
        ) : (
          <button
            key={p}
            aria-current={p === page ? "page" : undefined}
            style={{ fontWeight: p === page ? 700 : 400 }}
            onClick={() => onChange(p)}
          >
            {p}
          </button>
        )
      )}
      <button disabled={page === total} onClick={() => onChange(page + 1)}>Next</button>
    </nav>
  );
}

function App() {
  const [page, setPage] = useState(5);
  return <Pagination page={page} total={10} onChange={setPage} />;
}

=== practical | react | medium | effects,accessibility
# Build an Auto-Playing Carousel
@@ prompt
Build a carousel that moves to the next slide every 2 seconds and wraps around at both ends. Add Previous, Next and dot buttons. It must pause while the mouse is over it or something inside has focus, and choosing a slide must restart the 2 second wait.
@@ code
import { useEffect, useState } from "react";

const SLIDES = [
  { title: "Mountains", color: "#c7d2fe" },
  { title: "Beaches", color: "#fde68a" },
  { title: "Forests", color: "#bbf7d0" },
];

function App() {
  const [index, setIndex] = useState(0);
  // Your code here
  return <div style={{ background: SLIDES[index].color, padding: 40 }}>{SLIDES[index].title}</div>;
}
@@ hint
Use setTimeout in an effect that depends on index. Every change, by timer or by hand, then starts a fresh wait. For wrapping backwards, add the length before using %.
@@ solution
import { useEffect, useState } from "react";

const SLIDES = [
  { title: "Mountains", color: "#c7d2fe" },
  { title: "Beaches", color: "#fde68a" },
  { title: "Forests", color: "#bbf7d0" },
];

function App() {
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const paused = hovered || focused;

  const go = (step) => setIndex((i) => (i + step + SLIDES.length) % SLIDES.length);

  // Depends on index, so every slide gets a full 2 seconds
  useEffect(() => {
    if (paused) return;
    const id = setTimeout(() => setIndex((i) => (i + 1) % SLIDES.length), 2000);
    return () => clearTimeout(id);
  }, [index, paused]);

  const slide = SLIDES[index];

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Places"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
    >
      <div style={{ background: slide.color, color: "#111", padding: 40 }}>{slide.title}</div>
      <button onClick={() => go(-1)}>Previous</button>
      {SLIDES.map((s, i) => (
        <button
          key={s.title}
          aria-label={"Show " + s.title}
          aria-current={i === index}
          onClick={() => setIndex(i)}
        >
          {i === index ? "●" : "○"}
        </button>
      ))}
      <button onClick={() => go(1)}>Next</button>
    </section>
  );
}
