# Graph Report - teammaker  (2026-11-29)

## Corpus Check
- 128 files · ~157,871 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 5, .tar 2, .lock 1)

## Summary
- 1530 nodes · 3526 edges · 81 communities (71 shown, 10 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 118 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `06468655`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- index.js
- rivals.ts
- captures.py
- lab.ts
- createApp
- Roster.tsx
- auth.ts
- elo.ts
- layout.ts
- layout.py
- groups.ts
- server.py
- App
- FullRoster.tsx
- pipeline.ts
- test_pipeline.py
- compilerOptions
- pipeline.py
- package.json
- profile.ts
- connections-browser.test.tsx
- bench.test.ts
- problem
- app.test.ts
- store.ts
- rivals-browser.test.tsx
- ocr.mjs
- db.ts
- Profile.tsx
- Matches.tsx
- image.ts
- auth.ts
- roles.ts
- solve
- server.py
- remoteStore
- rivals-layout.test.ts
- sharing-browser.test.tsx
- History.tsx
- decode
- devDependencies
- localState.ts
- json
- bodyText
- balance.ts
- normalizeBaseline
- profile.test.ts
- scripts
- refine_rows
- groups.test.ts
- types.ts
- Build.tsx
- app.ts
- _confirm_score
- Handler
- profiles.ts
- test_pipeline.py
- ServerTests
- customTeams.ts
- libsql.test.ts
- preview-replay.ts
- vercel.json
- Props
- libsql.ts
- ref_bun_test
- Props
- Statement
- Props
- pairRules.ts
- Build
- solver_truth.ts
- parseJoinToken
- customTeams-browser.test.tsx
- DropDock.tsx
- vite.config.ts
- worker/index.ts
- limit.ts
- Props
- Props
- Clickable

## God Nodes (most connected - your core abstractions)
1. `App()` - 69 edges
2. `createApp()` - 67 edges
3. `createApp()` - 35 edges
4. `solve()` - 28 edges
5. `RivalsImport()` - 26 edges
6. `Player` - 23 edges
7. `analyzeImage()` - 23 edges
8. `run()` - 23 edges
9. `Matches()` - 20 edges
10. `TextLine` - 19 edges

## Surprising Connections (you probably didn't know these)
- `loadTags()` --indirect_call--> `mapTag()`  [INFERRED]
  api/index.js → src/worker/groups.ts
- `mount()` --indirect_call--> `App()`  [INFERRED]
  tests/connections-browser.test.tsx → src/client/App.tsx
- `normalizeBaseline()` --indirect_call--> `readRival()`  [INFERRED]
  api/index.js → src/shared/profile.ts
- `normalizeBaseline()` --indirect_call--> `readTeammate()`  [INFERRED]
  api/index.js → src/shared/profile.ts
- `seedLog()` --calls--> `skillFromElo()`  [EXTRACTED]
  tests/app.test.ts → src/shared/elo.ts

## Import Cycles
- None detected.

## Communities (81 total, 10 thin omitted)

### Community 0 - "index.js"
Cohesion: 0.05
Nodes (70): accumulate(), allowRequest(), applyPlayerRequest(), appOrigin(), clientKey(), compactLog(), connectDatabase(), countEvents() (+62 more)

### Community 1 - "rivals.ts"
Cohesion: 0.06
Nodes (63): percent(), Props, RivalsImport(), acceptFile(), cancelScan(), chooseFile(), clearPreview(), reset() (+55 more)

### Community 2 - "captures.py"
Cohesion: 0.10
Nodes (19): _actual_winner(), apply_transform(), Capture, _capture_names(), CaptureReport, _expected_team(), format_capture(), format_summary() (+11 more)

### Community 3 - "lab.ts"
Cohesion: 0.23
Nodes (11): baseName(), Capture, Counts, lines, log(), NAMES, record(), run() (+3 more)

### Community 4 - "createApp"
Cohesion: 0.18
Nodes (21): cleanText(), createApp(), filePlayerRequest(), loadInvite(), mapRequest(), readClaim(), readClaimDraft(), readDrafts() (+13 more)

### Community 5 - "Roster.tsx"
Cohesion: 0.11
Nodes (16): Props, RolePicker(), parseNames(), Roster(), addBulk(), commitDetails(), commitElo(), editorKeyDown() (+8 more)

### Community 6 - "auth.ts"
Cohesion: 0.11
Nodes (28): hono@^4.13.0, hono, GroupRole, AppliedRequest, BaseRow, Claim, ClaimDraft, countEvents() (+20 more)

### Community 7 - "elo.ts"
Cohesion: 0.10
Nodes (31): AdjustEventView, AdjustInput, AdjustOutcome, clampElo(), ELO_MAX, ELO_MIN, ELO_PER_SKILL, EloRosterPlayer (+23 more)

### Community 8 - "layout.ts"
Cohesion: 0.08
Nodes (42): analyze(), bandBox(), bands(), centreY(), classify(), cleanNumber(), cluster(), clusterCentre() (+34 more)

### Community 9 - "layout.py"
Cohesion: 0.12
Nodes (18): _band_box(), _bands(), _classify(), _clean_number(), _cluster(), _color_runs(), _column_spans(), _digits() (+10 more)

### Community 10 - "groups.ts"
Cohesion: 0.11
Nodes (22): ROLE_IDS, base64url(), GroupRow, inviteRef(), isGroupRole(), listGroups(), loadGroupDetail(), loadTags() (+14 more)

### Community 11 - "server.py"
Cohesion: 0.08
Nodes (9): _bbox(), _clamp(), EngineUnavailable, _from_ocr(), _from_predict(), PaddleTextReader, TextReader, CaptureTests (+1 more)

### Community 12 - "App"
Cohesion: 0.14
Nodes (14): api(), App(), addTag(), createGroupAction(), deleteGroupAction(), deleteTag(), finishJoin(), renameTag() (+6 more)

### Community 13 - "FullRoster.tsx"
Cohesion: 0.14
Nodes (21): FullRoster(), dropOn(), moveBy(), moveOnto(), sortLabel, DEFAULT_VIEW, FIELD_LABELS, orderPlayers() (+13 more)

### Community 14 - "pipeline.ts"
Cohesion: 0.14
Nodes (23): cropBitmap(), upscaleBitmap(), Row, TeamColor, toHsv(), analyzeImage(), centreY(), confirmScore() (+15 more)

### Community 15 - "test_pipeline.py"
Cohesion: 0.13
Nodes (6): DocumentTests, ExtractionTests, MultiPlayerTests, row_by_name(), run(), ScoreTests

### Community 16 - "compilerOptions"
Cohesion: 0.08
Nodes (21): compilerOptions, types, extends, include, compilerOptions, jsx, lib, module (+13 more)

### Community 17 - "pipeline.py"
Cohesion: 0.13
Nodes (18): crop(), analyze(), damage_column(), masks(), _score_hud(), ScoreRead, analyze_image(), _centre_y() (+10 more)

### Community 18 - "package.json"
Cohesion: 0.13
Nodes (20): dependencies, @freebuff/auth@0.1.0, @hono/node-server@^2.1.11, @libsql/client@^0.18.0, onnxruntime-web@^1.31.1, @paddleocr/paddleocr-js@^0.4.2, react@^19.2.0, react-dom@^19.2.0 (+12 more)

### Community 19 - "profile.ts"
Cohesion: 0.11
Nodes (19): RatingOutcome, accumulate(), Accumulated, copyBaseline(), emptyBaseline(), findPlayer(), PlayerProfile, ProfileCoverage (+11 more)

### Community 20 - "connections-browser.test.tsx"
Cohesion: 0.11
Nodes (18): api(), apiJoin(), asUser(), ButtonLike, calls, choose(), env, Field (+10 more)

### Community 21 - "bench.test.ts"
Cohesion: 0.29
Nodes (7): BenchCounts, matchSitOutCounts(), savedRoundSitOutCounts(), sitOutCounts(), Round, adjustment, players

### Community 22 - "problem"
Cohesion: 0.25
Nodes (15): api(), GroupSettingsDialog(), remove(), save(), JoinPanel(), accept(), json(), problem() (+7 more)

### Community 23 - "app.test.ts"
Cohesion: 0.10
Nodes (23): FLAT_K_FORMULA, MatchRoster, RATING_FORMULA, app, Breakdown, call(), DATA_ROUTES, groupFor() (+15 more)

### Community 24 - "store.ts"
Cohesion: 0.19
Nodes (14): applyPatch(), cleanTags(), localKey(), localStore(), PlayerDraft, PlayerPatch, readLocal(), readLocalPlayers() (+6 more)

### Community 25 - "rivals-browser.test.tsx"
Cohesion: 0.14
Nodes (18): button(), cleanScan, click(), env, issueScan, OcrMode, openImport(), pasteScreenshot() (+10 more)

### Community 26 - "ocr.mjs"
Cohesion: 0.12
Nodes (10): child, OCR, probe, python, ROOT, TARGETS, VENV, clean() (+2 more)

### Community 27 - "db.ts"
Cohesion: 0.18
Nodes (14): normalizeTags(), asString(), bootstrap(), ensureColumns(), ensureGroupColumns(), GROUP_COLUMNS, groupIndexes, hasColumn() (+6 more)

### Community 28 - "Profile.tsx"
Cohesion: 0.20
Nodes (14): CHART, eloChart(), Link, percent(), PlayerLink(), PlayerProfile(), plural(), record() (+6 more)

### Community 29 - "Matches.tsx"
Cohesion: 0.09
Nodes (25): cloneTeams(), emptyTeams(), formatWhen(), Matches(), addRandom(), addTracked(), remove(), reset() (+17 more)

### Community 30 - "image.ts"
Cohesion: 0.10
Nodes (26): Bitmap, Box, decodeScreenshot(), DEFAULT_MAX_BYTES, DEFAULT_MAX_DIMENSION, DEFAULT_MIN_DIMENSION, JPEG_MAGIC, PNG_MAGIC (+18 more)

### Community 31 - "auth.ts"
Cohesion: 0.29
Nodes (10): app, config, connectDatabase(), environment(), handler(), readEnv(), createLibsqlDatabase(), currentUser() (+2 more)

### Community 32 - "roles.ts"
Cohesion: 0.18
Nodes (13): byId, Role, ROLE_COUNT, RoleCoverage, roleCoverage(), roleGapScore(), roleLabel(), roleMask() (+5 more)

### Community 33 - "solve"
Cohesion: 0.11
Nodes (20): started, suite, tagged, time(), wall, byRoleFirst(), byTightness(), indexPairRules() (+12 more)

### Community 34 - "server.py"
Cohesion: 0.12
Nodes (3): ScoreboardError, create_server(), run()

### Community 35 - "remoteStore"
Cohesion: 0.29
Nodes (4): json(), remoteStore(), playerList(), request()

### Community 36 - "rivals-layout.test.ts"
Cohesion: 0.25
Nodes (5): DamageColumn, damageColumn(), Hsv, header, scoreboard()

### Community 37 - "sharing-browser.test.tsx"
Cohesion: 0.17
Nodes (9): RivalsScan, currentUser, env, root, rootHost, runtime, text(), waitFor() (+1 more)

### Community 38 - "History.tsx"
Cohesion: 0.21
Nodes (13): TEAM_COLORS, teamColor(), countRoles(), TeamColumn(), formatWhen(), History(), Props, BuilderMode (+5 more)

### Community 39 - "decode"
Cohesion: 0.16
Nodes (4): decode(), ImageError, sniff_type(), FailureTests

### Community 40 - "devDependencies"
Cohesion: 0.12
Nodes (17): devDependencies, @cloudflare/workers-types@^5.20261019.0, miniflare@5.20261110.0-beta, @types/bun@^1.3.0, @types/react@^19.2.0, @types/react-dom@^19.2.0, typescript@^5.9.0, vite@^8.3.0 (+9 more)

### Community 41 - "localState.ts"
Cohesion: 0.20
Nodes (22): profilePath(), ProfileRoute, readProfileRoute(), roleName(), importLegacyRounds(), legacyTag(), read(), readActiveGroupId() (+14 more)

### Community 42 - "json"
Cohesion: 0.17
Nodes (4): api(), row(), api(), row()

### Community 43 - "bodyText"
Cohesion: 0.24
Nodes (12): approveRequest(), bodyText(), click(), findButton(), mount(), norm(), openGroup(), qa() (+4 more)

### Community 44 - "balance.ts"
Cohesion: 0.16
Nodes (12): scope, pending, Arrangement, Candidate, IndexedPair, movedPlayers(), selectDiverse(), SolverOptions (+4 more)

### Community 45 - "normalizeBaseline"
Cohesion: 0.39
Nodes (8): normalizeBaseline(), count(), finite(), normalizeBaseline(), readMark(), readRival(), readTallies(), readTeammate()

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

### Community 50 - "types.ts"
Cohesion: 0.09
Nodes (27): NewGroupDialog(), submit(), TagsDialog(), draftFor(), run(), update(), Claim, ClaimPayload (+19 more)

### Community 51 - "Build.tsx"
Cohesion: 0.29
Nodes (7): Props, ResultStatus(), coverageText(), describeSolveResult(), SolvePresentation, SolveResult, renderResult()

### Community 52 - "app.ts"
Cohesion: 0.14
Nodes (26): eventFormula(), isKFactor(), replay(), skillFromElo(), usesProvisionalK(), viewsFromOutcomes(), applyPlayerRequest(), compactLog() (+18 more)

### Community 55 - "profiles.ts"
Cohesion: 0.36
Nodes (7): foldProfile(), PlayerProfileResponse, ProfileBaseline, foldProfileBaselines(), loadProfileBaseline(), ProfilePlayerRow, readStats()

### Community 56 - "test_pipeline.py"
Cohesion: 0.13
Nodes (9): DamageColumn, read_score_number(), TextLine, build(), FakeReader, _font(), _frac(), DisplayNameTests (+1 more)

### Community 58 - "customTeams.ts"
Cohesion: 0.28
Nodes (12): assignPlayer(), CustomArrangement, customArrangement(), emptyTeams(), reconcileTeams(), resizeTeams(), teamOfPlayer(), unassignPlayer() (+4 more)

### Community 59 - "libsql.test.ts"
Cohesion: 0.16
Nodes (10): bunSqliteExecutor(), createBunSqliteDatabase(), databaseFromExecutor(), Executor, app, call(), DATA_ROUTES, groupByEnv (+2 more)

### Community 60 - "preview-replay.ts"
Cohesion: 0.29
Nodes (4): args, db, proposedK, MatchInput

### Community 61 - "vercel.json"
Cohesion: 0.20
Nodes (9): maxDuration, buildCommand, functions, api/index.js, headers, installCommand, outputDirectory, rewrites (+1 more)

### Community 63 - "libsql.ts"
Cohesion: 0.25
Nodes (4): LibsqlClient, LibsqlDatabase, Result, Database

### Community 64 - "ref_bun_test"
Cohesion: 0.22
Nodes (6): app, env, server, Env, app, runtime

### Community 66 - "Statement"
Cohesion: 0.15
Nodes (3): LibsqlStatement, toRecord(), Statement

### Community 68 - "pairRules.ts"
Cohesion: 0.47
Nodes (4): PairRuleSync, syncPairRules(), PairRule, rules

### Community 69 - "Build"
Cohesion: 0.25
Nodes (5): Build(), generate(), toleranceHint(), ensureWorker(), solveInWorker()

### Community 70 - "solver_truth.ts"
Cohesion: 0.40
Nodes (5): bruteMinSpread(), walk(), cases, Player, teamSizes()

### Community 72 - "parseJoinToken"
Cohesion: 0.50
Nodes (3): initialJoinToken(), parseJoinToken(), token

### Community 73 - "customTeams-browser.test.tsx"
Cohesion: 0.22
Nodes (4): happy-dom@^21.0.4, happy-dom, RoundConfig, win

### Community 74 - "DropDock.tsx"
Cohesion: 0.31
Nodes (7): DropDock(), Props, DragState, DropTarget, sameTarget(), targetAt(), usePlayerDrag()

### Community 75 - "vite.config.ts"
Cohesion: 0.39
Nodes (5): @cloudflare/vite-plugin@^1.64.0, @cloudflare/vite-plugin, vite, @vitejs/plugin-react, ocrAliases

### Community 76 - "worker/index.ts"
Cohesion: 0.39
Nodes (6): DEV_SECURITY_HEADERS, SECURITY_HEADERS, isLocalPreview(), app, fetch(), hardened()

### Community 77 - "limit.ts"
Cohesion: 0.39
Nodes (6): allowRequest(), Bucket, buckets, clientKey(), HostPlatform, hostPlatform()

## Knowledge Gaps
- **10 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `hono` connect `auth.ts` to `index.js`, `package.json`?**
  _High betweenness centrality (0.055) - this node is a cross-community bridge._
- **Are the 16 inferred relationships involving `App()` (e.g. with `initialJoinToken()` and `readProfileRoute()`) actually correct?**
  _`App()` has 16 INFERRED edges - model-reasoned connections that need verification._
- **Should `index.js` be split into smaller, more focused modules?**
  _Cohesion score 0.054527750730282376 - nodes in this community are weakly interconnected._
- **Why does `react` connect `package.json` to `rivals.ts`, `Roster.tsx`, `History.tsx`, `localState.ts`, `DropDock.tsx`, `customTeams-browser.test.tsx`, `FullRoster.tsx`, `types.ts`, `Build.tsx`, `Profile.tsx`, `Matches.tsx`?**
  _High betweenness centrality (0.041) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `createApp()` (e.g. with `.batch()` and `.prepare()`) actually correct?**
  _`createApp()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `rivals.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.056576576576576575 - nodes in this community are weakly interconnected._
- **Why does `App()` connect `App` to `Build`, `History.tsx`, `Roster.tsx`, `parseJoinToken`, `localState.ts`, `DropDock.tsx`, `bodyText`, `balance.ts`, `FullRoster.tsx`, `sharing-browser.test.tsx`, `types.ts`, `bench.test.ts`, `problem`, `store.ts`, `rivals-browser.test.tsx`, `customTeams.ts`, `Profile.tsx`, `Matches.tsx`?**
  _High betweenness centrality (0.024) - this node is a cross-community bridge._