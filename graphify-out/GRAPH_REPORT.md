# Graph Report - teammaker  (2026-11-30)

## Corpus Check
- 161 files · ~186,509 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 5, .tar 2, .lock 1)

## Summary
- 1904 nodes · 4208 edges · 101 communities (90 shown, 11 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 184 edges (avg confidence: 0.89)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `1de0bcf6`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- createApp
- bench.test.ts
- captures.py
- lab.ts
- rivals.ts
- Roster.tsx
- createApp
- elo.ts
- layout.ts
- test_pipeline.py
- pipeline.py
- TextLine
- App
- FullRoster.tsx
- pipeline.ts
- run
- compilerOptions
- layout.py
- package.json
- json
- connections-browser.test.tsx
- server.py
- problem
- app.test.ts
- store.ts
- rivals-browser.test.tsx
- ocr.mjs
- db.ts
- Profile.tsx
- Matches.tsx
- image.ts
- Visibility model and read access
- roles.ts
- solve
- index.js
- sharing-browser.test.tsx
- rivals-layout.test.ts
- reader.ts
- customTeams.ts
- test_pipeline.py
- devDependencies
- localState.ts
- App.tsx
- Build.tsx
- optimize.ts
- Teammaker
- profile.test.ts
- scripts
- refine_rows
- groups.test.ts
- Requests.tsx
- presentation.test.ts
- registerGoogleRoutes
- RIVALS scoreboard OCR service
- Handler
- pipeline.py
- PaddleTextReader
- Props
- guard.ts
- libsql.test.ts
- compactLog
- vercel.json
- app.ts
- libsql.ts
- LibsqlStatement
- remoteStore
- Statement
- Props
- serve-node.ts
- scenery_above_table
- solver_truth.ts
- Guest mode never loads the workspace
- ServerTests
- appOrigin
- vite.config.ts
- worker/auth.ts
- google.ts
- measure_captures.py
- Roster layout: roomy rows and a readable rename editor
- Build
- RatingEventView
- Build.tsx
- A squash can delete almost the whole match log
- identity.ts
- Improvements — Teammaker — 2026-11-27
- Reconcile the README with the current tree
- Preserve places when editing a placement event
- Adjustments bypass the 1000-event cap
- Guest rating changes are discarded
- Stop recomputing every player's history
- profile.ts
- Repository guidance
- normalizeBaseline
- An elo edit announces a revision before the adjustment exists
- _confirm_score
- preview-replay.ts
- balance.ts
- Props
- MatchesResponse

## God Nodes (most connected - your core abstractions)
1. `App()` - 74 edges
2. `createApp()` - 74 edges
3. `createApp()` - 40 edges
4. `solve()` - 28 edges
5. `RivalsImport()` - 26 edges
6. `Player` - 24 edges
7. `Build()` - 23 edges
8. `analyzeImage()` - 23 edges
9. `run()` - 23 edges
10. `registerGoogleRoutes()` - 22 edges

## Surprising Connections (you probably didn't know these)
- `Shared plumbing` --references--> `GroupDetail`  [INFERRED]
  docs/improvements/2026-11-30/plans/00-overview.md → src/shared/types.ts
- `Guest mode vs shared` --references--> `Store`  [INFERRED]
  README.md → src/client/store.ts
- `Limits of this pass` --references--> `Database`  [INFERRED]
  docs/improvements/2026-11-29/findings.md → src/worker/db.ts
- `Changes` --references--> `Database`  [INFERRED]
  docs/improvements/2026-11-29/plans/03-adjustment-rev.md → src/worker/db.ts
- `Evidence` --references--> `Database`  [INFERRED]
  docs/improvements/2026-11-29/plans/03-adjustment-rev.md → src/worker/db.ts

## Import Cycles
- None detected.

## Communities (101 total, 11 thin omitted)

### Community 0 - "createApp"
Cohesion: 0.09
Nodes (24): applyPlayerRequest(), countOwnedGroups(), createApp(), createGroup(), ensureGroupForUser(), filePlayerRequest(), findEvent(), guestCookie() (+16 more)

### Community 1 - "bench.test.ts"
Cohesion: 0.12
Nodes (20): Approach, Bound the match-log payload, Desired behaviour, Evidence, Open questions, Out of scope, Phase 1 — stop refetching the whole log for one adjustment, Phase 2 — window the detail and move the aggregate to the server (+12 more)

### Community 2 - "captures.py"
Cohesion: 0.14
Nodes (14): _actual_winner(), apply_transform(), Capture, _capture_names(), CaptureReport, _expected_team(), format_capture(), load_captures() (+6 more)

### Community 3 - "lab.ts"
Cohesion: 0.23
Nodes (11): baseName(), Capture, Counts, lines, log(), NAMES, record(), run() (+3 more)

### Community 4 - "rivals.ts"
Cohesion: 0.06
Nodes (65): percent(), Props, RivalsImport(), acceptFile(), cancelScan(), chooseFile(), clearPreview(), reset() (+57 more)

### Community 5 - "Roster.tsx"
Cohesion: 0.12
Nodes (10): RolePicker(), parseNames(), Roster(), addBulk(), commitDetails(), commitElo(), editorKeyDown(), LEVELS (+2 more)

### Community 6 - "createApp"
Cohesion: 0.12
Nodes (37): eventFormula(), isKFactor(), replay(), applyPlayerRequest(), compactLog(), createApp(), resolveGuest(), findEvent() (+29 more)

### Community 7 - "elo.ts"
Cohesion: 0.09
Nodes (33): AdjustEventView, AdjustInput, AdjustOutcome, ELO_MAX, ELO_MIN, ELO_PER_SKILL, EloRosterPlayer, estimateRandomElo() (+25 more)

### Community 8 - "layout.ts"
Cohesion: 0.08
Nodes (38): analyze(), bandBox(), bands(), centreY(), classify(), clusterCentre(), colorRuns(), ColourRun (+30 more)

### Community 9 - "test_pipeline.py"
Cohesion: 0.14
Nodes (11): _cluster(), DamageColumn, _join(), parse_row(), RowText, _widest_group(), Reading a failure, Real RIVALS captures (+3 more)

### Community 10 - "pipeline.py"
Cohesion: 0.15
Nodes (6): crop(), damage_column(), _fixture_image(), _header_box(), _hsv(), PaddleEngineTests

### Community 11 - "TextLine"
Cohesion: 0.13
Nodes (8): read_score_number(), _bbox(), _clamp(), _from_ocr(), _from_predict(), TextLine, TextReader, ScoreNumeralTests

### Community 12 - "App"
Cohesion: 0.14
Nodes (15): Evidence, api(), App(), addTag(), createGroupAction(), deleteGroupAction(), deleteTag(), finishJoin() (+7 more)

### Community 13 - "FullRoster.tsx"
Cohesion: 0.11
Nodes (21): FullRoster(), dropOn(), moveBy(), moveOnto(), Props, sortLabel, DEFAULT_VIEW, FIELD_LABELS (+13 more)

### Community 14 - "pipeline.ts"
Cohesion: 0.15
Nodes (23): cropBitmap(), upscaleBitmap(), damageColumn(), masks(), toHsv(), analyzeImage(), centreY(), confirmScore() (+15 more)

### Community 15 - "run"
Cohesion: 0.13
Nodes (6): DocumentTests, ExtractionTests, MultiPlayerTests, row_by_name(), run(), ScoreTests

### Community 16 - "compilerOptions"
Cohesion: 0.08
Nodes (21): compilerOptions, types, extends, include, compilerOptions, jsx, lib, module (+13 more)

### Community 17 - "layout.py"
Cohesion: 0.12
Nodes (17): analyze(), _band_box(), _bands(), _classify(), _clean_number(), _color_runs(), _column_spans(), _digits() (+9 more)

### Community 18 - "package.json"
Cohesion: 0.13
Nodes (19): dependencies, @hono/node-server@^2.1.11, jose@^6.2.17, @libsql/client@^0.18.0, onnxruntime-web@^1.31.1, @paddleocr/paddleocr-js@^0.4.2, react@^19.2.0, react-dom@^19.2.0 (+11 more)

### Community 19 - "json"
Cohesion: 0.17
Nodes (4): api(), row(), api(), row()

### Community 20 - "connections-browser.test.tsx"
Cohesion: 0.06
Nodes (43): A failed live reload is reported as an update and never retried, Approach, Changes, Desired behaviour, Out of scope, Problem, Risks and rollback, Verification (+35 more)

### Community 22 - "problem"
Cohesion: 0.15
Nodes (24): api(), GroupSettingsDialog(), remove(), save(), JoinPanel(), accept(), continueAsGuest(), json() (+16 more)

### Community 23 - "app.test.ts"
Cohesion: 0.10
Nodes (21): MatchRoster, RATING_FORMULA, app, Breakdown, call(), DATA_ROUTES, groupFor(), groupIds (+13 more)

### Community 24 - "store.ts"
Cohesion: 0.23
Nodes (15): Approach, cleanTags(), localKey(), localStore(), PlayerDraft, PlayerPatch, readLocal(), readLocalPlayers() (+7 more)

### Community 25 - "rivals-browser.test.tsx"
Cohesion: 0.14
Nodes (18): button(), cleanScan, click(), env, issueScan, OcrMode, openImport(), pasteScreenshot() (+10 more)

### Community 26 - "ocr.mjs"
Cohesion: 0.12
Nodes (10): child, OCR, probe, python, ROOT, TARGETS, VENV, clean() (+2 more)

### Community 27 - "db.ts"
Cohesion: 0.13
Nodes (21): foldProfile(), normalizeTags(), readTags(), asString(), backfill, GROUP_COLUMNS, groupIndexes, mapRound() (+13 more)

### Community 28 - "Profile.tsx"
Cohesion: 0.20
Nodes (14): CHART, eloChart(), Link, percent(), PlayerLink(), PlayerProfile(), plural(), record() (+6 more)

### Community 29 - "Matches.tsx"
Cohesion: 0.08
Nodes (24): cloneTeams(), emptyTeams(), formatWhen(), Matches(), addRandom(), addTracked(), remove(), reset() (+16 more)

### Community 30 - "image.ts"
Cohesion: 0.24
Nodes (9): decodeScreenshot(), DEFAULT_MAX_BYTES, DEFAULT_MAX_DIMENSION, DEFAULT_MIN_DIMENSION, JPEG_MAGIC, PNG_MAGIC, ScanFailure, sniffType() (+1 more)

### Community 31 - "Visibility model and read access"
Cohesion: 0.05
Nodes (33): Assumptions worth checking before implementation, Decisions taken (user answers, 2026-11-30), Group visibility, gallery and user profiles — overview, Non-goals, Shared plumbing, The three levels, Changes, Desired behaviour (+25 more)

### Community 32 - "roles.ts"
Cohesion: 0.19
Nodes (12): byId, Role, ROLE_COUNT, RoleCoverage, roleCoverage(), roleGapScore(), roleLabel(), roleMask() (+4 more)

### Community 33 - "solve"
Cohesion: 0.11
Nodes (19): started, suite, tagged, time(), wall, byRoleFirst(), byTightness(), now() (+11 more)

### Community 34 - "index.js"
Cohesion: 0.15
Nodes (19): accumulate(), deriveProfile(), emptyBaseline(), estimateRandomElo(), expectationsFromStrengths(), foldProfile(), foldProfileBaselines(), isPlacement() (+11 more)

### Community 35 - "sharing-browser.test.tsx"
Cohesion: 0.15
Nodes (10): happy-dom@^21.0.4, happy-dom, currentUser, env, root, rootHost, runtime, text() (+2 more)

### Community 36 - "rivals-layout.test.ts"
Cohesion: 0.12
Nodes (13): cleanNumber(), cluster(), DamageColumn, digits(), handleTail(), Hsv, join(), parseRow() (+5 more)

### Community 37 - "reader.ts"
Cohesion: 0.13
Nodes (18): Bitmap, Box, toImageData(), cancelError(), checkAborted(), ScanOptions, scanScreenshot(), TextLine (+10 more)

### Community 38 - "customTeams.ts"
Cohesion: 0.19
Nodes (13): assignPlayer(), CustomArrangement, customArrangement(), emptyTeams(), reconcileTeams(), resizeTeams(), teamOfPlayer(), unassignPlayer() (+5 more)

### Community 39 - "test_pipeline.py"
Cohesion: 0.10
Nodes (9): decode(), ImageError, sniff_type(), scan_image(), build(), FakeReader, _font(), _frac() (+1 more)

### Community 40 - "devDependencies"
Cohesion: 0.13
Nodes (15): devDependencies, @cloudflare/workers-types@^5.20261019.0, @types/bun@^1.3.0, @types/react@^19.2.0, @types/react-dom@^19.2.0, typescript@^5.9.0, vite@^8.3.0, @vitejs/plugin-react@^6.1.0 (+7 more)

### Community 41 - "localState.ts"
Cohesion: 0.26
Nodes (17): Approach, importLegacyRounds(), legacyTag(), read(), readCollapsed(), readGuestTags(), readLocalRounds(), readSitOuts() (+9 more)

### Community 42 - "App.tsx"
Cohesion: 0.13
Nodes (13): applyPatch(), initialJoinToken(), profilePath(), ProfileRoute, readProfileRoute(), roleName(), parseJoinToken(), readActiveGroupId() (+5 more)

### Community 43 - "Build.tsx"
Cohesion: 0.11
Nodes (13): react, DropDock(), Props, Props, DragState, DropTarget, sameTarget(), targetAt() (+5 more)

### Community 44 - "optimize.ts"
Cohesion: 0.10
Nodes (28): scope, WorkerRequest, WorkerResponse, pending, WorkerRequest, WorkerResponse, indexPairRules(), SolverOptions (+20 more)

### Community 45 - "Teammaker"
Cohesion: 0.12
Nodes (16): API, Current limits, Data model, Deploying to Vercel, Guarantees and limits, Guest mode vs shared, How optimizing works, How the balancing works (+8 more)

### Community 46 - "profile.test.ts"
Cohesion: 0.18
Nodes (8): MatchPlayerResult, deriveProfile(), percent(), rank(), match(), profileOf(), Seat, seat()

### Community 47 - "scripts"
Cohesion: 0.15
Nodes (13): scripts, build, build:api, build:vercel, dev, ocr:captures, ocr:serve, ocr:test (+5 more)

### Community 48 - "refine_rows"
Cohesion: 0.22
Nodes (7): _cluster_centre(), _drop_clipped(), refine_rows(), Row, _row_pitch(), _text_clusters(), RowRefinementTests

### Community 49 - "groups.test.ts"
Cohesion: 0.24
Nodes (11): miniflare@5.20261110.0-beta, miniflare, addTag(), app, base(), call(), createGroup(), Group (+3 more)

### Community 50 - "Requests.tsx"
Cohesion: 0.12
Nodes (20): Approach, Claim, ClaimPayload, ConnectDialog(), submit(), JoinSource(), problem(), RequestsDialog() (+12 more)

### Community 51 - "presentation.test.ts"
Cohesion: 0.29
Nodes (7): Props, ResultStatus(), coverageText(), describeSolveResult(), SolvePresentation, SolveResult, renderResult()

### Community 52 - "registerGoogleRoutes"
Cohesion: 0.15
Nodes (17): allowRequest(), clearCookie(), clientKey(), cookie(), currentUser(), freebuffSignOut(), getAuth(), handler() (+9 more)

### Community 53 - "RIVALS scoreboard OCR service"
Cohesion: 0.13
Nodes (14): CPU speed, Docker, `GET /health`, Injecting a reader, Interface, Limitations, Pipeline, `POST /scan` (+6 more)

### Community 55 - "pipeline.py"
Cohesion: 0.17
Nodes (11): _same_score_box(), score_regions(), ScoreRead, analyze_image(), _centre_y(), _issue(), _offset(), _read_score() (+3 more)

### Community 56 - "PaddleTextReader"
Cohesion: 0.21
Nodes (4): EngineUnavailable, PaddleTextReader, run(), CaptureTests

### Community 58 - "guard.ts"
Cohesion: 0.23
Nodes (13): @freebuff/auth@0.1.0, hono@^4.13.0, @freebuff/auth, hono, appOrigin(), ensureSchema(), roleFor(), Authenticate (+5 more)

### Community 59 - "libsql.test.ts"
Cohesion: 0.22
Nodes (6): app, call(), DATA_ROUTES, groupByEnv, groupFor(), groupPath()

### Community 60 - "compactLog"
Cohesion: 0.22
Nodes (14): compactLog(), countEvents(), eventFormula(), getKFactor(), getLegacyK(), loadEmailMap(), loadEvents(), loadPlayers() (+6 more)

### Community 61 - "vercel.json"
Cohesion: 0.20
Nodes (9): maxDuration, buildCommand, functions, api/index.js, headers, installCommand, outputDirectory, rewrites (+1 more)

### Community 62 - "app.ts"
Cohesion: 0.07
Nodes (50): viewsFromOutcomes(), ROLE_IDS, cleanText(), AppliedRequest, BaseRow, Claim, ClaimDraft, countEvents() (+42 more)

### Community 64 - "LibsqlStatement"
Cohesion: 0.14
Nodes (6): connectDatabase(), createLibsqlDatabase(), databaseFromExecutor(), LibsqlDatabase, LibsqlStatement, readEnv()

### Community 65 - "remoteStore"
Cohesion: 0.29
Nodes (4): json(), remoteStore(), playerList(), request()

### Community 66 - "Statement"
Cohesion: 0.13
Nodes (5): Executor, LibsqlDatabase, LibsqlStatement, toRecord(), Statement

### Community 68 - "serve-node.ts"
Cohesion: 0.24
Nodes (6): bunSqliteExecutor(), createBunSqliteDatabase(), app, env, server, databaseFromExecutor()

### Community 70 - "solver_truth.ts"
Cohesion: 0.40
Nodes (5): bruteMinSpread(), walk(), cases, Player, teamSizes()

### Community 72 - "Guest mode never loads the workspace"
Cohesion: 0.20
Nodes (9): Approach, Desired behaviour, Evidence, Guest mode never loads the workspace, Open questions, Out of scope, Problem, Risks and rollback (+1 more)

### Community 74 - "appOrigin"
Cohesion: 0.25
Nodes (9): appOrigin(), authMode(), ensureSchema(), googleCredentials(), groupGuard(), isLocalPreview(), preflight(), roleFor() (+1 more)

### Community 75 - "vite.config.ts"
Cohesion: 0.39
Nodes (5): @cloudflare/vite-plugin@^1.64.0, @cloudflare/vite-plugin, vite, @vitejs/plugin-react, ocrAliases

### Community 76 - "worker/auth.ts"
Cohesion: 0.14
Nodes (22): app, config, connectDatabase(), environment(), handler(), readEnv(), createLibsqlDatabase(), DEV_SECURITY_HEADERS (+14 more)

### Community 77 - "google.ts"
Cohesion: 0.08
Nodes (46): AuthMode, GoogleCredentials, defaultGoogleDeps, ExchangeInput, freebuffSignOut(), GoogleDeps, Handshake, handshakeCookie() (+38 more)

### Community 78 - "measure_captures.py"
Cohesion: 0.22
Nodes (5): format_summary(), Summary, main(), parse_args(), _utf8_streams()

### Community 79 - "Roster layout: roomy rows and a readable rename editor"
Cohesion: 0.15
Nodes (12): Anti-goals, Approaches, Constraints, Decided by the user, Goals, My calls, Non-goals, Roster layout: roomy rows and a readable rename editor (+4 more)

### Community 80 - "Build"
Cohesion: 0.21
Nodes (8): Build(), generate(), optimizeTeams(), toleranceHint(), ensureWorker(), optimizeInWorker(), request(), solveInWorker()

### Community 82 - "RatingEventView"
Cohesion: 0.27
Nodes (8): Findings, Evidence, Findings, RatingEventView, playerHistory(), PlayerHistoryEntry, sparklinePoints(), events

### Community 83 - "Build.tsx"
Cohesion: 0.18
Nodes (15): TEAM_COLORS, teamColor(), countRoles(), TeamColumn(), formatWhen(), History(), Props, OptimizeGoals() (+7 more)

### Community 84 - "A squash can delete almost the whole match log"
Cohesion: 0.20
Nodes (10): A squash can delete almost the whole match log, Approach, Changes, Desired behaviour, Evidence, Open questions, Out of scope, Problem (+2 more)

### Community 85 - "identity.ts"
Cohesion: 0.36
Nodes (7): clean(), GoogleProfile, IdentityUser, linkableAccount(), NEW_ACCOUNT_PREFIX, resolveIdentity(), upsertUser()

### Community 87 - "Improvements — Teammaker — 2026-11-27"
Cohesion: 0.12
Nodes (16): Backlog, Checks run, Considered and rejected, Improvements — Teammaker — 2026-11-27, Limits of this pass, Plans written, What this project is, Carried over, still open (+8 more)

### Community 88 - "Reconcile the README with the current tree"
Cohesion: 0.22
Nodes (9): Approach, Changes, Desired behaviour, Evidence, Out of scope, Problem, Reconcile the README with the current tree, Risks and rollback (+1 more)

### Community 89 - "Preserve places when editing a placement event"
Cohesion: 0.22
Nodes (9): Approach, Changes, Desired behaviour, Evidence, Out of scope, Preserve places when editing a placement event, Problem, Risks and rollback (+1 more)

### Community 90 - "Adjustments bypass the 1000-event cap"
Cohesion: 0.22
Nodes (9): Adjustments bypass the 1000-event cap, Approach, Changes, Desired behaviour, Evidence, Out of scope, Problem, Risks and rollback (+1 more)

### Community 91 - "Guest rating changes are discarded"
Cohesion: 0.25
Nodes (8): Changes, Desired behaviour, Evidence, Guest rating changes are discarded, Out of scope, Problem, Risks and rollback, Verification

### Community 92 - "Stop recomputing every player's history"
Cohesion: 0.25
Nodes (8): Approach, Changes, Desired behaviour, Out of scope, Problem, Risks and rollback, Stop recomputing every player's history, Verification

### Community 94 - "profile.ts"
Cohesion: 0.10
Nodes (21): RatingOutcome, accumulate(), Accumulated, copyBaseline(), emptyBaseline(), findPlayer(), PlayerProfile, PlayerProfileResponse (+13 more)

### Community 96 - "Repository guidance"
Cohesion: 0.50
Nodes (3): Commits, Project knowledge graph, Repository guidance

### Community 99 - "normalizeBaseline"
Cohesion: 0.39
Nodes (8): normalizeBaseline(), count(), finite(), normalizeBaseline(), readMark(), readRival(), readTallies(), readTeammate()

### Community 100 - "An elo edit announces a revision before the adjustment exists"
Cohesion: 0.22
Nodes (9): An elo edit announces a revision before the adjustment exists, Approach, Changes, Desired behaviour, Evidence, Out of scope, Problem, Risks and rollback (+1 more)

### Community 103 - "preview-replay.ts"
Cohesion: 0.25
Nodes (6): args, db, proposedK, DEFAULT_K_FACTOR, MatchInput, RatingEvent

### Community 105 - "balance.ts"
Cohesion: 0.20
Nodes (11): PairRuleSync, syncPairRules(), Candidate, IndexedPair, movedPlayers(), PairRule, selectDiverse(), SolverResponse (+3 more)

### Community 107 - "MatchesResponse"
Cohesion: 0.67
Nodes (3): Changes, Changes, MatchesResponse

## Knowledge Gaps
- **11 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `hono` connect `guard.ts` to `index.js`, `package.json`, `google.ts`, `app.ts`?**
  _High betweenness centrality (0.041) - this node is a cross-community bridge._
- **Are the 17 inferred relationships involving `App()` (e.g. with `Approach` and `initialJoinToken()`) actually correct?**
  _`App()` has 17 INFERRED edges - model-reasoned connections that need verification._
- **Should `createApp` be split into smaller, more focused modules?**
  _Cohesion score 0.09420289855072464 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Build.tsx` to `rivals.ts`, `App.tsx`, `FullRoster.tsx`, `package.json`, `Build.tsx`, `Requests.tsx`, `presentation.test.ts`, `problem`, `store.ts`, `Profile.tsx`, `Matches.tsx`?**
  _High betweenness centrality (0.034) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `createApp()` (e.g. with `.batch()` and `.prepare()`) actually correct?**
  _`createApp()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `bench.test.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.11594202898550725 - nodes in this community are weakly interconnected._
- **Why does `App()` connect `App` to `bench.test.ts`, `sharing-browser.test.tsx`, `Roster.tsx`, `customTeams.ts`, `localState.ts`, `App.tsx`, `Build.tsx`, `FullRoster.tsx`, `Build`, `Requests.tsx`, `Build.tsx`, `connections-browser.test.tsx`, `problem`, `store.ts`, `rivals-browser.test.tsx`, `Profile.tsx`, `Matches.tsx`?**
  _High betweenness centrality (0.027) - this node is a cross-community bridge._