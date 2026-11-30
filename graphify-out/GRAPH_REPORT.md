# Graph Report - teammaker  (2026-11-30)

## Corpus Check
- 156 files · ~180,870 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 5, .tar 2, .lock 1)

## Summary
- 1865 nodes · 4153 edges · 108 communities (95 shown, 13 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 167 edges (avg confidence: 0.88)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `cd388ec5`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- createApp
- bench.test.ts
- captures.py
- lab.ts
- rivals.ts
- Roster.tsx
- app.ts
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
- build
- problem
- app.test.ts
- store.ts
- rivals-browser.test.tsx
- ocr.mjs
- db.ts
- Profile.tsx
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
- RivalsImport.tsx
- RivalsImport
- Props
- guard.ts
- libsql.test.ts
- compactLog
- vercel.json
- groups.ts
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
- Build.tsx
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
- profile.ts
- FullRoster
- Repository guidance
- TagsDialog
- Props
- normalizeBaseline
- An elo edit announces a revision before the adjustment exists
- profiles.ts
- _confirm_score
- preview-replay.ts
- Props
- pairRules.ts
- Props
- MatchesResponse

## God Nodes (most connected - your core abstractions)
1. `createApp()` - 74 edges
2. `App()` - 73 edges
3. `createApp()` - 40 edges
4. `solve()` - 28 edges
5. `RivalsImport()` - 26 edges
6. `Player` - 24 edges
7. `run()` - 23 edges
8. `Build()` - 23 edges
9. `analyzeImage()` - 23 edges
10. `registerGoogleRoutes()` - 22 edges

## Surprising Connections (you probably didn't know these)
- `Guest mode vs shared` --references--> `Store`  [INFERRED]
  README.md → src/client/store.ts
- `Considered and rejected` --references--> `scanRivals()`  [INFERRED]
  docs/improvements/2026-11-27/findings.md → src/client/store.ts
- `Phase 1 — stop refetching the whole log for one adjustment` --references--> `RatingEventView`  [INFERRED]
  docs/improvements/2026-11-27/plans/03-match-log-payload.md → src/shared/elo.ts
- `Limits of this pass` --references--> `Database`  [INFERRED]
  docs/improvements/2026-11-29/findings.md → src/worker/db.ts
- `Changes` --references--> `Database`  [INFERRED]
  docs/improvements/2026-11-29/plans/03-adjustment-rev.md → src/worker/db.ts

## Import Cycles
- None detected.

## Communities (108 total, 13 thin omitted)

### Community 0 - "createApp"
Cohesion: 0.09
Nodes (24): applyPlayerRequest(), countOwnedGroups(), createApp(), createGroup(), ensureGroupForUser(), filePlayerRequest(), findEvent(), guestCookie() (+16 more)

### Community 1 - "bench.test.ts"
Cohesion: 0.09
Nodes (25): Approach, Bound the match-log payload, Desired behaviour, Evidence, Open questions, Out of scope, Phase 1 — stop refetching the whole log for one adjustment, Phase 2 — window the detail and move the aggregate to the server (+17 more)

### Community 2 - "captures.py"
Cohesion: 0.08
Nodes (20): _actual_winner(), apply_transform(), Capture, _capture_names(), CaptureReport, _expected_team(), format_capture(), format_summary() (+12 more)

### Community 3 - "lab.ts"
Cohesion: 0.23
Nodes (11): baseName(), Capture, Counts, lines, log(), NAMES, record(), run() (+3 more)

### Community 4 - "rivals.ts"
Cohesion: 0.13
Nodes (20): buildImportInput(), ImportChoice, ImportRow, buildRivalsMatchInput(), readDraftName(), RIVALS_DEFAULT_LABEL, RIVALS_FUZZY_THRESHOLD, RIVALS_ISSUE_CODES (+12 more)

### Community 5 - "Roster.tsx"
Cohesion: 0.09
Nodes (21): Findings, Evidence, Findings, Props, RolePicker(), parseNames(), Roster(), addBulk() (+13 more)

### Community 6 - "app.ts"
Cohesion: 0.08
Nodes (65): eventFormula(), isKFactor(), priorMatchCounts(), replay(), usesProvisionalK(), viewsFromOutcomes(), AppliedRequest, applyPlayerRequest() (+57 more)

### Community 7 - "elo.ts"
Cohesion: 0.09
Nodes (31): AdjustEventView, AdjustInput, AdjustOutcome, ELO_MAX, ELO_MIN, ELO_PER_SKILL, EloRosterPlayer, estimateRandomElo() (+23 more)

### Community 8 - "layout.ts"
Cohesion: 0.09
Nodes (37): analyze(), bandBox(), bands(), centreY(), classify(), cluster(), clusterCentre(), colorRuns() (+29 more)

### Community 9 - "test_pipeline.py"
Cohesion: 0.13
Nodes (14): _clean_number(), DamageColumn, _digits(), _join(), parse_row(), read_score_number(), RowText, TextLine (+6 more)

### Community 10 - "pipeline.py"
Cohesion: 0.09
Nodes (16): crop(), damage_column(), ScoreRead, analyze_image(), _centre_y(), _issue(), _offset(), _read_score() (+8 more)

### Community 11 - "TextLine"
Cohesion: 0.09
Nodes (9): _bbox(), _clamp(), EngineUnavailable, _from_ocr(), _from_predict(), PaddleTextReader, TextReader, create_server() (+1 more)

### Community 12 - "App"
Cohesion: 0.12
Nodes (16): api(), App(), addTag(), createGroupAction(), deleteGroupAction(), deleteTag(), finishJoin(), renameTag() (+8 more)

### Community 13 - "FullRoster.tsx"
Cohesion: 0.24
Nodes (12): sortLabel, DEFAULT_VIEW, FIELD_LABELS, readAll(), readRosterView(), ROSTER_FIELDS, RosterDensity, RosterField (+4 more)

### Community 14 - "pipeline.ts"
Cohesion: 0.13
Nodes (25): cropBitmap(), upscaleBitmap(), Row, sameScoreBox(), scoreRegions(), TeamColor, toHsv(), analyzeImage() (+17 more)

### Community 15 - "run"
Cohesion: 0.11
Nodes (7): FakeReader, DocumentTests, ExtractionTests, MultiPlayerTests, row_by_name(), run(), ScoreTests

### Community 16 - "compilerOptions"
Cohesion: 0.08
Nodes (21): compilerOptions, types, extends, include, compilerOptions, jsx, lib, module (+13 more)

### Community 17 - "layout.py"
Cohesion: 0.11
Nodes (19): analyze(), _band_box(), _bands(), _classify(), _cluster(), _color_runs(), _column_spans(), Layout (+11 more)

### Community 18 - "package.json"
Cohesion: 0.13
Nodes (19): dependencies, @hono/node-server@^2.1.11, jose@^6.2.17, @libsql/client@^0.18.0, onnxruntime-web@^1.31.1, @paddleocr/paddleocr-js@^0.4.2, react@^19.2.0, react-dom@^19.2.0 (+11 more)

### Community 19 - "json"
Cohesion: 0.17
Nodes (4): api(), row(), api(), row()

### Community 20 - "connections-browser.test.tsx"
Cohesion: 0.08
Nodes (36): Changes, api(), apiJoin(), approveRequest(), asUser(), bodyText(), ButtonLike, calls (+28 more)

### Community 21 - "build"
Cohesion: 0.21
Nodes (3): build(), _font(), _frac()

### Community 22 - "problem"
Cohesion: 0.22
Nodes (17): api(), GroupSettingsDialog(), remove(), save(), JoinPanel(), accept(), continueAsGuest(), json() (+9 more)

### Community 23 - "app.test.ts"
Cohesion: 0.10
Nodes (21): MatchRoster, RATING_FORMULA, app, Breakdown, call(), DATA_ROUTES, groupFor(), groupIds (+13 more)

### Community 24 - "store.ts"
Cohesion: 0.26
Nodes (13): Approach, cleanTags(), localKey(), localStore(), readLocal(), readLocalPlayers(), scanRivals(), withElo() (+5 more)

### Community 25 - "rivals-browser.test.tsx"
Cohesion: 0.14
Nodes (18): button(), cleanScan, click(), env, issueScan, OcrMode, openImport(), pasteScreenshot() (+10 more)

### Community 26 - "ocr.mjs"
Cohesion: 0.12
Nodes (10): child, OCR, probe, python, ROOT, TARGETS, VENV, clean() (+2 more)

### Community 27 - "db.ts"
Cohesion: 0.11
Nodes (25): normalizeTags(), asString(), backfill, backfillIdentities(), bootstrap(), Database, ensureColumns(), ensureGroupColumns() (+17 more)

### Community 28 - "Profile.tsx"
Cohesion: 0.16
Nodes (16): CHART, eloChart(), Link, percent(), PlayerLink(), PlayerProfile(), plural(), record() (+8 more)

### Community 29 - "Matches"
Cohesion: 0.14
Nodes (13): cloneTeams(), emptyTeams(), formatWhen(), Matches(), addRandom(), addTracked(), remove(), reset() (+5 more)

### Community 30 - "image.ts"
Cohesion: 0.16
Nodes (15): Box, decodeScreenshot(), DEFAULT_MAX_BYTES, DEFAULT_MAX_DIMENSION, DEFAULT_MIN_DIMENSION, JPEG_MAGIC, PNG_MAGIC, ScanFailure (+7 more)

### Community 31 - "Matches.tsx"
Cohesion: 0.19
Nodes (13): RematchDraft, rematchDraft(), RematchPlayer, RematchTeam, MatchEventView, MAX_DAMAGE, MAX_K_FACTOR, MAX_MATCH_PLAYERS (+5 more)

### Community 32 - "roles.ts"
Cohesion: 0.19
Nodes (12): byId, Role, ROLE_COUNT, RoleCoverage, roleCoverage(), roleGapScore(), roleLabel(), roleMask() (+4 more)

### Community 33 - "solve"
Cohesion: 0.15
Nodes (17): started, suite, tagged, time(), wall, byRoleFirst(), byTightness(), now() (+9 more)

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
Cohesion: 0.10
Nodes (26): assignPlayer(), BuilderMode, CustomArrangement, customArrangement(), emptyTeams(), reconcileTeams(), resizeTeams(), teamOfPlayer() (+18 more)

### Community 39 - "decode"
Cohesion: 0.16
Nodes (4): decode(), ImageError, sniff_type(), FailureTests

### Community 40 - "devDependencies"
Cohesion: 0.13
Nodes (15): devDependencies, @cloudflare/workers-types@^5.20261019.0, @types/bun@^1.3.0, @types/react@^19.2.0, @types/react-dom@^19.2.0, typescript@^5.9.0, vite@^8.3.0, @vitejs/plugin-react@^6.1.0 (+7 more)

### Community 41 - "localState.ts"
Cohesion: 0.27
Nodes (16): importLegacyRounds(), legacyTag(), read(), readCollapsed(), readGuestTags(), readLocalRounds(), readSitOuts(), removeLocalRound() (+8 more)

### Community 42 - "App.tsx"
Cohesion: 0.16
Nodes (13): initialJoinToken(), ProfileRoute, NewGroupDialog(), ClaimPayload, parseJoinToken(), createGuestStore(), signInHref(), signOutHref() (+5 more)

### Community 43 - "Build.tsx"
Cohesion: 0.11
Nodes (13): react, DropDock(), Props, DragState, DropTarget, sameTarget(), targetAt(), usePlayerDrag() (+5 more)

### Community 44 - "optimize.ts"
Cohesion: 0.12
Nodes (22): scope, WorkerRequest, WorkerResponse, indexPairRules(), SolverRequest, byScore(), Candidate, movedPlayers() (+14 more)

### Community 45 - "Teammaker"
Cohesion: 0.12
Nodes (16): API, Current limits, Data model, Deploying to Vercel, Guarantees and limits, Guest mode vs shared, How optimizing works, How the balancing works (+8 more)

### Community 46 - "profile.test.ts"
Cohesion: 0.16
Nodes (9): MatchPlayerResult, RatingEvent, deriveProfile(), percent(), rank(), match(), profileOf(), Seat (+1 more)

### Community 47 - "scripts"
Cohesion: 0.15
Nodes (13): scripts, build, build:api, build:vercel, dev, ocr:captures, ocr:serve, ocr:test (+5 more)

### Community 48 - "refine_rows"
Cohesion: 0.22
Nodes (7): _cluster_centre(), _drop_clipped(), refine_rows(), Row, _row_pitch(), _text_clusters(), RowRefinementTests

### Community 49 - "groups.test.ts"
Cohesion: 0.31
Nodes (9): addTag(), app, base(), call(), createGroup(), Group, GroupTagView, invite() (+1 more)

### Community 50 - "Requests.tsx"
Cohesion: 0.19
Nodes (11): Claim, ConnectDialog(), submit(), JoinSource(), PlayerClaimForm(), problem(), RequestsDialog(), run() (+3 more)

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

### Community 62 - "groups.ts"
Cohesion: 0.09
Nodes (25): ROLE_IDS, cleanText(), GroupRole, mapRequest(), base64url(), GroupRow, inviteRef(), mapTag() (+17 more)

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
Nodes (4): bruteMinSpread(), walk(), cases, Player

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
Cohesion: 0.17
Nodes (19): app, config, connectDatabase(), environment(), handler(), readEnv(), createLibsqlDatabase(), DEV_SECURITY_HEADERS (+11 more)

### Community 77 - "google.ts"
Cohesion: 0.08
Nodes (46): AuthMode, GoogleCredentials, defaultGoogleDeps, ExchangeInput, freebuffSignOut(), GoogleDeps, Handshake, handshakeCookie() (+38 more)

### Community 79 - "Roster layout: roomy rows and a readable rename editor"
Cohesion: 0.15
Nodes (12): Anti-goals, Approaches, Constraints, Decided by the user, Goals, My calls, Non-goals, Roster layout: roomy rows and a readable rename editor (+4 more)

### Community 80 - "Build"
Cohesion: 0.15
Nodes (13): Build(), generate(), optimizeTeams(), toleranceHint(), ensureWorker(), optimizeInWorker(), pending, request() (+5 more)

### Community 82 - "Improvements — Teammaker — 2026-11-29"
Cohesion: 0.29
Nodes (7): Carried over, still open, Checks run, Improvements — Teammaker — 2026-11-29, Limits of this pass, Plans written, What this project is, Where I would start

### Community 83 - "Build.tsx"
Cohesion: 0.19
Nodes (15): TEAM_COLORS, teamColor(), countRoles(), TeamColumn(), formatWhen(), History(), Props, OptimizeGoals() (+7 more)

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
Cohesion: 0.20
Nodes (9): Changes, Desired behaviour, Evidence, Guest rating changes are discarded, Out of scope, Problem, Risks and rollback, Verification (+1 more)

### Community 92 - "Stop recomputing every player's history"
Cohesion: 0.25
Nodes (8): Approach, Changes, Desired behaviour, Out of scope, Problem, Risks and rollback, Stop recomputing every player's history, Verification

### Community 93 - "A failed live reload is reported as an update and never retried"
Cohesion: 0.22
Nodes (10): A failed live reload is reported as an update and never retried, Approach, Desired behaviour, Evidence, Out of scope, Problem, Risks and rollback, Verification (+2 more)

### Community 94 - "profile.ts"
Cohesion: 0.13
Nodes (16): RatingOutcome, accumulate(), Accumulated, copyBaseline(), emptyBaseline(), findPlayer(), PlayerProfile, ProfileCoverage (+8 more)

### Community 95 - "FullRoster"
Cohesion: 0.24
Nodes (8): FullRoster(), dropOn(), moveBy(), moveOnto(), orderPlayers(), reconcileOrder(), ranks, roster

### Community 96 - "Repository guidance"
Cohesion: 0.50
Nodes (3): Commits, Project knowledge graph, Repository guidance

### Community 97 - "TagsDialog"
Cohesion: 0.67
Nodes (4): TagsDialog(), draftFor(), run(), update()

### Community 99 - "normalizeBaseline"
Cohesion: 0.39
Nodes (8): normalizeBaseline(), count(), finite(), normalizeBaseline(), readMark(), readRival(), readTallies(), readTeammate()

### Community 100 - "An elo edit announces a revision before the adjustment exists"
Cohesion: 0.22
Nodes (9): An elo edit announces a revision before the adjustment exists, Approach, Changes, Desired behaviour, Evidence, Out of scope, Problem, Risks and rollback (+1 more)

### Community 101 - "profiles.ts"
Cohesion: 0.36
Nodes (7): foldProfile(), PlayerProfileResponse, ProfileBaseline, foldProfileBaselines(), loadProfileBaseline(), ProfilePlayerRow, readStats()

### Community 103 - "preview-replay.ts"
Cohesion: 0.33
Nodes (4): args, db, proposedK, MatchInput

### Community 105 - "pairRules.ts"
Cohesion: 0.47
Nodes (4): PairRuleSync, syncPairRules(), PairRule, rules

### Community 107 - "MatchesResponse"
Cohesion: 0.67
Nodes (3): Changes, Changes, MatchesResponse

## Knowledge Gaps
- **13 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `hono` connect `guard.ts` to `index.js`, `package.json`, `google.ts`, `app.ts`?**
  _High betweenness centrality (0.051) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `createApp()` (e.g. with `.batch()` and `.prepare()`) actually correct?**
  _`createApp()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `createApp` be split into smaller, more focused modules?**
  _Cohesion score 0.09420289855072464 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Build.tsx` to `Roster.tsx`, `App.tsx`, `FullRoster.tsx`, `package.json`, `Build.tsx`, `Requests.tsx`, `presentation.test.ts`, `RivalsImport.tsx`, `Profile.tsx`, `Matches.tsx`?**
  _High betweenness centrality (0.030) - this node is a cross-community bridge._
- **Are the 16 inferred relationships involving `App()` (e.g. with `initialJoinToken()` and `readProfileRoute()`) actually correct?**
  _`App()` has 16 INFERRED edges - model-reasoned connections that need verification._
- **Should `bench.test.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.0896551724137931 - nodes in this community are weakly interconnected._
- **Why does `App()` connect `App` to `bench.test.ts`, `Roster.tsx`, `connections-browser.test.tsx`, `problem`, `store.ts`, `rivals-browser.test.tsx`, `Profile.tsx`, `Matches`, `sharing-browser.test.tsx`, `customTeams.ts`, `localState.ts`, `App.tsx`, `Build.tsx`, `Requests.tsx`, `Build`, `Build.tsx`, `Guest rating changes are discarded`, `A failed live reload is reported as an update and never retried`, `FullRoster`, `TagsDialog`?**
  _High betweenness centrality (0.025) - this node is a cross-community bridge._