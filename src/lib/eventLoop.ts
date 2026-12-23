export type Token = 'start' | 'timeout' | 'promise' | 'end';

export interface LoopState {
  stack?: Token;
  micro?: Token;
  task?: Token;
  out: Token[];
}

export const LOOP_CODE = `console.log('start');
setTimeout(() => console.log('timeout'), 0);
Promise.resolve().then(() => console.log('promise'));
console.log('end');`;

/** `line` is the zero-based line being run. */
export const LOOP_STEPS: { line?: number; note: string; state: LoopState }[] = [
  { note: 'Four lines. In what order do they log?', state: { out: [] } },
  { line: 0, note: 'Synchronous code runs straight away.', state: { stack: 'start', out: [] } },
  { line: 1, note: 'setTimeout parks its callback as a task, even at 0 ms.', state: { task: 'timeout', out: ['start'] } },
  { line: 2, note: 'then() queues its callback as a microtask.', state: { task: 'timeout', micro: 'promise', out: ['start'] } },
  { line: 3, note: 'The last line is synchronous too.', state: { task: 'timeout', micro: 'promise', stack: 'end', out: ['start'] } },
  { note: 'The stack is empty. Microtasks go first.', state: { task: 'timeout', micro: 'promise', out: ['start', 'end'] } },
  { note: 'The promise callback jumps ahead of the timer.', state: { task: 'timeout', stack: 'promise', out: ['start', 'end'] } },
  { note: 'No microtasks are left, so the next task may run.', state: { task: 'timeout', out: ['start', 'end', 'promise'] } },
  { note: 'The timer finally gets its turn.', state: { stack: 'timeout', out: ['start', 'end', 'promise'] } },
  { note: 'start, end, promise, timeout.', state: { out: ['start', 'end', 'promise', 'timeout'] } },
];
