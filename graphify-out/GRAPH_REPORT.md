# Graph Report - teammaker  (2026-11-29)

## Corpus Check
- 119 files · ~150,839 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 8 file(s) not represented in the graph (top: (none) 5, .log 1, .lock 1)

## Summary
- 1493 nodes · 3414 edges · 72 communities (62 shown, 10 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 116 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `6426290a`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- index.js
- rivals.ts
- captures.py
- lab.ts
- libsql.test.ts
- Roster.tsx
- auth.ts
- elo.ts
- layout.ts
- layout.py
- createApp
- recognize.py
- App
- FullRoster.tsx
- pipeline.ts
- test_pipeline.py
- compilerOptions
- pipeline.py
- package.json
- profile.ts
- connections-browser.test.tsx
- server.py
- problem
- app.test.ts
- store.ts
- rivals-browser.test.tsx
- ocr.mjs
- db.ts
- serve-node.ts
- Matches.tsx
- image.ts
- bench.test.ts
- roles.ts
- solve
- Matches
- Profile.tsx
- rivals-layout.test.ts
- sharing-browser.test.tsx
- History.tsx
- test_pipeline.py
- devDependencies
- localState.ts
- ocr/index.ts
- refine_rows
- balance.ts
- solver_bench.ts
- profile.test.ts
- scripts
- solver_truth.ts
- groups.test.ts
- App.tsx
- presentation.test.ts
- app.ts
- _confirm_score
- Handler
- Props
- parse_row
- ServerTests
- Build.tsx
- profiles.ts
- normalizeBaseline
- vercel.json
- vite.config.ts
- preview-replay.ts
- Props
- customTeams.ts
- Statement
- Props
- react
- Props
- libsql.ts

## God Nodes (most connected - your core abstractions)
1. `App()` - 68 edges
2. `createApp()` - 63 edges
3. `createApp()` - 33 edges
4. `solve()` - 28 edges
5. `RivalsImport()` - 26 edges
6. `analyzeImage()` - 23 edges
7. `run()` - 23 edges
8. `Player` - 22 edges
9. `Matches()` - 20 edges
10. `TextLine` - 19 edges

## Surprising Connections (you probably didn't know these)
- `time()` --calls--> `solve()`  [EXTRACTED]
  .e2e/solver_bench.ts → src/shared/balance.ts
- `loadTags()` --indirect_call--> `mapTag()`  [INFERRED]
  api/index.js → src/worker/groups.ts
- `mount()` --indirect_call--> `App()`  [INFERRED]
  tests/connections-browser.test.tsx → src/client/App.tsx
- `seeded()` --calls--> `createStore()`  [EXTRACTED]
  tests/store.test.ts → src/client/store.ts
- `profileOf()` --calls--> `deriveProfile()`  [EXTRACTED]
  tests/profile.test.ts → src/shared/profile.ts

## Import Cycles
- None detected.

## Communities (72 total, 10 thin omitted)

### Community 0 - "index.js"
Cohesion: 0.06
Nodes (68): accumulate(), applyPlayerRequest(), appOrigin(), compactLog(), connectDatabase(), countEvents(), countOwnedGroups(), createApp() (+60 more)

### Community 1 - "rivals.ts"
Cohesion: 0.06
Nodes (65): percent(), Props, RivalsImport(), acceptFile(), cancelScan(), chooseFile(), clearPreview(), reset() (+57 more)

### Community 2 - "captures.py"
Cohesion: 0.06
Nodes (24): api(), row(), api(), row(), _actual_winner(), apply_transform(), Capture, _capture_names() (+16 more)

### Community 3 - "lab.ts"
Cohesion: 0.23
Nodes (11): baseName(), Capture, Counts, lines, log(), NAMES, record(), run() (+3 more)

### Community 4 - "libsql.test.ts"
Cohesion: 0.22
Nodes (6): app, call(), DATA_ROUTES, groupByEnv, groupFor(), groupPath()

### Community 5 - "Roster.tsx"
Cohesion: 0.11
Nodes (18): Props, RolePicker(), parseNames(), Roster(), addBulk(), commitDetails(), commitElo(), editorKeyDown() (+10 more)

### Community 6 - "auth.ts"
Cohesion: 0.11
Nodes (28): @freebuff/auth, hono, app, config, connectDatabase(), environment(), handler(), readEnv() (+20 more)

### Community 7 - "elo.ts"
Cohesion: 0.09
Nodes (31): AdjustEventView, AdjustInput, AdjustOutcome, ELO_MAX, ELO_MIN, ELO_PER_SKILL, EloRosterPlayer, estimateRandomElo() (+23 more)

### Community 8 - "layout.ts"
Cohesion: 0.10
Nodes (34): analyze(), bandBox(), bands(), centreY(), classify(), clusterCentre(), colorRuns(), columnSpans() (+26 more)

### Community 9 - "layout.py"
Cohesion: 0.14
Nodes (16): analyze(), _band_box(), _bands(), _classify(), _cluster(), _color_runs(), _column_spans(), Layout (+8 more)

### Community 10 - "createApp"
Cohesion: 0.12
Nodes (35): eventFormula(), usesProvisionalK(), viewsFromOutcomes(), applyPlayerRequest(), compactLog(), countEvents(), createApp(), filePlayerRequest() (+27 more)

### Community 11 - "recognize.py"
Cohesion: 0.09
Nodes (9): _bbox(), _clamp(), EngineUnavailable, _from_ocr(), _from_predict(), PaddleTextReader, TextReader, run() (+1 more)

### Community 12 - "App"
Cohesion: 0.15
Nodes (14): api(), App(), addTag(), createGroupAction(), deleteGroupAction(), deleteTag(), finishJoin(), renameTag() (+6 more)

### Community 13 - "FullRoster.tsx"
Cohesion: 0.11
Nodes (21): FullRoster(), dropOn(), moveBy(), moveOnto(), Props, sortLabel, DEFAULT_VIEW, FIELD_LABELS (+13 more)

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
Cohesion: 0.14
Nodes (14): crop(), damage_column(), ScoreRead, analyze_image(), _centre_y(), _issue(), _offset(), _read_score() (+6 more)

### Community 18 - "package.json"
Cohesion: 0.13
Nodes (15): dependencies, @freebuff/auth@0.1.0, hono@^4.13.0, @hono/node-server@^2.1.11, @libsql/client@^0.18.0, onnxruntime-web@^1.31.1, @paddleocr/paddleocr-js@^0.4.2, react@^19.2.0 (+7 more)

### Community 19 - "profile.ts"
Cohesion: 0.10
Nodes (21): RatingOutcome, accumulate(), Accumulated, copyBaseline(), emptyBaseline(), findPlayer(), PlayerProfile, PlayerProfileResponse (+13 more)

### Community 20 - "connections-browser.test.tsx"
Cohesion: 0.08
Nodes (32): api(), apiJoin(), approveRequest(), asUser(), bodyText(), ButtonLike, calls, choose() (+24 more)

### Community 22 - "problem"
Cohesion: 0.16
Nodes (22): api(), GroupSettingsDialog(), remove(), save(), JoinPanel(), accept(), json(), NewGroupDialog() (+14 more)

### Community 23 - "app.test.ts"
Cohesion: 0.10
Nodes (28): withElo(), clampElo(), eloFromSkill(), MatchRoster, RATING_FORMULA, ratingFromPatch(), replay(), skillFromElo() (+20 more)

### Community 24 - "store.ts"
Cohesion: 0.13
Nodes (14): cleanTags(), createStore(), json(), localKey(), localStore(), readLocal(), readLocalPlayers(), remoteStore() (+6 more)

### Community 25 - "rivals-browser.test.tsx"
Cohesion: 0.14
Nodes (18): button(), cleanScan, click(), env, issueScan, OcrMode, openImport(), pasteScreenshot() (+10 more)

### Community 26 - "ocr.mjs"
Cohesion: 0.12
Nodes (10): child, OCR, probe, python, ROOT, TARGETS, VENV, clean() (+2 more)

### Community 27 - "db.ts"
Cohesion: 0.20
Nodes (11): normalizeTags(), readTags(), asString(), GROUP_COLUMNS, groupIndexes, mapRound(), PlayerRow, ready (+3 more)

### Community 28 - "serve-node.ts"
Cohesion: 0.24
Nodes (6): bunSqliteExecutor(), createBunSqliteDatabase(), app, env, server, databaseFromExecutor()

### Community 29 - "Matches.tsx"
Cohesion: 0.18
Nodes (13): startRematch(), RematchDraft, rematchDraft(), RematchPlayer, RematchTeam, MatchEventView, MAX_DAMAGE, MAX_K_FACTOR (+5 more)

### Community 30 - "image.ts"
Cohesion: 0.16
Nodes (15): Box, decodeScreenshot(), DEFAULT_MAX_BYTES, DEFAULT_MAX_DIMENSION, DEFAULT_MIN_DIMENSION, JPEG_MAGIC, PNG_MAGIC, ScanFailure (+7 more)

### Community 31 - "bench.test.ts"
Cohesion: 0.29
Nodes (7): BenchCounts, matchSitOutCounts(), savedRoundSitOutCounts(), sitOutCounts(), Round, adjustment, players

### Community 32 - "roles.ts"
Cohesion: 0.18
Nodes (13): byId, Role, ROLE_COUNT, RoleCoverage, roleCoverage(), roleGapScore(), roleLabel(), roleMask() (+5 more)

### Community 33 - "solve"
Cohesion: 0.20
Nodes (12): now(), solve(), bounds(), compatible(), correctSizes(), record(), roleGapNow(), sizeFactor() (+4 more)

### Community 34 - "Matches"
Cohesion: 0.15
Nodes (12): cloneTeams(), emptyTeams(), formatWhen(), Matches(), addRandom(), addTracked(), remove(), reset() (+4 more)

### Community 35 - "Profile.tsx"
Cohesion: 0.21
Nodes (13): CHART, eloChart(), Link, percent(), PlayerLink(), PlayerProfile(), plural(), record() (+5 more)

### Community 36 - "rivals-layout.test.ts"
Cohesion: 0.13
Nodes (13): cleanNumber(), cluster(), DamageColumn, damageColumn(), digits(), handleTail(), Hsv, join() (+5 more)

### Community 37 - "sharing-browser.test.tsx"
Cohesion: 0.13
Nodes (10): happy-dom@^21.0.4, happy-dom, currentUser, env, root, rootHost, runtime, text() (+2 more)

### Community 38 - "History.tsx"
Cohesion: 0.29
Nodes (8): TEAM_COLORS, teamColor(), formatWhen(), History(), Props, spreadFromSums(), teamSizeHint(), teamSizePercent()

### Community 39 - "test_pipeline.py"
Cohesion: 0.10
Nodes (9): decode(), ImageError, sniff_type(), scan_image(), build(), FakeReader, _font(), _frac() (+1 more)

### Community 40 - "devDependencies"
Cohesion: 0.11
Nodes (23): devDependencies, @cloudflare/vite-plugin@^1.64.0, @cloudflare/workers-types@^5.20261019.0, miniflare@5.20261110.0-beta, @types/bun@^1.3.0, @types/react@^19.2.0, @types/react-dom@^19.2.0, typescript@^5.9.0 (+15 more)

### Community 41 - "localState.ts"
Cohesion: 0.32
Nodes (14): importLegacyRounds(), legacyTag(), read(), readCollapsed(), readGuestTags(), readLocalRounds(), readSitOuts(), removeLocalRound() (+6 more)

### Community 42 - "ocr/index.ts"
Cohesion: 0.22
Nodes (9): Bitmap, toImageData(), TextLine, TextReader, bbox(), BrowserTextReader, clamp(), Engine (+1 more)

### Community 43 - "refine_rows"
Cohesion: 0.22
Nodes (7): _cluster_centre(), _drop_clipped(), refine_rows(), Row, _row_pitch(), _text_clusters(), RowRefinementTests

### Community 44 - "balance.ts"
Cohesion: 0.14
Nodes (14): scope, pending, Arrangement, byRoleFirst(), byTightness(), Candidate, IndexedPair, indexPairRules() (+6 more)

### Community 45 - "solver_bench.ts"
Cohesion: 0.29
Nodes (5): started, suite, tagged, time(), wall

### Community 46 - "profile.test.ts"
Cohesion: 0.16
Nodes (9): MatchPlayerResult, RatingEvent, deriveProfile(), percent(), rank(), match(), profileOf(), Seat (+1 more)

### Community 47 - "scripts"
Cohesion: 0.15
Nodes (13): scripts, build, build:api, build:vercel, dev, ocr:captures, ocr:serve, ocr:test (+5 more)

### Community 48 - "solver_truth.ts"
Cohesion: 0.40
Nodes (5): bruteMinSpread(), walk(), cases, Player, teamSizes()

### Community 49 - "groups.test.ts"
Cohesion: 0.31
Nodes (9): addTag(), app, base(), call(), createGroup(), Group, GroupTagView, invite() (+1 more)

### Community 50 - "App.tsx"
Cohesion: 0.09
Nodes (27): applyPatch(), initialJoinToken(), profilePath(), ProfileRoute, readProfileRoute(), roleName(), Claim, ClaimPayload (+19 more)

### Community 51 - "presentation.test.ts"
Cohesion: 0.29
Nodes (7): Props, ResultStatus(), coverageText(), describeSolveResult(), SolvePresentation, SolveResult, renderResult()

### Community 52 - "app.ts"
Cohesion: 0.07
Nodes (46): isKFactor(), ROLE_IDS, AppliedRequest, BaseRow, Claim, ClaimDraft, Draft, EmailRow (+38 more)

### Community 56 - "parse_row"
Cohesion: 0.17
Nodes (10): _clean_number(), DamageColumn, _digits(), _join(), parse_row(), read_score_number(), RowText, TextLine (+2 more)

### Community 58 - "Build.tsx"
Cohesion: 0.15
Nodes (14): Build(), generate(), countRoles(), TeamColumn(), toleranceHint(), PairRuleSync, syncPairRules(), ensureWorker() (+6 more)

### Community 59 - "profiles.ts"
Cohesion: 0.33
Nodes (9): foldProfile(), parseTags(), loadTags(), mapTag(), foldProfileBaselines(), loadPlayerProfile(), loadProfileBaseline(), ProfilePlayerRow (+1 more)

### Community 60 - "normalizeBaseline"
Cohesion: 0.39
Nodes (8): normalizeBaseline(), count(), finite(), normalizeBaseline(), readMark(), readRival(), readTallies(), readTeammate()

### Community 61 - "vercel.json"
Cohesion: 0.22
Nodes (8): maxDuration, buildCommand, functions, api/index.js, installCommand, outputDirectory, rewrites, $schema

### Community 62 - "vite.config.ts"
Cohesion: 0.60
Nodes (3): vite, @vitejs/plugin-react, ocrAliases

### Community 63 - "preview-replay.ts"
Cohesion: 0.29
Nodes (5): args, db, proposedK, DEFAULT_K_FACTOR, MatchInput

### Community 65 - "customTeams.ts"
Cohesion: 0.25
Nodes (13): assignPlayer(), BuilderMode, CustomArrangement, customArrangement(), emptyTeams(), reconcileTeams(), resizeTeams(), teamOfPlayer() (+5 more)

### Community 66 - "Statement"
Cohesion: 0.13
Nodes (5): Executor, LibsqlDatabase, LibsqlStatement, toRecord(), Statement

### Community 68 - "react"
Cohesion: 0.38
Nodes (6): react, DragState, DropTarget, sameTarget(), targetAt(), usePlayerDrag()

## Knowledge Gaps
- **10 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `hono` connect `auth.ts` to `index.js`, `devDependencies`, `package.json`, `app.ts`?**
  _High betweenness centrality (0.059) - this node is a cross-community bridge._
- **Are the 16 inferred relationships involving `App()` (e.g. with `initialJoinToken()` and `readProfileRoute()`) actually correct?**
  _`App()` has 16 INFERRED edges - model-reasoned connections that need verification._
- **Should `index.js` be split into smaller, more focused modules?**
  _Cohesion score 0.056049213943950786 - nodes in this community are weakly interconnected._
- **Why does `react` connect `react` to `rivals.ts`, `Profile.tsx`, `Roster.tsx`, `History.tsx`, `devDependencies`, `FullRoster.tsx`, `package.json`, `App.tsx`, `presentation.test.ts`, `problem`, `Build.tsx`, `Matches.tsx`?**
  _High betweenness centrality (0.035) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `createApp()` (e.g. with `.batch()` and `.prepare()`) actually correct?**
  _`createApp()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `rivals.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.05639097744360902 - nodes in this community are weakly interconnected._
- **Why does `solve()` connect `solve` to `roles.ts`, `balance.ts`, `solver_bench.ts`, `solver_truth.ts`, `presentation.test.ts`, `app.test.ts`, `Build.tsx`, `db.ts`?**
  _High betweenness centrality (0.026) - this node is a cross-community bridge._