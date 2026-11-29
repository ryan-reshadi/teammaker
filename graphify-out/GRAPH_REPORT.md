# Graph Report - teammaker  (2026-11-29)

## Corpus Check
- 129 files · ~166,369 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 5, .tar 2, .lock 1)

## Summary
- 1546 nodes · 3563 edges · 73 communities (64 shown, 9 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 118 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `59603a11`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- index.js
- rivalsImport.ts
- captures.py
- lab.ts
- rivals.ts
- Roster.tsx
- app.ts
- elo.ts
- layout.ts
- TextLine
- test_engine.py
- server.py
- App
- FullRoster.tsx
- pipeline.ts
- test_pipeline.py
- compilerOptions
- layout.py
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
- rivals.test.ts
- roles.ts
- solve
- RivalsImport
- remoteStore
- rivals-layout.test.ts
- sharing-browser.test.tsx
- History.tsx
- Props
- devDependencies
- localState.ts
- json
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
- customTeams.ts
- libsql.test.ts
- vercel.json
- Props
- libsql.ts
- Props
- Statement
- Props
- Build
- solver_truth.ts
- App.tsx
- vite.config.ts
- auth.ts
- limit.ts
- Props
- Props

## God Nodes (most connected - your core abstractions)
1. `App()` - 71 edges
2. `createApp()` - 70 edges
3. `createApp()` - 37 edges
4. `solve()` - 28 edges
5. `RivalsImport()` - 26 edges
6. `Player` - 23 edges
7. `analyzeImage()` - 23 edges
8. `run()` - 23 edges
9. `Matches()` - 20 edges
10. `clampElo()` - 19 edges

## Surprising Connections (you probably didn't know these)
- `loadTags()` --indirect_call--> `mapTag()`  [INFERRED]
  api/index.js → src/worker/groups.ts
- `mount()` --indirect_call--> `App()`  [INFERRED]
  tests/connections-browser.test.tsx → src/client/App.tsx
- `normalizeBaseline()` --indirect_call--> `readRival()`  [INFERRED]
  api/index.js → src/shared/profile.ts
- `normalizeBaseline()` --indirect_call--> `readTeammate()`  [INFERRED]
  api/index.js → src/shared/profile.ts
- `seeded()` --calls--> `createStore()`  [EXTRACTED]
  tests/store.test.ts → src/client/store.ts

## Import Cycles
- None detected.

## Communities (73 total, 9 thin omitted)

### Community 0 - "index.js"
Cohesion: 0.05
Nodes (73): accumulate(), allowRequest(), applyPlayerRequest(), appOrigin(), clientKey(), compactLog(), connectDatabase(), countEvents() (+65 more)

### Community 1 - "rivalsImport.ts"
Cohesion: 0.15
Nodes (21): percent(), Stage, STATUS_LABEL, STATUS_TONE, choosePlayer(), draftFromScan(), edit(), ImportChoice (+13 more)

### Community 2 - "captures.py"
Cohesion: 0.09
Nodes (19): _actual_winner(), apply_transform(), Capture, _capture_names(), CaptureReport, _expected_team(), format_capture(), format_summary() (+11 more)

### Community 3 - "lab.ts"
Cohesion: 0.23
Nodes (11): baseName(), Capture, Counts, lines, log(), NAMES, record(), run() (+3 more)

### Community 4 - "rivals.ts"
Cohesion: 0.11
Nodes (23): draftStatuses(), rowCandidates(), candidateOf(), foldConfusables(), levenshtein(), matchRoster(), normalizeUsername(), RIVALS_DEFAULT_LABEL (+15 more)

### Community 5 - "Roster.tsx"
Cohesion: 0.10
Nodes (11): Props, RolePicker(), parseNames(), Roster(), addBulk(), commitDetails(), commitElo(), editorKeyDown() (+3 more)

### Community 6 - "app.ts"
Cohesion: 0.06
Nodes (59): ROLE_IDS, cleanText(), AppliedRequest, BaseRow, Claim, ClaimDraft, countEvents(), Draft (+51 more)

### Community 7 - "elo.ts"
Cohesion: 0.06
Nodes (47): args, db, proposedK, AdjustEventView, AdjustInput, AdjustOutcome, DEFAULT_K_FACTOR, ELO_MAX (+39 more)

### Community 8 - "layout.ts"
Cohesion: 0.08
Nodes (42): analyze(), bandBox(), bands(), centreY(), classify(), cleanNumber(), cluster(), clusterCentre() (+34 more)

### Community 9 - "TextLine"
Cohesion: 0.14
Nodes (12): _clean_number(), _cluster(), DamageColumn, _digits(), _join(), parse_row(), read_score_number(), RowText (+4 more)

### Community 10 - "test_engine.py"
Cohesion: 0.17
Nodes (5): damage_column(), _fixture_image(), _header_box(), _hsv(), PaddleEngineTests

### Community 11 - "server.py"
Cohesion: 0.08
Nodes (10): _bbox(), _clamp(), EngineUnavailable, _from_ocr(), _from_predict(), PaddleTextReader, TextReader, create_server() (+2 more)

### Community 12 - "App"
Cohesion: 0.15
Nodes (14): api(), App(), addTag(), createGroupAction(), deleteGroupAction(), deleteTag(), finishJoin(), renameTag() (+6 more)

### Community 13 - "FullRoster.tsx"
Cohesion: 0.15
Nodes (20): FullRoster(), dropOn(), moveBy(), moveOnto(), sortLabel, DEFAULT_VIEW, FIELD_LABELS, orderPlayers() (+12 more)

### Community 14 - "pipeline.ts"
Cohesion: 0.14
Nodes (23): cropBitmap(), upscaleBitmap(), Row, TeamColor, toHsv(), analyzeImage(), centreY(), confirmScore() (+15 more)

### Community 15 - "test_pipeline.py"
Cohesion: 0.11
Nodes (7): DocumentTests, ExtractionTests, MultiPlayerTests, row_by_name(), run(), ScoreTests, ServerTests

### Community 16 - "compilerOptions"
Cohesion: 0.08
Nodes (21): compilerOptions, types, extends, include, compilerOptions, jsx, lib, module (+13 more)

### Community 17 - "layout.py"
Cohesion: 0.09
Nodes (26): crop(), decode(), sniff_type(), analyze(), _band_box(), _bands(), _classify(), _color_runs() (+18 more)

### Community 18 - "package.json"
Cohesion: 0.12
Nodes (22): dependencies, @freebuff/auth@0.1.0, hono@^4.13.0, @hono/node-server@^2.1.11, @libsql/client@^0.18.0, onnxruntime-web@^1.31.1, @paddleocr/paddleocr-js@^0.4.2, react@^19.2.0 (+14 more)

### Community 19 - "profile.ts"
Cohesion: 0.10
Nodes (21): RatingOutcome, accumulate(), Accumulated, copyBaseline(), emptyBaseline(), findPlayer(), PlayerProfile, PlayerProfileResponse (+13 more)

### Community 20 - "connections-browser.test.tsx"
Cohesion: 0.08
Nodes (35): api(), apiJoin(), approveRequest(), asUser(), bodyText(), ButtonLike, calls, choose() (+27 more)

### Community 21 - "bench.test.ts"
Cohesion: 0.29
Nodes (7): BenchCounts, matchSitOutCounts(), savedRoundSitOutCounts(), sitOutCounts(), Round, adjustment, players

### Community 22 - "problem"
Cohesion: 0.15
Nodes (22): api(), GroupSettingsDialog(), remove(), save(), JoinPanel(), accept(), continueAsGuest(), json() (+14 more)

### Community 23 - "app.test.ts"
Cohesion: 0.11
Nodes (22): MatchRoster, RATING_FORMULA, app, Breakdown, call(), DATA_ROUTES, groupFor(), groupIds (+14 more)

### Community 24 - "store.ts"
Cohesion: 0.16
Nodes (19): cleanTags(), localKey(), localStore(), PlayerDraft, PlayerPatch, readLocal(), readLocalPlayers(), scanRivals() (+11 more)

### Community 25 - "rivals-browser.test.tsx"
Cohesion: 0.14
Nodes (18): button(), cleanScan, click(), env, issueScan, OcrMode, openImport(), pasteScreenshot() (+10 more)

### Community 26 - "ocr.mjs"
Cohesion: 0.12
Nodes (10): child, OCR, probe, python, ROOT, TARGETS, VENV, clean() (+2 more)

### Community 27 - "db.ts"
Cohesion: 0.19
Nodes (13): asString(), bootstrap(), ensureColumns(), ensureGroupColumns(), GROUP_COLUMNS, groupIndexes, hasColumn(), mapRound() (+5 more)

### Community 28 - "Profile.tsx"
Cohesion: 0.21
Nodes (13): CHART, eloChart(), Link, percent(), PlayerLink(), PlayerProfile(), plural(), record() (+5 more)

### Community 29 - "Matches.tsx"
Cohesion: 0.10
Nodes (23): cloneTeams(), emptyTeams(), formatWhen(), Matches(), addRandom(), addTracked(), remove(), reset() (+15 more)

### Community 30 - "image.ts"
Cohesion: 0.10
Nodes (26): Bitmap, Box, decodeScreenshot(), DEFAULT_MAX_BYTES, DEFAULT_MAX_DIMENSION, DEFAULT_MIN_DIMENSION, JPEG_MAGIC, PNG_MAGIC (+18 more)

### Community 31 - "rivals.test.ts"
Cohesion: 0.19
Nodes (11): buildImportInput(), swapTeams(), buildRivalsMatchInput(), readDraftName(), RivalsDraft, RivalsScan, players, row() (+3 more)

### Community 32 - "roles.ts"
Cohesion: 0.18
Nodes (15): byId, normalizeTags(), Role, ROLE_COUNT, RoleCoverage, roleCoverage(), roleGapScore(), roleLabel() (+7 more)

### Community 33 - "solve"
Cohesion: 0.14
Nodes (18): started, suite, tagged, time(), wall, byRoleFirst(), byTightness(), indexPairRules() (+10 more)

### Community 34 - "RivalsImport"
Cohesion: 0.29
Nodes (8): RivalsImport(), acceptFile(), cancelScan(), chooseFile(), clearPreview(), reset(), runScan(), submit()

### Community 35 - "remoteStore"
Cohesion: 0.29
Nodes (4): json(), remoteStore(), playerList(), request()

### Community 36 - "rivals-layout.test.ts"
Cohesion: 0.25
Nodes (5): DamageColumn, damageColumn(), Hsv, header, scoreboard()

### Community 37 - "sharing-browser.test.tsx"
Cohesion: 0.13
Nodes (12): happy-dom@^21.0.4, miniflare@5.20261110.0-beta, happy-dom, miniflare, currentUser, env, root, rootHost (+4 more)

### Community 38 - "History.tsx"
Cohesion: 0.13
Nodes (15): TEAM_COLORS, teamColor(), countRoles(), TeamColumn(), DropDock(), Props, formatWhen(), History() (+7 more)

### Community 40 - "devDependencies"
Cohesion: 0.13
Nodes (15): devDependencies, @cloudflare/workers-types@^5.20261019.0, @types/bun@^1.3.0, @types/react@^19.2.0, @types/react-dom@^19.2.0, typescript@^5.9.0, vite@^8.3.0, @vitejs/plugin-react@^6.1.0 (+7 more)

### Community 41 - "localState.ts"
Cohesion: 0.27
Nodes (16): importLegacyRounds(), legacyTag(), read(), readCollapsed(), readGuestTags(), readLocalRounds(), readSitOuts(), removeLocalRound() (+8 more)

### Community 42 - "json"
Cohesion: 0.17
Nodes (4): api(), row(), api(), row()

### Community 44 - "balance.ts"
Cohesion: 0.15
Nodes (16): PairRuleSync, syncPairRules(), scope, pending, Candidate, IndexedPair, movedPlayers(), PairRule (+8 more)

### Community 45 - "normalizeBaseline"
Cohesion: 0.39
Nodes (8): normalizeBaseline(), count(), finite(), normalizeBaseline(), readMark(), readRival(), readTallies(), readTeammate()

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
Cohesion: 0.31
Nodes (9): addTag(), app, base(), call(), createGroup(), Group, GroupTagView, invite() (+1 more)

### Community 50 - "types.ts"
Cohesion: 0.11
Nodes (22): Claim, ClaimPayload, ConnectDialog(), submit(), JoinSource(), PlayerClaimForm(), problem(), RequestsDialog() (+14 more)

### Community 51 - "Build.tsx"
Cohesion: 0.29
Nodes (7): Props, ResultStatus(), coverageText(), describeSolveResult(), SolvePresentation, SolveResult, renderResult()

### Community 52 - "app.ts"
Cohesion: 0.14
Nodes (32): isKFactor(), applyPlayerRequest(), createApp(), resolveGuest(), filePlayerRequest(), findEvent(), getKFactor(), getLegacyK() (+24 more)

### Community 55 - "profiles.ts"
Cohesion: 0.43
Nodes (7): foldProfile(), parseTags(), foldProfileBaselines(), loadPlayerProfile(), loadProfileBaseline(), ProfilePlayerRow, readStats()

### Community 56 - "test_pipeline.py"
Cohesion: 0.10
Nodes (7): ScoreboardError, scan_image(), build(), FakeReader, _font(), _frac(), FailureTests

### Community 58 - "customTeams.ts"
Cohesion: 0.13
Nodes (17): assignPlayer(), CustomArrangement, customArrangement(), emptyTeams(), reconcileTeams(), resizeTeams(), teamOfPlayer(), unassignPlayer() (+9 more)

### Community 59 - "libsql.test.ts"
Cohesion: 0.13
Nodes (12): bunSqliteExecutor(), createBunSqliteDatabase(), app, env, server, databaseFromExecutor(), app, call() (+4 more)

### Community 61 - "vercel.json"
Cohesion: 0.20
Nodes (9): maxDuration, buildCommand, functions, api/index.js, headers, installCommand, outputDirectory, rewrites (+1 more)

### Community 63 - "libsql.ts"
Cohesion: 0.17
Nodes (11): app, config, connectDatabase(), environment(), handler(), readEnv(), createLibsqlDatabase(), LibsqlClient (+3 more)

### Community 66 - "Statement"
Cohesion: 0.15
Nodes (4): Executor, LibsqlStatement, toRecord(), Statement

### Community 69 - "Build"
Cohesion: 0.25
Nodes (5): Build(), generate(), toleranceHint(), ensureWorker(), solveInWorker()

### Community 70 - "solver_truth.ts"
Cohesion: 0.40
Nodes (5): bruteMinSpread(), walk(), cases, Player, teamSizes()

### Community 72 - "App.tsx"
Cohesion: 0.12
Nodes (14): applyPatch(), initialJoinToken(), profilePath(), ProfileRoute, readProfileRoute(), roleName(), parseJoinToken(), readActiveGroupId() (+6 more)

### Community 75 - "vite.config.ts"
Cohesion: 0.39
Nodes (5): @cloudflare/vite-plugin@^1.64.0, @cloudflare/vite-plugin, vite, @vitejs/plugin-react, ocrAliases

### Community 76 - "auth.ts"
Cohesion: 0.22
Nodes (12): DEV_SECURITY_HEADERS, SECURITY_HEADERS, currentUser(), Env, getAuth(), isLocalPreview(), LOOPBACK, app (+4 more)

### Community 77 - "limit.ts"
Cohesion: 0.39
Nodes (6): allowRequest(), Bucket, buckets, clientKey(), HostPlatform, hostPlatform()

## Knowledge Gaps
- **9 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `hono` connect `package.json` to `index.js`, `app.ts`?**
  _High betweenness centrality (0.052) - this node is a cross-community bridge._
- **Are the 16 inferred relationships involving `App()` (e.g. with `initialJoinToken()` and `readProfileRoute()`) actually correct?**
  _`App()` has 16 INFERRED edges - model-reasoned connections that need verification._
- **Should `index.js` be split into smaller, more focused modules?**
  _Cohesion score 0.05269497139415839 - nodes in this community are weakly interconnected._
- **Why does `react` connect `package.json` to `rivalsImport.ts`, `History.tsx`, `App.tsx`, `FullRoster.tsx`, `types.ts`, `Build.tsx`, `store.ts`, `Profile.tsx`, `Matches.tsx`?**
  _High betweenness centrality (0.030) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `createApp()` (e.g. with `.batch()` and `.prepare()`) actually correct?**
  _`createApp()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `rivalsImport.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.14855072463768115 - nodes in this community are weakly interconnected._
- **Why does `Matches()` connect `Matches.tsx` to `App.tsx`, `RivalsImport`, `App`?**
  _High betweenness centrality (0.029) - this node is a cross-community bridge._