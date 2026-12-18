export type FastApiTransitCategory =
  | 'Async Loop'
  | 'Dependencies'
  | 'Validation'
  | 'Realtime'
  | 'Operations'
  | 'Security';

export interface FastApiTransitDrill {
  id: string;
  title: string;
  category: FastApiTransitCategory;
  difficulty: 'Local' | 'Express' | 'Intercity';
  symptom: string;
  code: string;
  prompt: string;
  options: string[];
  answer: number;
  explanation: string;
  reroute: string;
}

export const FASTAPI_TRANSIT_CATEGORIES: FastApiTransitCategory[] = [
  'Async Loop',
  'Dependencies',
  'Validation',
  'Realtime',
  'Operations',
  'Security',
];

export const FASTAPI_TRANSIT_DRILLS: FastApiTransitDrill[] = [
  {
    id: 'asgi-1',
    title: 'One blocking sleep stalls every passenger',
    category: 'Async Loop',
    difficulty: 'Local',
    symptom: 'While one request sleeps for two seconds, all other concurrent requests freeze.',
    code: `@app.get("/report")\nasync def report():\n    time.sleep(2)\n    return {"ok": True}`,
    prompt: 'Why does an async endpoint freeze the whole worker?',
    options: [
      'FastAPI runs async endpoints on a single event loop thread; `time.sleep` blocks that thread instead of yielding. Use `await asyncio.sleep` or a non-blocking async I/O client.',
      'async def endpoints are always executed in a thread pool by Starlette.',
      'time.sleep only blocks the current request in Uvicorn because each request gets a thread.',
      'FastAPI caches the route response for two seconds, blocking subsequent requests.',
    ],
    answer: 0,
    explanation:
      'An `async def` handler runs directly on the ASGI event loop. Blocking calls stop the loop from accepting or resuming any other coroutine in that worker. Non-async libraries must either be wrapped with `await run_in_threadpool(...)` or moved into a plain `def` endpoint that FastAPI offloads.',
    reroute: 'Use `await asyncio.sleep(2)` or an async HTTP client; for blocking SDKs, declare the endpoint with `def` or await `run_in_threadpool(blocking_call)`.',
  },
  {
    id: 'asgi-2',
    title: 'Database session never closes',
    category: 'Dependencies',
    difficulty: 'Local',
    symptom: 'Connection pool saturates after a burst of requests; open sessions accumulate under load.',
    code: `def get_db():\n    db = SessionLocal()\n    return db\n\n@app.get("/orders")\ndef orders(db = Depends(get_db)):\n    return db.query(Order).all()`,
    prompt: 'What is wrong with the dependency lifecycle?',
    options: [
      'Dependencies cannot be used with plain `def` endpoints.',
      'The generator dependency calls `yield db` inside try/finally so FastAPI runs cleanup after the response; returning directly skips `db.close()`.',
      'The session must be created at import time as a global variable.',
      'Depends only injects values once per worker process.',
    ],
    answer: 1,
    explanation:
      'FastAPI supports generator dependencies: everything after `yield` runs during teardown, including on exceptions. Returning the session without `yield`/finally leaks it.',
    reroute: 'def get_db():\n    db = SessionLocal()\n    try:\n        yield db\n    finally:\n        db.close()',
  },
  {
    id: 'asgi-3',
    title: 'Response leaks hashed passwords',
    category: 'Validation',
    difficulty: 'Express',
    symptom: 'GET /users returns every column from the ORM model, including `password_hash`.',
    code: `class UserOut(BaseModel):\n    id: int\n    email: str\n    password_hash: str\n\n@app.get("/users", response_model=list[UserOut])`,
    prompt: 'Which fix prevents sensitive fields from leaving the API?',
    options: [
      'Delete the field from the database table.',
      'Define a dedicated response schema containing only public fields (or use `Field(exclude=True)` / `response_model_exclude`), and never include password hashes in the output model.',
      'Base64-encode the hash before serializing.',
      'Add `Cache-Control: no-store`; that hides the field from browsers.',
    ],
    answer: 1,
    explanation:
      'Response models are a data contract, not automatic redaction. If a sensitive field is declared in the schema, FastAPI serializes it. Explicit public DTOs keep fields out of responses and generate accurate OpenAPI docs.',
    reroute: 'class UserOut(BaseModel):\n    id: int\n    email: str\n# response_model=list[UserOut] — password_hash never enters the output contract',
  },
  {
    id: 'asgi-4',
    title: 'Auth dependency returns None on missing header',
    category: 'Security',
    difficulty: 'Express',
    symptom: 'Endpoints protected by `Depends(get_current_user)` run as anonymous users when no Authorization header is sent.',
    code: `def get_current_user(authorization: str | None = Header(None)):\n    if not authorization:\n        return None\n    return decode_bearer(authorization)`,
    prompt: 'Why do protected endpoints accept unauthenticated calls?',
    options: [
      'Header dependencies are ignored unless declared with Request.',
      'Returning None is treated as a valid dependency value; the dependency must raise HTTPException(status_code=401) (or use HTTPBearer auto_error / OAuth2 scheme) and endpoints should require a non-optional user.',
      'FastAPI blocks missing headers only for POST routes.',
      'Dependencies must return a string to be enforced.',
    ],
    answer: 1,
    explanation:
      'A dependency communicates rejection by raising `HTTPException` (or using a security scheme like `HTTPBearer` that raises 403/401 automatically). Returning `None` succeeds and injects `None` into the route.',
    reroute: 'from fastapi import HTTPException, status\nif not authorization:\n    raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing bearer token")',
  },
  {
    id: 'asgi-5',
    title: 'Sync gateway call blocks async handler',
    category: 'Async Loop',
    difficulty: 'Intercity',
    symptom: 'A route declared `async def` calls a sync partner SDK; p95 latency spikes for unrelated routes.',
    code: `@app.post("/ship")\nasync def ship(payload: ShipIn):\n    response = requests.post("https://carrier.internal/api", json=payload.model_dump())\n    return response.json()`,
    prompt: 'What is the safest architectural fix?',
    options: [
      'Switch to an async HTTP client (`httpx.AsyncClient`) or run the blocking SDK call in a threadpool; never block the event loop inside async def.',
      'Add more `time.sleep(0)` calls between statements so other requests can interleave.',
      'Rename the function to `def` only; that guarantees thread safety without offloading.',
      'Set workers=1 so blocking affects only one request at a time.',
    ],
    answer: 0,
    explanation:
      '`requests` is synchronous and blocks the event loop thread. An async client yields while awaiting network I/O; if only a sync SDK exists, offload it with `run_in_threadpool` (or a background worker) so the event loop stays responsive. Changing to plain `def` makes FastAPI offload the handler automatically, which is also valid.',
    reroute: 'from fastapi.concurrency import run_in_threadpool\nresponse = await run_in_threadpool(requests.post, url, json=payload.model_dump())',
  },
  {
    id: 'asgi-6',
    title: 'In-memory cache diverges across workers',
    category: 'Operations',
    difficulty: 'Intercity',
    symptom: 'A rate limiter or feature flag dictionary gives inconsistent results across requests in production.',
    code: `CACHE = {}\n\n@app.get("/settings")\nasync def settings():\n    if "flags" not in CACHE:\n        CACHE["flags"] = await load_flags()\n    return CACHE["flags"]`,
    prompt: 'Why do responses vary across requests?',
    options: [
      'FastAPI clears module globals after each request.',
      'Production runs multiple Uvicorn worker processes; each has its own memory, so per-process dicts are neither shared nor updated. Use a shared store (Redis/DB) and explicit TTL/invalidation.',
      'Python dictionaries cannot store feature flags.',
      'Async endpoints cannot access module-level variables.',
    ],
    answer: 1,
    explanation:
      'Gunicorn/Uvicorn workers are separate OS processes with independent memory. A local dict works per process, so writes/limits diverge unless using sticky sessions (fragile) or a shared backing store. Use Redis/DB for cross-worker state.',
    reroute: 'Use Redis (with TTL) or database-backed settings, and load short-lived config with explicit cache invalidation; reserve local memory for immutable per-process data.',
  },
  {
    id: 'asgi-7',
    title: 'Background task lost on deploy',
    category: 'Operations',
    difficulty: 'Express',
    symptom: 'Email receipts sometimes never send when a worker restarts or scales down immediately after a request.',
    code: `@app.post("/orders")\ndef create_order(payload: OrderIn, tasks: BackgroundTasks):\n    order = save_order(payload)\n    tasks.add_task(send_receipt_email, order.id)\n    return order`,
    prompt: 'What is the reliability boundary of BackgroundTasks?',
    options: [
      'BackgroundTasks run in a separate durable queue and survive process restarts.',
      'BackgroundTasks execute in the same worker process after the response; they are convenient for cheap best-effort work but can be lost on crash/deploy. Durable jobs need an external queue/worker.',
      'BackgroundTasks block the response until the task finishes unless marked async.',
      'BackgroundTasks require a database transaction and throw if the DB commits.',
    ],
    answer: 1,
    explanation:
      'Starlette schedules background tasks after sending the response in-process. They have no persistence, retry, or cross-worker coordination, so long or critical jobs belong in a durable queue (Celery, Arq, Dramatiq, SQS, etc.) with idempotent workers.',
    reroute: 'Keep BackgroundTasks for audit logs/telemetry; enqueue receipt emails to a durable queue with retries and idempotency keys.',
  },
  {
    id: 'asgi-8',
    title: 'SSE stream keeps running after disconnect',
    category: 'Realtime',
    difficulty: 'Intercity',
    symptom: 'Client tabs close, but server logs show streaming generators continuing to query the database forever.',
    code: `@app.get("/events")\nasync def events():\n    async def gen():\n        while True:\n            yield f"data: {await poll()}\\n\\n"\n            await asyncio.sleep(1)\n    return StreamingResponse(gen(), media_type="text/event-stream")`,
    prompt: 'How should the stream detect disconnects?',
    options: [
      'Nothing can detect a closed browser tab from the server.',
      'Check `await request.is_disconnected()` in the loop and break on disconnect, and stop when an async shutdown event/cancellation fires; wrap external resources in try/finally.',
      'Set Content-Length to 0 so the client closes the TCP socket.',
      'Only WebSockets can stream; StreamingResponse automatically ends on disconnect.',
    ],
    answer: 1,
    explanation:
      'ASGI exposes disconnect events; checking `request.is_disconnected()` (or awaiting the disconnect message) inside the streaming loop lets the generator exit promptly, releasing DB cursors and tasks. Also handle client disconnects in `finally` cleanup.',
    reroute: 'while not await request.is_disconnected():\n    yield ...\n    await asyncio.sleep(1)',
  },
  {
    id: 'asgi-9',
    title: 'Long task secretly runs inside request',
    category: 'Realtime',
    difficulty: 'Local',
    symptom: 'A PDF generation endpoint times out at the proxy after 30 seconds even though the client does not need the file immediately.',
    code: `@app.post("/invoices/{invoice_id}/generate")\nasync def generate(invoice_id: int):\n    pdf = await render_pdf_slow(invoice_id)\n    return {"url": pdf.url}`,
    prompt: 'Which design keeps the endpoint fast and reliable?',
    options: [
      'Increase the proxy timeout to 10 minutes and keep generating inline.',
      'Return 202 Accepted with a job id, enqueue generation in a durable worker, and let the client poll a status endpoint or receive a webhook.',
      'Use a synchronous def endpoint so Gunicorn assigns one worker per PDF forever.',
      'Return a client-side PDF generated from a fixed template without data.',
    ],
    answer: 1,
    explanation:
      'Long CPU/IO jobs should not hold HTTP connections or event-loop resources. An async job pattern (202 + job id + status/webhook) decouples request latency from processing, allows retries, and scales workers independently.',
    reroute: '@app.post("/invoices/{id}/generate", status_code=202)\nasync def generate(id: int, bg: BackgroundTasks): queue.enqueue(...); return {"jobId": ...}',
  },
  {
    id: 'asgi-10',
    title: 'WebSocket missing auth and cleanup',
    category: 'Security',
    difficulty: 'Intercity',
    symptom: 'Any browser can open a WebSocket to a user channel and receive private events; closed sockets remain registered.',
    code: `@app.websocket("/ws/orders")\nasync def ws(websocket: WebSocket):\n    await websocket.accept()\n    await subscribe(websocket)\n    while True:\n        await websocket.receive_text()`,
    prompt: 'Which fix covers authentication and lifecycle?',
    options: [
      'WebSockets are protected by CORS automatically, so no auth is needed.',
      'Authenticate during connect (cookie/session or first-message token) before subscribing, scope subscriptions to the user/tenant, and unregister in `finally` when WebSocketDisconnect occurs.',
      'Accept the socket, then check auth only after the client sends a message with its password.',
      'Store the socket in a global list forever so reconnects reuse it.',
    ],
    answer: 1,
    explanation:
      'WebSockets bypass normal CORS preflight protections and stay open. Authenticate the handshake, authorize each channel subscription, and remove sockets from registries in `finally` on disconnect so broadcasts do not leak or hit dead sockets.',
    reroute: 'try:\n    user = await auth_from_cookie(websocket)\n    await websocket.accept()\n    await hubs[user.id].add(websocket)\n    ...\nfinally:\n    await hubs[user.id].discard(websocket)',
  },
  {
    id: 'asgi-11',
    title: 'Pydantic coercion accepts unexpected type',
    category: 'Validation',
    difficulty: 'Express',
    symptom: 'Sending `"42"` as a string is coerced into integer `42`, but downstream code expects strict JSON numbers.',
    code: `class OrderIn(BaseModel):\n    quantity: int = Field(gt=0)`,
    prompt: 'How do you enforce strict input without rewriting manual checks?',
    options: [
      'Use `ConfigDict(strict=True)` or `StrictInt` / `Field(strict=True)` on the field so Pydantic v2 rejects strings instead of coercing them.',
      'Validate types manually in every route; Pydantic always coerces.',
      'Set `response_model` on the route to reject bad requests.',
      'Use `typing.Any` and check `isinstance` after parsing; that is the only strict mode.',
    ],
    answer: 0,
    explanation:
      'Pydantic v2 is permissive by default for usability. Strict mode disables lax coercions (e.g., string to int), returning 422 validation errors when the JSON type is wrong while keeping constraints like `gt=0`.',
    reroute: 'class OrderIn(BaseModel):\n    model_config = ConfigDict(strict=True)\n    quantity: int = Field(gt=0)',
  },
  {
    id: 'asgi-12',
    title: 'Domain error surfaces as 500',
    category: 'Operations',
    difficulty: 'Express',
    symptom: 'A duplicate email raises `ValueError` in a service, producing an unhandled 500 instead of a clean 409 response.',
    code: `raise ValueError("email already exists")\n# no exception handler registered`,
    prompt: 'What is the clean FastAPI error-handling pattern?',
    options: [
      'Catch all exceptions in middleware and always return 200 with an error field.',
      'Raise a typed domain exception (or HTTPException(409)) and register an exception handler that maps domain errors to consistent Problem Details JSON with the right status code.',
      'Let the 500 through; clients should parse stack traces.',
      'Only Pydantic validation errors can produce 4xx responses in FastAPI.',
    ],
    answer: 1,
    explanation:
      'Mapping domain exceptions at a central handler keeps route code clean and responses consistent. Register `@app.exception_handler(DuplicateEmailError)` and return a structured JSON error with status 409; unexpected exceptions remain 500 and logged with a request id.',
    reroute: '@app.exception_handler(DuplicateEmailError)\nasync def duplicate_handler(request, exc):\n    return JSONResponse(status_code=409, content={"type": "duplicate_email", "title": str(exc)})',
  },
];
