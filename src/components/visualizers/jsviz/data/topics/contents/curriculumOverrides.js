// Curated content overrides for 2027 curriculum concepts whose legacy content mapping was too loose.
// Each override keeps the existing quiz bank attached while replacing the reading content.
export const TOPIC_CONTENT_OVERRIDES_2027 = {
  'what-is-javascript-history-evolution-ecmascript': {
    definition:
      'JavaScript is a high-level, dynamically typed programming language created by Brendan Eich at Netscape in 1995. Its core behaviour is standardized as **ECMAScript** (ECMA-262), maintained by the TC39 committee, with a new edition published every year since ES2015. Today the same language runs in browsers, servers, edge functions, and mobile apps.',
    syntax: `// A small JavaScript program\nconst language = "JavaScript";\nconst edition = "ECMAScript 2026";\nconsole.log(\`\${language} implements \${edition}\`);`,
    examples: [
      {
        title: 'Netscape 1995: ten days to a first prototype',
        code: `// Brendan Eich built the first prototype in May 1995.\n// It was called Mocha, then LiveScript, then JavaScript.\nfunction showGreeting() {\n  alert("Welcome to the World Wide Web!");\n}\n// Early pages wired it directly into HTML attributes:\n// <button onclick="showGreeting()">Say hello</button>`,
        explanation:
          'JavaScript was created independently of Java. The name was a 1995 marketing collaboration with Sun Microsystems, which is why the two languages share a name but almost nothing else.',
      },
      {
        title: 'Annual ECMAScript editions since ES2015',
        code: `// ES2015 (ES6) shipped let/const, arrow functions, classes, and Promises.\nconst double = (n) => n * 2;\nclass Counter {\n  #value = 0;\n  increment() { return ++this.#value; }\n}\n\n// ES2020 added BigInt, optional chaining, and nullish coalescing.\nconst total = 10n ** 18n;`,
        explanation:
          'Since ES2015, TC39 publishes a yearly snapshot of every proposal that reaches Stage 4. Features move through Stage 0 (idea) to Stage 4 (finished) before appearing in an edition.',
      },
      {
        title: 'One language, many host environments',
        code: `// Core language: the same everywhere\nconst nums = [1, 2, 3];\nconst sum = nums.reduce((a, b) => a + b, 0);\n\n// Host APIs differ by runtime\nconst inBrowser = typeof window !== "undefined";\nconst inNode = typeof process !== "undefined" && !!process.versions?.node;\nconsole.log({ sum, inBrowser, inNode });`,
        explanation:
          'ECMAScript defines the language: values, syntax, objects, and semantics. The host environment supplies extra APIs such as the DOM in browsers or the file system in Node.js.',
      },
      {
        title: 'Strict mode and modern defaults',
        code: `"use strict";\n\nfunction greet(name = "world") {\n  return \`Hello, \${name}!\`;\n}\n\nconsole.log(greet());`,
        explanation:
          'ES modules and class bodies are strict by default. Strict mode turns silent mistakes such as assigning to an undeclared variable into early errors.',
      },
    ],
    useCases: [
      '**Use ECMAScript as the compatibility baseline:** features that reached Stage 4 are implemented by modern browsers and Node.js.',
      '**Check MDN or the ECMA-262 spec** when engines appear to disagree instead of relying on old forum answers.',
      '**Learn the host separately from the language:** DOM APIs, Node modules, and Web APIs are not part of ECMAScript itself.',
      '**Prefer modern modules and strict mode** so errors surface early instead of becoming accidental globals.',
    ],
    memoryModel: `**Specification vs implementation:**
- **ECMA-262** defines language semantics in abstract operations.
- **Engines** such as V8, SpiderMonkey, and JavaScriptCore implement the spec and add JIT compilation and garbage collection.

**Where the host fits:**
- The engine executes core JavaScript (values, functions, objects, promises).
- The **host** supplies globals and I/O: \`document\` in browsers, \`fs\` and \`process\` in Node.js, plus timers and networking.
- A function or module can run unchanged in any runtime only if it stays within the core language or uses portable APIs such as \`console\`, \`fetch\`, and \`globalThis\`.`,
  },

  'javascript-runtime-environments-browser-vs-nodejs': {
    definition:
      'A JavaScript runtime environment combines a language engine with the host APIs around it. Browsers pair an engine with the DOM, Web Storage, Fetch, and the browser event loop. Node.js pairs V8 with libuv, file-system and network modules, and the `process` and `global` objects. The core language is the same; the available globals and I/O rules change.',
    syntax: `// Browser host API\nwindow.localStorage.setItem("theme", "dark");\n\n// Node.js host API\nimport { readFile } from "node:fs/promises";\nconst pkg = await readFile("package.json", "utf8");\nconsole.log(process.version, typeof window, pkg.length);`,
    examples: [
      {
        title: 'Detect the host safely',
        code: `const isBrowser =\n  typeof window !== "undefined" &&\n  typeof window.document !== "undefined";\n\nconst isNode =\n  typeof process !== "undefined" &&\n  Boolean(process.versions?.node);\n\nconsole.log({ isBrowser, isNode });`,
        explanation:
          'Guard host-specific globals with typeof before using them. Referencing window in Node.js or process in a browser throws a ReferenceError unless you check first.',
      },
      {
        title: 'globalThis is the portable global object',
        code: `// In a browser tab: globalThis === window\n// In Node.js:       globalThis === global\n// In a worker:      globalThis === self\n\nglobalThis.appName = "JSViz";\nconsole.log(globalThis.appName);`,
        explanation:
          'Each host names its top-level object differently. globalThis points to the same global object across browsers, Node.js, and workers, so shared code can avoid host-specific names.',
      },
      {
        title: 'Network requests follow host rules',
        code: `// Browsers enforce CORS on cross-origin fetch() calls\n// and resolve relative URLs against the page origin.\nconst res = await fetch("https://api.example.com/data");\nconst data = await res.json();\nconsole.log(data);\n\n// Node.js fetch() has no CORS, but requires absolute URLs\n// and runs with full network access from the server process.`,
        explanation:
          'The same fetch() function behaves differently depending on the host. Browsers apply CORS and cookie rules; Node.js allows server-to-server requests without those browser protections.',
      },
      {
        title: 'File system access is a Node.js host feature',
        code: `// Node.js only — the browser has no direct file-system module.\nimport { readdir } from "node:fs/promises";\n\nconst files = await readdir(".");\nconsole.log(files.slice(0, 5));\n\n// Browser pages ask the user for a file instead:\n// <input type="file"> + FileReader / file.text()`,
        explanation:
          'Host APIs reflect the security model of the platform. Node.js scripts run with the user’s process permissions; browser tabs run in a sandbox and need explicit user permission to read local files.',
      },
    ],
    useCases: [
      '**Share pure JavaScript modules** (logic, formatting, validation) across browser and server without host assumptions.',
      '**Use `globalThis`** and `typeof` guards instead of assuming `window` or `process` exists.',
      '**Choose APIs by host:** DOM and Web Storage in browsers; `node:fs`, `node:http`, and process APIs in Node.js.',
      '**Remember that browser fetch obeys CORS**, while server-side fetch does not need CORS headers for outbound calls.',
    ],
    memoryModel: `**Same engine, different surroundings:**
- Both environments allocate primitives and references on the stack, objects on the heap, and collect garbage automatically.
- Both run JavaScript on an event loop with a call stack and queues for asynchronous callbacks.

**Browser runtime:**
- One main UI thread plus Web APIs (timers, DOM events, fetch) and the microtask queue.
- Long synchronous work blocks rendering and user input.

**Node.js runtime:**
- V8 engine plus libuv, which supplies a thread pool and event-loop phases (timers, pending callbacks, poll, check, close).
- \`process.nextTick\` callbacks run before promise microtasks between phases, so deep recursion there can starve I/O.`,
  },

  'javascript-syntax-statements-expressions': {
    definition:
      'JavaScript source code is built from **statements** and **expressions**. A statement performs an action or controls flow — declaring a variable, branching, looping, or returning. An expression produces a value — arithmetic, property access, a function call, or a conditional. Automatic Semicolon Insertion (ASI) fills in missing semicolons only in specific situations, so explicit semicolons keep the grammar predictable.',
    syntax: `const items = 3; // statement: declares a binding; 3 is an expression\nconst label = items === 1 ? "item" : "items"; // expression in initializer\n\nif (items > 0) { // statement: controls flow\n  console.log(\`\${items} \${label}\`);\n}`,
    examples: [
      {
        title: 'Statements do work, expressions produce values',
        code: `// Statement: declares a binding, produces no reusable value\nlet count = 2;\n\n// Expression: evaluates to a value\nconst doubled = count * 2;\nconst message = doubled > 3 ? "big" : "small";\n\n// Expression statement: a call used for its side effect\nconsole.log(doubled, message);`,
        explanation:
          'A ternary or arithmetic expression can sit on the right of an assignment or inside a function call. An if statement or a variable declaration cannot be used where a value is expected.',
      },
      {
        title: 'ASI and the dangerous leading bracket',
        code: `const a = 1\nconst b = 2\n\n// No semicolon before the next line starting with [\n[a, b].forEach((n) => console.log(n))\n\n// The parser reads it as: 2[a, b].forEach(...)\n// Fix: end lines with semicolons or start with a leading ;\n;[a, b].forEach((n) => console.log(n))`,
        explanation:
          'ASI does not insert a semicolon before a line that begins with ( or [, because those tokens can continue the previous expression. Writing semicolons explicitly prevents the parser from combining two lines into one.',
      },
      {
        title: 'Expressions compose inside template literals and calls',
        code: `const price = 12;\nconst qty = 3;\nconst format = (n) => \`£\${n.toFixed(2)}\`;\n\nconst total = format(price * qty);\nconsole.log(\`Total: \${total}\`);`,
        explanation:
          'Anything inside ${...} in a template literal is an expression context, as are function arguments and return values. You can compute values inline as long as the expression returns the expected type.',
      },
      {
        title: 'Blocks, declarations, and function statements',
        code: `function classify(score) {\n  if (score >= 90) {\n    return "excellent";\n  }\n  return score >= 60 ? "pass" : "retry";\n}\n\nconsole.log(classify(95), classify(72), classify(40));`,
        explanation:
          'Curly braces group statements into blocks. Declarations made with const and let are scoped to the nearest block, while return exits the function immediately with the value of its expression.',
      },
    ],
    useCases: [
      '**Write explicit semicolons** or use a formatter/linter rule so ASI never has to guess.',
      '**Start lines with `;` before `(`, `[`, or template literals** when formatting without semicolons.',
      '**Know where expressions are expected:** assignment right-hand sides, arguments, return values, template interpolation, and conditions.',
      '**Use expression-bodied arrows for pure mappings**, and blocks with statements when you need early returns or multiple steps.',
    ],
    memoryModel: `**From source text to execution:**
1. The parser converts characters into tokens and tokens into an **Abstract Syntax Tree** (AST) of statements and expressions.
2. ASI runs during parsing, not at runtime; it is a set of grammar rules for inserting virtual semicolons.
3. Statements are executed in order for their effects or control flow; expressions are evaluated to values.
4. Expression statements evaluate an expression and discard its value — which is why \`"use strict";\` is a valid statement.`,
  },

  'object-array-destructuring': {
    definition:
      'Destructuring unpacks values from arrays or properties from objects directly into variables. It supports defaults, renaming, nested patterns, and rest elements, making data extraction and function parameters shorter and more declarative without changing how the underlying objects are stored.',
    syntax: `const { name, role = "learner" } = user;\nconst [first, second, ...rest] = scores;\nconst { title: heading = "Untitled" } = article;`,
    examples: [
      {
        title: 'Object destructuring with defaults and renaming',
        code: `const user = { name: "Priya", role: "mentor" };\n\nconst { name, role = "learner", city = "unknown" } = user;\nconst { name: displayName } = user;\n\nconsole.log(name, role, city, displayName);`,
        explanation:
          'Defaults apply only when the property is undefined, not when it is null. Renaming uses the pattern source: target, which avoids collisions when two objects have the same property name.',
      },
      {
        title: 'Array destructuring, swapping, and rest',
        code: `const scores = [90, 80, 70, 60];\nconst [top, second, ...others] = scores;\n\nlet a = 1;\nlet b = 2;\n[a, b] = [b, a];\n\nconsole.log(top, second, others, a, b);`,
        explanation:
          'Arrays destructure by position. The rest element collects remaining items into a new array, and array destructuring makes swapping two variables a one-line assignment without a temporary variable.',
      },
      {
        title: 'Destructuring function parameters',
        code: `function renderCard({ title, tags = [], featured = false }) {\n  console.log(title, tags.length, featured);\n}\n\nrenderCard({ title: "Closures", tags: ["scope", "memory"] });`,
        explanation:
          'Destructuring in a parameter list gives named options with clear defaults. Callers can omit optional properties instead of passing arguments in a fixed positional order.',
      },
      {
        title: 'Nested patterns and safe guards',
        code: `const response = { user: { name: "Ada", prefs: { theme: "dark" } } };\nconst { user: { name, prefs: { theme } } } = response;\n\n// Missing objects throw, so guard when data may be absent\nconst city = response.user?.address?.city ?? "unknown";\nconsole.log(name, theme, city);`,
        explanation:
          'Nested destructuring reads multiple paths at once. If an intermediate property is undefined, destructuring throws a TypeError; optional chaining returns undefined instead, which is safer for unpredictable API payloads.',
      },
    ],
    useCases: [
      '**Unpack API responses and props** with named properties instead of repeated `data.foo` accesses.',
      '**Provide defaults for optional fields** and remember that `null` does not trigger a default.',
      '**Use rest patterns for copy-and-remove:** `const { password, ...safeUser } = user`.',
      '**Guard nullable objects with optional chaining** before deeply destructuring data that might be missing.',
    ],
    memoryModel: `**Syntax sugar over reads and copies:**
- Object destructuring compiles to property reads; if a property is an accessor, its getter runs.
- Bindings receive references to the same nested objects and arrays — destructuring is not a deep clone.
- Rest in arrays creates a new array; rest in objects copies remaining own enumerable properties into a new object (shallow).
- Defaults are evaluated lazily only when the value is \`undefined\`.`,
  },
};
