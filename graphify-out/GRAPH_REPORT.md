# Graph Report - teammaker  (2026-11-30)

## Corpus Check
- 152 files · ~175,512 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 5, .tar 2, .lock 1)

## Summary
- 1824 nodes · 4046 edges · 99 communities (88 shown, 11 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 164 edges (avg confidence: 0.88)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `98624961`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- createApp
- bench.test.ts
- captures.py
- lab.ts
- rivals.ts
- Roster
- app.ts
- elo.ts
- layout.ts
- test_pipeline.py
- pipeline.py
- TextLine
- App
- Player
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
- profile.ts
- Matches
- image.ts
- Matches.tsx
- roles.ts
- solve
- index.js
- sharing-browser.test.tsx
- rivals-layout.test.ts
- reader.ts
- customTeams.ts
- decode
- devDependencies
- localState.ts
- App.tsx
- Build.tsx
- balance.ts
- Teammaker
- profile.test.ts
- scripts
- refine_rows
- Database
- types.ts
- presentation.test.ts
- registerGoogleRoutes
- RIVALS scoreboard OCR service
- Handler
- RivalsImport.tsx
- RivalsImport
- Props
- guard.ts
- libsql.test.ts
- compactLog
- vercel.json
- createApp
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
- Props
- Roster layout: roomy rows and a readable rename editor
- Build
- Improvements — Teammaker — 2026-11-29
- ref_bun_test
- A squash can delete almost the whole match log
- matchRoster
- rivals.test.ts
- Improvements — Teammaker — 2026-11-27
- Reconcile the README with the current tree
- Preserve places when editing a placement event
- Adjustments bypass the 1000-event cap
- Guest rating changes are discarded
- Stop recomputing every player's history
- A failed live reload is reported as an update and never retried
- Real RIVALS captures
- SkillPicker.tsx
- Repository guidance
- TagsDialog
- Props

## God Nodes (most connected - your core abstractions)
1. `createApp()` - 74 edges
2. `App()` - 73 edges
3. `createApp()` - 40 edges
4. `solve()` - 28 edges
5. `RivalsImport()` - 26 edges
6. `run()` - 23 edges
7. `analyzeImage()` - 23 edges
8. `Player` - 23 edges
9. `registerGoogleRoutes()` - 22 edges
10. `Database` - 21 edges

## Surprising Connections (you probably didn't know these)
- `Evidence` --references--> `loadWorkspace()`  [INFERRED]
  docs/improvements/2026-11-29/plans/02-live-reload-retry.md → src/client/App.tsx
- `Guest mode vs shared` --references--> `Store`  [INFERRED]
  README.md → src/client/store.ts
- `Considered and rejected` --references--> `scanRivals()`  [INFERRED]
  docs/improvements/2026-11-27/findings.md → src/client/store.ts
- `Phase 1 — stop refetching the whole log for one adjustment` --references--> `RatingEventView`  [INFERRED]
  docs/improvements/2026-11-27/plans/03-match-log-payload.md → src/shared/elo.ts
- `Limits of this pass` --references--> `Database`  [INFERRED]
  docs/improvements/2026-11-29/findings.md → src/worker/db.ts

## Import Cycles
- None detected.

## Communities (99 total, 11 thin omitted)

### Community 0 - "createApp"
Cohesion: 0.09
Nodes (24): applyPlayerRequest(), countOwnedGroups(), createApp(), createGroup(), ensureGroupForUser(), filePlayerRequest(), findEvent(), guestCookie() (+16 more)

### Community 1 - "bench.test.ts"
Cohesion: 0.12
Nodes (18): Approach, Bound the match-log payload, Desired behaviour, Evidence, Open questions, Out of scope, Phase 1 — stop refetching the whole log for one adjustment, Phase 2 — window the detail and move the aggregate to the server (+10 more)

### Community 2 - "captures.py"
Cohesion: 0.08
Nodes (21): _actual_winner(), apply_transform(), Capture, _capture_names(), CaptureReport, _expected_team(), format_capture(), format_summary() (+13 more)

### Community 3 - "lab.ts"
Cohesion: 0.23
Nodes (11): baseName(), Capture, Counts, lines, log(), NAMES, record(), run() (+3 more)

### Community 4 - "rivals.ts"
Cohesion: 0.13
Nodes (20): buildImportInput(), ImportChoice, ImportRow, buildRivalsMatchInput(), readDraftName(), RIVALS_DEFAULT_LABEL, RIVALS_FUZZY_THRESHOLD, RIVALS_ISSUE_CODES (+12 more)

### Community 5 - "Roster"
Cohesion: 0.18
Nodes (7): RolePicker(), parseNames(), Roster(), addBulk(), commitDetails(), commitElo(), editorKeyDown()

### Community 6 - "app.ts"
Cohesion: 0.06
Nodes (57): priorMatchCounts(), usesProvisionalK(), viewsFromOutcomes(), cleanText(), GroupMember, GroupSummary, AppliedRequest, BaseRow (+49 more)

### Community 7 - "elo.ts"
Cohesion: 0.09
Nodes (31): AdjustEventView, AdjustInput, AdjustOutcome, ELO_MAX, ELO_MIN, ELO_PER_SKILL, EloRosterPlayer, estimateRandomElo() (+23 more)

### Community 8 - "layout.ts"
Cohesion: 0.09
Nodes (37): analyze(), bandBox(), bands(), centreY(), classify(), cluster(), clusterCentre(), colorRuns() (+29 more)

### Community 9 - "test_pipeline.py"
Cohesion: 0.12
Nodes (10): DamageColumn, _join(), parse_row(), RowText, _confirm_score(), build(), _font(), _frac() (+2 more)

### Community 10 - "pipeline.py"
Cohesion: 0.10
Nodes (15): crop(), damage_column(), ScoreRead, analyze_image(), _centre_y(), _issue(), _offset(), _read_score() (+7 more)

### Community 11 - "TextLine"
Cohesion: 0.12
Nodes (9): read_score_number(), _bbox(), _clamp(), EngineUnavailable, _from_ocr(), _from_predict(), TextLine, TextReader (+1 more)

### Community 12 - "App"
Cohesion: 0.15
Nodes (12): api(), App(), addTag(), createGroupAction(), deleteGroupAction(), deleteTag(), finishJoin(), renameTag() (+4 more)

### Community 13 - "Player"
Cohesion: 0.11
Nodes (22): FullRoster(), dropOn(), moveBy(), moveOnto(), Props, sortLabel, DEFAULT_VIEW, FIELD_LABELS (+14 more)

### Community 14 - "pipeline.ts"
Cohesion: 0.13
Nodes (25): cropBitmap(), upscaleBitmap(), Row, sameScoreBox(), scoreRegions(), TeamColor, toHsv(), analyzeImage() (+17 more)

### Community 15 - "run"
Cohesion: 0.13
Nodes (6): DocumentTests, ExtractionTests, MultiPlayerTests, row_by_name(), run(), ScoreTests

### Community 16 - "compilerOptions"
Cohesion: 0.08
Nodes (21): compilerOptions, types, extends, include, compilerOptions, jsx, lib, module (+13 more)

### Community 17 - "layout.py"
Cohesion: 0.11
Nodes (20): analyze(), _band_box(), _bands(), _classify(), _clean_number(), _cluster(), _color_runs(), _column_spans() (+12 more)

### Community 18 - "package.json"
Cohesion: 0.12
Nodes (20): dependencies, hono@^4.13.0, @hono/node-server@^2.1.11, jose@^6.2.17, @libsql/client@^0.18.0, onnxruntime-web@^1.31.1, @paddleocr/paddleocr-js@^0.4.2, react@^19.2.0 (+12 more)

### Community 19 - "json"
Cohesion: 0.17
Nodes (4): api(), row(), api(), row()

### Community 20 - "connections-browser.test.tsx"
Cohesion: 0.08
Nodes (36): Changes, api(), apiJoin(), approveRequest(), asUser(), bodyText(), ButtonLike, calls (+28 more)

### Community 22 - "problem"
Cohesion: 0.20
Nodes (18): api(), GroupSettingsDialog(), remove(), save(), JoinPanel(), accept(), continueAsGuest(), json() (+10 more)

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
Cohesion: 0.18
Nodes (12): normalizeTags(), readTags(), asString(), backfill, GROUP_COLUMNS, groupIndexes, mapRound(), PlayerRow (+4 more)

### Community 28 - "profile.ts"
Cohesion: 0.05
Nodes (53): normalizeBaseline(), CHART, eloChart(), Link, percent(), PlayerLink(), PlayerProfile(), plural() (+45 more)

### Community 29 - "Matches"
Cohesion: 0.14
Nodes (13): cloneTeams(), emptyTeams(), formatWhen(), Matches(), addRandom(), addTracked(), remove(), reset() (+5 more)

### Community 30 - "image.ts"
Cohesion: 0.16
Nodes (15): Box, decodeScreenshot(), DEFAULT_MAX_BYTES, DEFAULT_MAX_DIMENSION, DEFAULT_MIN_DIMENSION, JPEG_MAGIC, PNG_MAGIC, ScanFailure (+7 more)

### Community 31 - "Matches.tsx"
Cohesion: 0.19
Nodes (12): RematchDraft, rematchDraft(), RematchPlayer, RematchTeam, MatchEventView, MAX_DAMAGE, MAX_K_FACTOR, MAX_MATCH_PLAYERS (+4 more)

### Community 32 - "roles.ts"
Cohesion: 0.17
Nodes (14): byId, Role, ROLE_COUNT, ROLE_IDS, RoleCoverage, roleCoverage(), roleGapScore(), roleLabel() (+6 more)

### Community 33 - "solve"
Cohesion: 0.11
Nodes (20): started, suite, tagged, time(), wall, byRoleFirst(), byTightness(), indexPairRules() (+12 more)

### Community 34 - "index.js"
Cohesion: 0.15
Nodes (19): accumulate(), deriveProfile(), emptyBaseline(), estimateRandomElo(), expectationsFromStrengths(), foldProfile(), foldProfileBaselines(), isPlacement() (+11 more)

### Community 35 - "sharing-browser.test.tsx"
Cohesion: 0.13
Nodes (12): happy-dom@^21.0.4, miniflare@5.20261110.0-beta, happy-dom, miniflare, currentUser, env, root, rootHost (+4 more)

### Community 36 - "rivals-layout.test.ts"
Cohesion: 0.13
Nodes (12): cleanNumber(), DamageColumn, damageColumn(), digits(), handleTail(), Hsv, join(), parseRow() (+4 more)

### Community 37 - "reader.ts"
Cohesion: 0.18
Nodes (11): Bitmap, toImageData(), TextLine, TextReader, bbox(), BrowserTextReader, clamp(), DEFAULT_MODELS (+3 more)

### Community 38 - "customTeams.ts"
Cohesion: 0.17
Nodes (16): assignPlayer(), BuilderMode, CustomArrangement, customArrangement(), emptyTeams(), reconcileTeams(), resizeTeams(), teamOfPlayer() (+8 more)

### Community 39 - "decode"
Cohesion: 0.11
Nodes (6): decode(), ImageError, sniff_type(), scan_image(), FakeReader, FailureTests

### Community 40 - "devDependencies"
Cohesion: 0.13
Nodes (15): devDependencies, @cloudflare/workers-types@^5.20261019.0, @types/bun@^1.3.0, @types/react@^19.2.0, @types/react-dom@^19.2.0, typescript@^5.9.0, vite@^8.3.0, @vitejs/plugin-react@^6.1.0 (+7 more)

### Community 41 - "localState.ts"
Cohesion: 0.27
Nodes (16): importLegacyRounds(), legacyTag(), read(), readCollapsed(), readGuestTags(), readLocalRounds(), readSitOuts(), removeLocalRound() (+8 more)

### Community 42 - "App.tsx"
Cohesion: 0.12
Nodes (13): Approach, applyPatch(), initialJoinToken(), loadWorkspace(), message(), profilePath(), ProfileRoute, readProfileRoute() (+5 more)

### Community 43 - "Build.tsx"
Cohesion: 0.13
Nodes (19): react, TEAM_COLORS, teamColor(), countRoles(), TeamColumn(), DropDock(), Props, formatWhen() (+11 more)

### Community 44 - "balance.ts"
Cohesion: 0.18
Nodes (13): scope, ensureWorker(), pending, solveInWorker(), Candidate, IndexedPair, movedPlayers(), selectDiverse() (+5 more)

### Community 45 - "Teammaker"
Cohesion: 0.12
Nodes (15): API, Current limits, Data model, Deploying to Vercel, Guarantees and limits, Guest mode vs shared, How the balancing works, How the ratings work (+7 more)

### Community 46 - "profile.test.ts"
Cohesion: 0.15
Nodes (9): args, db, proposedK, MatchInput, MatchPlayerResult, RatingEvent, match(), Seat (+1 more)

### Community 47 - "scripts"
Cohesion: 0.15
Nodes (13): scripts, build, build:api, build:vercel, dev, ocr:captures, ocr:serve, ocr:test (+5 more)

### Community 48 - "refine_rows"
Cohesion: 0.22
Nodes (7): _cluster_centre(), _drop_clipped(), refine_rows(), Row, _row_pitch(), _text_clusters(), RowRefinementTests

### Community 49 - "Database"
Cohesion: 0.13
Nodes (19): An elo edit announces a revision before the adjustment exists, Approach, Changes, Desired behaviour, Evidence, Out of scope, Problem, Risks and rollback (+11 more)

### Community 50 - "types.ts"
Cohesion: 0.11
Nodes (23): Claim, ClaimPayload, ConnectDialog(), submit(), JoinSource(), PlayerClaimForm(), problem(), RequestsDialog() (+15 more)

### Community 51 - "presentation.test.ts"
Cohesion: 0.29
Nodes (7): Props, ResultStatus(), coverageText(), describeSolveResult(), SolvePresentation, SolveResult, renderResult()

### Community 52 - "registerGoogleRoutes"
Cohesion: 0.15
Nodes (17): allowRequest(), clearCookie(), clientKey(), cookie(), currentUser(), freebuffSignOut(), getAuth(), handler() (+9 more)

### Community 53 - "RIVALS scoreboard OCR service"
Cohesion: 0.13
Nodes (14): CPU speed, Docker, `GET /health`, Injecting a reader, Interface, Limitations, Pipeline, `POST /scan` (+6 more)

### Community 55 - "RivalsImport.tsx"
Cohesion: 0.18
Nodes (14): Stage, STATUS_LABEL, STATUS_TONE, choosePlayer(), edit(), ImportDraft, markRandom(), moveRow() (+6 more)

### Community 56 - "RivalsImport"
Cohesion: 0.21
Nodes (11): percent(), RivalsImport(), acceptFile(), cancelScan(), chooseFile(), clearPreview(), reset(), runScan() (+3 more)

### Community 58 - "guard.ts"
Cohesion: 0.17
Nodes (15): @freebuff/auth@0.1.0, @freebuff/auth, hono, GroupRole, ensureSchema(), roleFor(), AppContext, Authenticate (+7 more)

### Community 59 - "libsql.test.ts"
Cohesion: 0.22
Nodes (6): app, call(), DATA_ROUTES, groupByEnv, groupFor(), groupPath()

### Community 60 - "compactLog"
Cohesion: 0.22
Nodes (14): compactLog(), countEvents(), eventFormula(), getKFactor(), getLegacyK(), loadEmailMap(), loadEvents(), loadPlayers() (+6 more)

### Community 61 - "vercel.json"
Cohesion: 0.20
Nodes (9): maxDuration, buildCommand, functions, api/index.js, headers, installCommand, outputDirectory, rewrites (+1 more)

### Community 62 - "createApp"
Cohesion: 0.13
Nodes (38): eventFormula(), isKFactor(), replay(), applyPlayerRequest(), compactLog(), countEvents(), createApp(), findEvent() (+30 more)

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
Cohesion: 0.15
Nodes (12): Approach, Changes, Desired behaviour, Evidence, Guest mode never loads the workspace, Open questions, Out of scope, Problem (+4 more)

### Community 74 - "appOrigin"
Cohesion: 0.25
Nodes (9): appOrigin(), authMode(), ensureSchema(), googleCredentials(), groupGuard(), isLocalPreview(), preflight(), roleFor() (+1 more)

### Community 75 - "vite.config.ts"
Cohesion: 0.39
Nodes (5): @cloudflare/vite-plugin@^1.64.0, @cloudflare/vite-plugin, vite, @vitejs/plugin-react, ocrAliases

### Community 76 - "worker/auth.ts"
Cohesion: 0.13
Nodes (23): app, config, connectDatabase(), environment(), handler(), readEnv(), createLibsqlDatabase(), DEV_SECURITY_HEADERS (+15 more)

### Community 77 - "google.ts"
Cohesion: 0.07
Nodes (49): AuthMode, GoogleCredentials, defaultGoogleDeps, ExchangeInput, GoogleDeps, Handshake, handshakeCookie(), JWKS (+41 more)

### Community 79 - "Roster layout: roomy rows and a readable rename editor"
Cohesion: 0.15
Nodes (12): Anti-goals, Approaches, Constraints, Decided by the user, Goals, My calls, Non-goals, Roster layout: roomy rows and a readable rename editor (+4 more)

### Community 80 - "Build"
Cohesion: 0.18
Nodes (7): Build(), generate(), toleranceHint(), PairRuleSync, syncPairRules(), PairRule, rules

### Community 82 - "Improvements — Teammaker — 2026-11-29"
Cohesion: 0.18
Nodes (11): Findings, Evidence, Carried over, still open, Checks run, Findings, Improvements — Teammaker — 2026-11-29, Limits of this pass, Plans written (+3 more)

### Community 83 - "ref_bun_test"
Cohesion: 0.24
Nodes (6): parseJoinToken(), RatingEventView, PlayerHistoryEntry, sparklinePoints(), events, token

### Community 84 - "A squash can delete almost the whole match log"
Cohesion: 0.20
Nodes (10): A squash can delete almost the whole match log, Approach, Changes, Desired behaviour, Evidence, Open questions, Out of scope, Problem (+2 more)

### Community 85 - "matchRoster"
Cohesion: 0.24
Nodes (10): draftFromScan(), draftStatuses(), issueText(), rowCandidates(), candidateOf(), foldConfusables(), levenshtein(), matchRoster() (+2 more)

### Community 86 - "rivals.test.ts"
Cohesion: 0.24
Nodes (8): swapTeams(), RivalsDraft, RivalsScan, players, row(), scan(), ScanRow, typicalScan()

### Community 87 - "Improvements — Teammaker — 2026-11-27"
Cohesion: 0.22
Nodes (9): Backlog, Checks run, Considered and rejected, Improvements — Teammaker — 2026-11-27, Limits of this pass, Plans written, What this project is, Considered and rejected (+1 more)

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

### Community 93 - "A failed live reload is reported as an update and never retried"
Cohesion: 0.25
Nodes (7): A failed live reload is reported as an update and never retried, Desired behaviour, Evidence, Out of scope, Problem, Risks and rollback, Verification

### Community 94 - "Real RIVALS captures"
Cohesion: 0.40
Nodes (4): Reading a failure, Real RIVALS captures, Running it, The sidecar

### Community 95 - "SkillPicker.tsx"
Cohesion: 0.40
Nodes (3): LEVELS, Props, SkillPicker()

### Community 96 - "Repository guidance"
Cohesion: 0.50
Nodes (3): Commits, Project knowledge graph, Repository guidance

### Community 97 - "TagsDialog"
Cohesion: 0.67
Nodes (4): TagsDialog(), draftFor(), run(), update()

## Knowledge Gaps
- **11 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `hono` connect `guard.ts` to `index.js`, `package.json`, `google.ts`, `app.ts`?**
  _High betweenness centrality (0.051) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `createApp()` (e.g. with `.batch()` and `.prepare()`) actually correct?**
  _`createApp()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `createApp` be split into smaller, more focused modules?**
  _Cohesion score 0.09420289855072464 - nodes in this community are weakly interconnected._
- **Why does `App()` connect `App` to `TagsDialog`, `bench.test.ts`, `sharing-browser.test.tsx`, `Roster`, `customTeams.ts`, `localState.ts`, `App.tsx`, `Build.tsx`, `Player`, `Build`, `types.ts`, `connections-browser.test.tsx`, `problem`, `store.ts`, `rivals-browser.test.tsx`, `profile.ts`, `Matches`?**
  _High betweenness centrality (0.030) - this node is a cross-community bridge._
- **Are the 16 inferred relationships involving `App()` (e.g. with `initialJoinToken()` and `readProfileRoute()`) actually correct?**
  _`App()` has 16 INFERRED edges - model-reasoned connections that need verification._
- **Should `bench.test.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.12121212121212122 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Build.tsx` to `App.tsx`, `Player`, `package.json`, `types.ts`, `presentation.test.ts`, `RivalsImport.tsx`, `store.ts`, `profile.ts`, `Matches.tsx`?**
  _High betweenness centrality (0.029) - this node is a cross-community bridge._