export interface FastApiCheatSnippet {
  id: string;
  title: string;
  description: string;
  code: string;
}

export interface FastApiCheatSection {
  id: string;
  label: string;
  summary: string;
  snippets: FastApiCheatSnippet[];
}

export const FASTAPI_CHEATSHEET: FastApiCheatSection[] = [
  {
    id: 'async',
    label: 'Async routing',
    summary: 'Keep blocking work off the event loop.',
    snippets: [
      {
        id: 'async-vs-sync',
        title: 'async def vs def routing',
        description: 'Use async with async clients; plain def is auto-offloaded to a threadpool.',
        code: `# Non-blocking I/O — runs on the event loop\n@app.get("/async")\nasync def async_route():\n    async with httpx.AsyncClient() as client:\n        r = await client.get("https://api.example.com/items")\n    return r.json()\n\n# Blocking SDK — FastAPI runs this in a threadpool\n@app.get("/sync")\ndef sync_route():\n    return legacy_sdk.fetch_items()`,
      },
      {
        id: 'offload-blocking',
        title: 'Offload a blocking call inside async',
        description: 'When the route must stay async but a dependency is synchronous.',
        code: `from fastapi.concurrency import run_in_threadpool\n\n@app.post("/ship")\nasync def ship(payload: ShipIn):\n    result = await run_in_threadpool(legacy_ship, payload)\n    return {"tracking": result.tracking_id}`,
      },
    ],
  },
  {
    id: 'dependencies',
    label: 'Dependencies',
    summary: 'Per-request resources, auth, and composable validation.',
    snippets: [
      {
        id: 'yield-db',
        title: 'Yield dependency with cleanup',
        description: 'Anything after yield runs after the response, even on exceptions.',
        code: `def get_db():\n    db = SessionLocal()\n    try:\n        yield db\n    finally:\n        db.close()\n\n@app.get("/orders")\ndef list_orders(db: Session = Depends(get_db)):\n    return db.scalars(select(Order)).all()`,
      },
      {
        id: 'auth-dependency',
        title: 'Bearer auth dependency raising 401',
        description: 'Never return None to reject; raise HTTPException or use HTTPBearer.',
        code: `from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer\nfrom fastapi import Depends, HTTPException, status\n\nbearer = HTTPBearer(auto_error=False)\n\ndef current_user(creds: HTTPAuthorizationCredentials | None = Depends(bearer)):\n    if creds is None:\n        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED)\n    return decode_token(creds.credentials)`,
      },
    ],
  },
  {
    id: 'validation',
    label: 'Pydantic V2',
    summary: 'Strict contracts, response models, and validators.',
    snippets: [
      {
        id: 'strict-model',
        title: 'Strict input + response models',
        description: 'Separate write and read schemas so sensitive fields never serialize.',
        code: `from pydantic import BaseModel, ConfigDict, Field\n\nclass OrderIn(BaseModel):\n    model_config = ConfigDict(strict=True)\n    quantity: int = Field(gt=0, le=100)\n\nclass OrderOut(BaseModel):\n    id: int\n    quantity: int\n    status: str\n\n@app.post("/orders", response_model=OrderOut, status_code=201)\nasync def create_order(payload: OrderIn):\n    ...`,
      },
      {
        id: 'field-validator',
        title: 'Field validator normalization',
        description: 'Normalize and validate a field while keeping structured 422 errors.',
        code: `from pydantic import field_validator\n\nclass UserIn(BaseModel):\n    email: str\n\n    @field_validator("email")\n    @classmethod\n    def normalize(cls, value: str) -> str:\n        value = value.strip().lower()\n        if "@" not in value:\n            raise ValueError("invalid email")\n        return value`,
      },
    ],
  },
  {
    id: 'realtime',
    label: 'Streaming & sockets',
    summary: 'SSE, streaming responses, and WebSocket cleanup.',
    snippets: [
      {
        id: 'sse-disconnect',
        title: 'SSE stream with disconnect check',
        description: 'Stop querying and release resources as soon as the client disconnects.',
        code: `@app.get("/events")\nasync def events(request: Request):\n    async def gen():\n        try:\n            while not await request.is_disconnected():\n                yield f"data: {await poll()}\\n\\n"\n                await asyncio.sleep(1)\n        finally:\n            await release_subscription()\n    return StreamingResponse(gen(), media_type="text/event-stream")`,
      },
      {
        id: 'websocket-cleanup',
        title: 'WebSocket auth + finally cleanup',
        description: 'Authenticate before accepting business events and always unregister.',
        code: `@app.websocket("/ws/orders")\nasync def ws(websocket: WebSocket):\n    user = await user_from_cookie(websocket)\n    await websocket.accept()\n    await hub.add(user.id, websocket)\n    try:\n        while True:\n            await websocket.receive_text()\n    except WebSocketDisconnect:\n        pass\n    finally:\n        await hub.remove(user.id, websocket)`,
      },
    ],
  },
  {
    id: 'operations',
    label: 'Production',
    summary: 'Workers, background jobs, errors, and health checks.',
    snippets: [
      {
        id: 'gunicorn-uvicorn',
        title: 'Uvicorn workers behind a process manager',
        description: 'Each worker is a separate process; use shared stores for state.',
        code: `gunicorn app.main:app \\\n  -k uvicorn.workers.UvicornWorker \\\n  --workers 4 \\\n  --bind 0.0.0.0:8000 \\\n  --timeout 60 \\\n  --access-logfile -`,
      },
      {
        id: 'error-handler',
        title: 'Domain exception handler',
        description: 'Map domain failures to consistent HTTP responses with request ids.',
        code: `@app.exception_handler(DuplicateEmailError)\nasync def duplicate_email(request: Request, exc: DuplicateEmailError):\n    return JSONResponse(\n        status_code=409,\n        content={\n            "type": "https://api.example.com/errors/duplicate-email",\n            "title": "Email already registered",\n            "status": 409,\n            "requestId": getattr(request.state, "request_id", None),\n        },\n    )`,
      },
    ],
  },
  {
    id: 'testing',
    label: 'Testing',
    summary: 'Dependency overrides and async test clients.',
    snippets: [
      {
        id: 'dependency-override',
        title: 'Override dependencies in tests',
        description: 'Swap the database or auth dependency without monkeypatching modules.',
        code: `from fastapi.testclient import TestClient\n\napp.dependency_overrides[get_current_user] = lambda: FakeUser(id="u1")\nclient = TestClient(app)\n\ndef test_orders_requires_auth_shape():\n    res = client.get("/orders")\n    assert res.status_code == 200\n\napp.dependency_overrides.clear()`,
      },
      {
        id: 'async-client',
        title: 'httpx AsyncClient against ASGITransport',
        description: 'Test async routes without binding a real port.',
        code: `import httpx, pytest\n\n@pytest.mark.anyio\nasync def test_create_order():\n    transport = httpx.ASGITransport(app=app)\n    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:\n        res = await client.post("/orders", json={"quantity": 2})\n    assert res.status_code == 201`,
      },
    ],
  },
];
