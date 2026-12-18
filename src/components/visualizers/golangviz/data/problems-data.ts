export type GoHarborCategory =
  | 'Scheduler'
  | 'Channels'
  | 'Goroutines'
  | 'Memory'
  | 'Interfaces'
  | 'Runtime';

export interface GoHarborDrill {
  id: string;
  title: string;
  category: GoHarborCategory;
  difficulty: 'Deckhand' | 'Navigator' | 'Captain';
  symptom: string;
  code: string;
  prompt: string;
  options: string[];
  answer: number;
  explanation: string;
  fix: string;
}

export const GO_HARBOR_CATEGORIES: GoHarborCategory[] = [
  'Scheduler',
  'Channels',
  'Goroutines',
  'Memory',
  'Interfaces',
  'Runtime',
];

export const GO_HARBOR_DRILLS: GoHarborDrill[] = [
  {
    id: 'harbor-1',
    title: 'Unbuffered send blocks the only goroutine',
    category: 'Channels',
    difficulty: 'Deckhand',
    symptom: 'The program exits immediately with “all goroutines are asleep - deadlock!” before printing anything.',
    code: `ch := make(chan int)\nch <- 42\nfmt.Println(<-ch)`,
    prompt: 'Why does this program deadlock?',
    options: [
      'An unbuffered send blocks until another goroutine is ready to receive; because the only goroutine is blocked on the send, `<-ch` can never run.',
      'Channels can only carry strings, so sending `int` is rejected.',
      'The channel must be closed before the first send.',
      '`fmt.Println` consumes all channels in the process.',
    ],
    answer: 0,
    explanation:
      'Unbuffered channels are rendezvous points: the send completes only when a receiver is ready. With send and receive on the same goroutine, the send blocks first and the receiver is unreachable, so the runtime detects deadlock.',
    fix: 'Put the send in a separate goroutine, use a buffered channel (`make(chan int, 1)`), or receive first in a producer goroutine with coordination.',
  },
  {
    id: 'harbor-2',
    title: 'Range over a channel never exits',
    category: 'Channels',
    difficulty: 'Deckhand',
    symptom: 'A worker fan-in loop finishes all work but `for v := range out` hangs forever.',
    code: `out := make(chan int)\ngo func() {\n  for _, job := range jobs {\n    out <- job * 2\n  }\n}()\nfor v := range out {\n  results = append(results, v)\n}`,
    prompt: 'What is missing for `range out` to terminate?',
    options: [
      'The loop must use a fixed `for i := 0; i < len(jobs); i++` instead of range.',
      'The sender must `close(out)` when it finishes; a range over a channel only ends when the channel is closed.',
      'The channel must be buffered with capacity equal to len(jobs).',
      'The receiver must call `close(out)` after each read.',
    ],
    answer: 1,
    explanation:
      '`range` receives until the channel is closed and drained. Without a close, the receiver blocks after the last value waiting for a message that never comes. Only the sender (or a coordinating owner) should close the channel.',
    fix: 'defer close(out) inside the sending goroutine after the loop, or use `sync.WaitGroup` + a closer goroutine for fan-in.',
  },
  {
    id: 'harbor-3',
    title: 'Sending on a closed channel panics',
    category: 'Channels',
    difficulty: 'Deckhand',
    symptom: 'A producer panics with “send on closed channel” during shutdown.',
    code: `close(ch)\n// later, another worker still running:\nch <- result`,
    prompt: 'Which channel ownership rule prevents this panic?',
    options: [
      'Only the sender should close a channel, and every sender must stop before the channel is closed; receivers never close a shared channel.',
      'Receivers should close the channel before returning so senders know to stop.',
      'Wrap the send in a goroutine; panics in goroutines close channels safely.',
      'Channels should be closed twice to ensure all senders have flushed.',
    ],
    answer: 0,
    explanation:
      'Closing is a signal from sender(s) to receivers that no more values are coming. Sending on a closed channel panics, and closing a closed channel panics. Coordinate senders with a WaitGroup or context, then close once from the owning coordinator.',
    fix: 'Have one owner close the channel only after all producers finish (WaitGroup), or use a done/context channel to signal shutdown instead of closing shared input channels.',
  },
  {
    id: 'harbor-4',
    title: 'select spins at 100% CPU',
    category: 'Channels',
    difficulty: 'Navigator',
    symptom: 'A goroutine calling select in a loop pegs a CPU core even though no work is arriving.',
    code: `for {\n  select {\n  case msg := <-ch:\n    handle(msg)\n  default:\n    // check again\n  }\n}`,
    prompt: 'Why is this loop hot?',
    options: [
      'The default case makes select non-blocking, so the loop spins continuously when `ch` has no value.',
      'select always allocates a goroutine per iteration.',
      'Reading from a channel uses busy-wait polling internally.',
      'handle() blocks the scheduler even when idle.',
    ],
    answer: 0,
    explanation:
      'A `select` with a `default` never waits: if no case is ready it immediately runs default and loops. This is useful for non-blocking try-receive, but in an infinite loop it burns CPU. Remove default to block until work arrives, or use a ticker/context.',
    fix: 'Remove the default case so select parks the goroutine until a channel is ready, and add `case <-ctx.Done(): return` for shutdown.',
  },
  {
    id: 'harbor-5',
    title: 'Goroutines pile up after requests',
    category: 'Goroutines',
    difficulty: 'Navigator',
    symptom: 'Memory and goroutine counts grow steadily; pprof shows thousands of goroutines blocked on a channel send.',
    code: `func fetch(url string) string {\n  ch := make(chan string)\n  go func() {\n    ch <- httpGet(url)\n  }()\n  return <-ch\n}`,
    prompt: 'What is the leak pattern here?',
    options: [
      'Goroutines never return when the parent abandons the result or when the channel is unbuffered and no one receives (e.g., timeout path without select on ctx.Done()).',
      'httpGet always leaks exactly one OS thread.',
      'Goroutines are garbage collected only after the program exits.',
      'Channels larger than 1 byte leak memory by design.',
    ],
    answer: 0,
    explanation:
      'If the caller returns early due to timeout/cancellation or the result channel is unbuffered with no receiver, the spawned goroutine blocks on send forever, retaining its stack and captured references. Use a buffered size-1 channel or select on `ctx.Done()`, and pass context into network calls.',
    fix: 'Create the channel with capacity 1 or `select { case ch <- result: case <-ctx.Done(): }`, and derive a cancellable context for the request.',
  },
  {
    id: 'harbor-6',
    title: 'Map panic under concurrent writes',
    category: 'Runtime',
    difficulty: 'Navigator',
    symptom: 'An HTTP server crashes with “fatal error: concurrent map writes” under traffic.',
    code: `var cache = map[string]string{}\n\nfunc set(k, v string) {\n  cache[k] = v // called from handler goroutines\n}`,
    prompt: 'Which synchronization is required?',
    options: [
      'Wrap map access with a mutex (or use sync.Map / a single owning goroutine) because Go maps are not safe for concurrent writes.',
      'Preallocate the map with `make(map[string]string, 1000)`; capacity prevents races.',
      'Mark the map as `var cache = sync.Map{}` and keep using `cache[k] = v`.',
      'Set GOMAXPROCS=1 so only one handler runs.',
    ],
    answer: 0,
    explanation:
      'The runtime detects concurrent map writes and aborts the process. Maps have no internal locking. Guard reads and writes with `sync.RWMutex` (or shard/own the map) and run tests with `-race`.',
    fix: 'Use a `sync.RWMutex` around all reads/writes, or sync.Map when the access pattern fits, and verify with `go test -race ./...`.',
  },
  {
    id: 'harbor-7',
    title: 'Loop variable captured by goroutine',
    category: 'Goroutines',
    difficulty: 'Deckhand',
    symptom: 'Every spawned worker logs the same final index value.',
    code: `for _, id := range ids {\n  go func() {\n    process(id)\n  }()\n}`,
    prompt: 'Why do all workers see the same id?',
    options: [
      'In Go versions before 1.22, range variables are reused across iterations, so closures capture the same variable; pass `id` as a parameter or recreate it inside the loop.',
      'Goroutine closures cannot read loop variables at all.',
      'The `go` keyword defers the function until after the loop and discards arguments.',
      'Range loops copy slices, so ids has only one element.',
    ],
    answer: 0,
    explanation:
      'Before Go 1.22, the loop variable had a single instance reused each iteration, so closures often observed the final value. Go 1.22 changed loop variable scoping per iteration, but passing the value explicitly remains clear and works on older toolchains. Always run the race detector.',
    fix: 'go func(id string) { process(id) }(id) or id := id before the closure; upgrade to Go 1.22+ for per-iteration loop vars.',
  },
  {
    id: 'harbor-8',
    title: 'Slice append overwrites neighboring data',
    category: 'Memory',
    difficulty: 'Navigator',
    symptom: 'Appending to one slice unexpectedly mutates another slice’s contents.',
    code: `base := make([]int, 0, 4)\nbase = append(base, 1, 2)\na := base[:1]\nb := append(a, 99)\nfmt.Println(base, b)`,
    prompt: 'Why did `base` change when appending to `a`?',
    options: [
      'Slices share an underlying array; appending within capacity writes into the same backing array slot that base still views.',
      '`base[:1]` copies the values into a new array, so b should not affect base.',
      'Go pads slices with zeros, so element 1 is always 99 after slicing.',
      'Appending always sorts the slice and shifts elements.',
    ],
    answer: 0,
    explanation:
      'A slice is a descriptor (pointer, len, cap). `a := base[:1]` keeps base’s backing array pointer with capacity 4. Appending 99 writes at index 1, the slot base still sees as its second element. Use full slice expressions (`base[:1:1]`) or copy to force a separate array.',
    fix: 'Isolate with `a := append([]int(nil), base[:1]...)` or a full slice expression `base[:1:1]` so append allocates a new array.',
  },
  {
    id: 'harbor-9',
    title: 'Typed nil interface is not nil',
    category: 'Interfaces',
    difficulty: 'Captain',
    symptom: 'A function returns an error that compares `err != nil`, even though the underlying error pointer is nil.',
    code: `type MyErr struct{ msg string }\nfunc (e *MyErr) Error() string { return e.msg }\n\nfunc check() error {\n  var p *MyErr = nil\n  return p // assigned typed nil\n}`,
    prompt: 'Why is `check() != nil` true?',
    options: [
      'An interface value is (type, data); returning a typed nil pointer stores type `*MyErr` with nil data, so the interface itself is non-nil.',
      'Error is a special interface that cannot hold nil values.',
      'Comparing interfaces with nil panics unless the pointer is dereferenced first.',
      'The compiler rewrites return p to a non-nil zero struct.',
    ],
    answer: 0,
    explanation:
      'A nil interface has no type and no value. An interface holding a nil pointer has a concrete type, so it is not equal to nil. This is a classic cause of unexpected error branches.',
    fix: 'Return literal nil on success, or check with reflection only if necessary; never return a typed nil pointer as an error interface.',
  },
  {
    id: 'harbor-10',
    title: 'Defer argument evaluated immediately',
    category: 'Goroutines',
    difficulty: 'Navigator',
    symptom: 'A cleanup function logs the old counter value instead of the value after the function finishes.',
    code: `x := 1\ndefer fmt.Println("x =", x)\nx = 2\n\n// prints x = 1`,
    prompt: 'Why does defer print 1?',
    options: [
      'Defer arguments are evaluated when the defer statement executes, not when the deferred call runs; use a closure to capture the final value.',
      'Defer always runs before the preceding line executes.',
      'fmt.Println buffers the first argument before the defer runs.',
      'The defer keyword creates a copy of the whole stack frame at declaration.',
    ],
    answer: 0,
    explanation:
      '`defer` evaluates the function value and its arguments immediately, then schedules the call for function exit. To read late values, defer a closure: `defer func() { fmt.Println(x) }()`.',
    fix: 'Use a deferred closure for late-bound values, and remember deferred calls run LIFO.',
  },
  {
    id: 'harbor-11',
    title: 'String bytes copy question',
    category: 'Memory',
    difficulty: 'Navigator',
    symptom: 'Converting a large `[]byte` to `string` clones memory and increases heap usage.',
    code: `s := string(bigByteSlice)\nprocess(s)`,
    prompt: 'What is true about Go string conversion from bytes?',
    options: [
      'Converting `[]byte` to `string` copies bytes because strings are immutable; avoid unnecessary conversions or use strings.Builder / unsafe only with proven need.',
      'The conversion aliases the bytes with zero copy, so mutating the slice changes the string.',
      'Go interns every string conversion in a global table.',
      'Converting to string only copies the first 64 bytes; the rest is referenced.',
    ],
    answer: 0,
    explanation:
      'Strings are immutable and backed by a pointer + length; converting a mutable byte slice creates a copy so later slice mutations cannot change the string. Repeated conversions in hot paths allocate heavily.',
    fix: 'Keep data as bytes when possible, stream via io.Reader/Writer, or use strings.Builder for concatenation; avoid unsafe zero-copy unless benchmarked and documented.',
  },
  {
    id: 'harbor-12',
    title: 'Why CPU profile shows GC overhead',
    category: 'Runtime',
    difficulty: 'Captain',
    symptom: 'A high-throughput handler allocates a new buffer per request and spends a large share of CPU in garbage collection.',
    code: `func handler(...) {\n  buf := make([]byte, 32*1024)\n  // use buf for a moment\n}`,
    prompt: 'Which optimization most directly reduces GC pressure?',
    options: [
      'Reuse buffers with `sync.Pool` (or stack/smaller buffers), keep allocations out of hot paths, and profile with allocs/pprof before tuning GOGC.',
      'Call runtime.GC() after every request to keep heap empty.',
      'Set GOGC=off and disable garbage collection in production.',
      'Convert all allocations to string concatenation.',
    ],
    answer: 0,
    explanation:
      'Reusing buffers amortizes allocation and reduces traced heap work. `runtime.GC()` per request adds latency and CPU; disabling GC causes memory growth. Measure first with alloc profiles, then pool only buffers that are truly reused and zero them before pooling.',
    fix: 'Use `sync.Pool` for temporary buffers (reset length before reuse), reduce size when possible, and validate allocation reduction with `go test -benchmem` / pprof allocs.',
  },
];
