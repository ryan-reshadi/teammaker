# Graph Report - teammaker  (2026-11-29)

## Corpus Check
- 119 files · ~149,613 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 8 file(s) not represented in the graph (top: (none) 5, .log 1, .lock 1)

## Summary
- 1490 nodes · 3410 edges · 78 communities (67 shown, 11 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 116 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `47fac875`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- index.js
- rivalsImport.ts
- captures.py
- app.ts
- libsql.test.ts
- Roster.tsx
- auth.ts
- elo.ts
- layout.ts
- layout.py
- createApp
- TextLine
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
- test_engine.py
- Matches.tsx
- image.ts
- bench.test.ts
- roles.ts
- solve
- Matches
- Profile.tsx
- rivals-layout.test.ts
- sharing-browser.test.tsx
- Build.tsx
- decode
- devDependencies
- localState.ts
- ocr/index.ts
- refine_rows
- balance.ts
- remoteStore
- profile.test.ts
- scripts
- balance.test.ts
- groups.test.ts
- App.tsx
- presentation.test.ts
- groups.ts
- rivals.ts
- Handler
- Props
- parse_row
- ServerTests
- Build
- profiles.ts
- normalizeBaseline
- vercel.json
- vite.config.ts
- preview-replay.ts
- Props
- customTeams.ts
- Statement
- Props
- TagsDialog
- Props
- guard.ts
- RivalsImport
- rivals.test.ts
- compactLog
- ref_bun_test
- Props
- wrangler@^4.151.0

## God Nodes (most connected - your core abstractions)
1. `App()` - 68 edges
2. `createApp()` - 63 edges
3. `createApp()` - 33 edges
4. `solve()` - 26 edges
5. `RivalsImport()` - 26 edges
6. `analyzeImage()` - 23 edges
7. `run()` - 23 edges
8. `Player` - 22 edges
9. `Matches()` - 20 edges
10. `TextLine` - 19 edges

## Surprising Connections (you probably didn't know these)
- `loadTags()` --indirect_call--> `mapTag()`  [INFERRED]
  api/index.js → src/worker/groups.ts
- `mount()` --indirect_call--> `App()`  [INFERRED]
  tests/connections-browser.test.tsx → src/client/App.tsx
- `seedLog()` --calls--> `skillFromElo()`  [EXTRACTED]
  tests/app.test.ts → src/shared/elo.ts
- `seedLog()` --calls--> `replay()`  [EXTRACTED]
  tests/app.test.ts → src/shared/elo.ts
- `time()` --calls--> `solve()`  [EXTRACTED]
  .e2e/solver_bench.ts → src/shared/balance.ts

## Import Cycles
- None detected.

## Communities (78 total, 11 thin omitted)

### Community 0 - "index.js"
Cohesion: 0.06
Nodes (68): accumulate(), applyPlayerRequest(), appOrigin(), compactLog(), connectDatabase(), countEvents(), countOwnedGroups(), createApp() (+60 more)

### Community 1 - "rivalsImport.ts"
Cohesion: 0.14
Nodes (21): Stage, STATUS_LABEL, STATUS_TONE, choosePlayer(), draftFromScan(), edit(), ImportChoice, ImportDraft (+13 more)

### Community 2 - "captures.py"
Cohesion: 0.05
Nodes (27): api(), row(), api(), row(), _actual_winner(), apply_transform(), Capture, _capture_names() (+19 more)

### Community 3 - "app.ts"
Cohesion: 0.10
Nodes (25): AppliedRequest, BaseRow, Claim, ClaimDraft, countEvents(), Draft, EmailRow, EventRow (+17 more)

### Community 4 - "libsql.test.ts"
Cohesion: 0.11
Nodes (14): bunSqliteExecutor(), createBunSqliteDatabase(), databaseFromExecutor(), Executor, LibsqlClient, LibsqlDatabase, Result, Database (+6 more)

### Community 5 - "Roster.tsx"
Cohesion: 0.11
Nodes (18): Props, RolePicker(), parseNames(), Roster(), addBulk(), commitDetails(), commitElo(), editorKeyDown() (+10 more)

### Community 6 - "auth.ts"
Cohesion: 0.16
Nodes (17): app, env, server, app, config, connectDatabase(), environment(), handler() (+9 more)

### Community 7 - "elo.ts"
Cohesion: 0.09
Nodes (31): AdjustEventView, AdjustInput, AdjustOutcome, ELO_MAX, ELO_MIN, ELO_PER_SKILL, EloRosterPlayer, FLAT_K_FORMULA (+23 more)

### Community 8 - "layout.ts"
Cohesion: 0.09
Nodes (36): analyze(), bandBox(), bands(), centreY(), classify(), cluster(), clusterCentre(), colorRuns() (+28 more)

### Community 9 - "layout.py"
Cohesion: 0.13
Nodes (18): analyze(), _band_box(), _bands(), _classify(), _clean_number(), _cluster(), _color_runs(), _column_spans() (+10 more)

### Community 10 - "createApp"
Cohesion: 0.20
Nodes (21): skillFromElo(), applyPlayerRequest(), createApp(), filePlayerRequest(), findEvent(), linkEmailStatement(), loadEmailMap(), loadInvite() (+13 more)

### Community 11 - "TextLine"
Cohesion: 0.14
Nodes (8): read_score_number(), _bbox(), _clamp(), _from_ocr(), _from_predict(), TextLine, TextReader, ScoreNumeralTests

### Community 12 - "App"
Cohesion: 0.14
Nodes (14): api(), App(), addTag(), createGroupAction(), deleteGroupAction(), deleteTag(), finishJoin(), renameTag() (+6 more)

### Community 13 - "FullRoster.tsx"
Cohesion: 0.11
Nodes (21): FullRoster(), dropOn(), moveBy(), moveOnto(), Props, sortLabel, DEFAULT_VIEW, FIELD_LABELS (+13 more)

### Community 14 - "pipeline.ts"
Cohesion: 0.14
Nodes (23): cropBitmap(), upscaleBitmap(), Row, TeamColor, toHsv(), analyzeImage(), centreY(), confirmScore() (+15 more)

### Community 15 - "test_pipeline.py"
Cohesion: 0.09
Nodes (11): scan_image(), build(), FakeReader, _font(), _frac(), DocumentTests, ExtractionTests, MultiPlayerTests (+3 more)

### Community 16 - "compilerOptions"
Cohesion: 0.08
Nodes (21): compilerOptions, types, extends, include, compilerOptions, jsx, lib, module (+13 more)

### Community 17 - "pipeline.py"
Cohesion: 0.15
Nodes (11): ScoreRead, analyze_image(), _centre_y(), _confirm_score(), _issue(), _offset(), _read_score(), _read_score_crop() (+3 more)

### Community 18 - "package.json"
Cohesion: 0.13
Nodes (19): dependencies, @freebuff/auth@0.1.0, @hono/node-server@^2.1.11, @libsql/client@^0.18.0, onnxruntime-web@^1.31.1, @paddleocr/paddleocr-js@^0.4.2, react@^19.2.0, react-dom@^19.2.0 (+11 more)

### Community 19 - "profile.ts"
Cohesion: 0.11
Nodes (19): RatingOutcome, accumulate(), Accumulated, copyBaseline(), emptyBaseline(), findPlayer(), PlayerProfile, ProfileCoverage (+11 more)

### Community 20 - "connections-browser.test.tsx"
Cohesion: 0.08
Nodes (32): api(), apiJoin(), approveRequest(), asUser(), bodyText(), ButtonLike, calls, choose() (+24 more)

### Community 22 - "problem"
Cohesion: 0.25
Nodes (15): api(), GroupSettingsDialog(), remove(), save(), JoinPanel(), accept(), json(), problem() (+7 more)

### Community 23 - "app.test.ts"
Cohesion: 0.11
Nodes (22): MatchRoster, RATING_FORMULA, app, Breakdown, call(), DATA_ROUTES, groupFor(), groupIds (+14 more)

### Community 24 - "store.ts"
Cohesion: 0.22
Nodes (13): cleanTags(), localKey(), localStore(), readLocal(), readLocalPlayers(), scanRivals(), withElo(), writeLocal() (+5 more)

### Community 25 - "rivals-browser.test.tsx"
Cohesion: 0.14
Nodes (18): button(), cleanScan, click(), env, issueScan, OcrMode, openImport(), pasteScreenshot() (+10 more)

### Community 26 - "ocr.mjs"
Cohesion: 0.12
Nodes (10): child, OCR, probe, python, ROOT, TARGETS, VENV, clean() (+2 more)

### Community 27 - "db.ts"
Cohesion: 0.16
Nodes (16): normalizeTags(), RoundConfig, readTags(), asString(), bootstrap(), ensureColumns(), ensureGroupColumns(), GROUP_COLUMNS (+8 more)

### Community 28 - "test_engine.py"
Cohesion: 0.15
Nodes (6): crop(), damage_column(), _fixture_image(), _header_box(), _hsv(), PaddleEngineTests

### Community 29 - "Matches.tsx"
Cohesion: 0.18
Nodes (14): startRematch(), RematchDraft, rematchDraft(), RematchPlayer, RematchTeam, MatchEventView, MAX_DAMAGE, MAX_K_FACTOR (+6 more)

### Community 30 - "image.ts"
Cohesion: 0.12
Nodes (21): Box, decodeScreenshot(), DEFAULT_MAX_BYTES, DEFAULT_MAX_DIMENSION, DEFAULT_MIN_DIMENSION, JPEG_MAGIC, PNG_MAGIC, ScanFailure (+13 more)

### Community 31 - "bench.test.ts"
Cohesion: 0.29
Nodes (7): BenchCounts, matchSitOutCounts(), savedRoundSitOutCounts(), sitOutCounts(), Round, adjustment, players

### Community 32 - "roles.ts"
Cohesion: 0.16
Nodes (15): SolverPlayer, byId, Role, ROLE_COUNT, ROLE_IDS, RoleCoverage, roleCoverage(), roleGapScore() (+7 more)

### Community 33 - "solve"
Cohesion: 0.12
Nodes (18): started, suite, tagged, time(), wall, byRoleFirst(), byTightness(), indexPairRules() (+10 more)

### Community 34 - "Matches"
Cohesion: 0.15
Nodes (12): cloneTeams(), emptyTeams(), formatWhen(), Matches(), addRandom(), addTracked(), remove(), reset() (+4 more)

### Community 35 - "Profile.tsx"
Cohesion: 0.20
Nodes (14): CHART, eloChart(), Link, percent(), PlayerLink(), PlayerProfile(), plural(), record() (+6 more)

### Community 36 - "rivals-layout.test.ts"
Cohesion: 0.15
Nodes (11): cleanNumber(), DamageColumn, damageColumn(), digits(), handleTail(), Hsv, join(), parseRow() (+3 more)

### Community 37 - "sharing-browser.test.tsx"
Cohesion: 0.15
Nodes (8): currentUser, env, root, rootHost, runtime, text(), waitFor(), win

### Community 38 - "Build.tsx"
Cohesion: 0.15
Nodes (19): react, TEAM_COLORS, teamColor(), countRoles(), TeamColumn(), formatWhen(), History(), Props (+11 more)

### Community 39 - "decode"
Cohesion: 0.16
Nodes (4): decode(), ImageError, sniff_type(), FailureTests

### Community 40 - "devDependencies"
Cohesion: 0.12
Nodes (17): devDependencies, @cloudflare/workers-types@^5.20261019.0, happy-dom@^21.0.4, miniflare@5.20261110.0-beta, @types/bun@^1.3.0, @types/react@^19.2.0, @types/react-dom@^19.2.0, typescript@^5.9.0 (+9 more)

### Community 41 - "localState.ts"
Cohesion: 0.27
Nodes (16): importLegacyRounds(), legacyTag(), read(), readCollapsed(), readGuestTags(), readLocalRounds(), readSitOuts(), removeLocalRound() (+8 more)

### Community 42 - "ocr/index.ts"
Cohesion: 0.16
Nodes (15): Bitmap, toImageData(), cancelError(), checkAborted(), ScanOptions, scanScreenshot(), TextLine, ScanDocument (+7 more)

### Community 43 - "refine_rows"
Cohesion: 0.22
Nodes (7): _cluster_centre(), _drop_clipped(), refine_rows(), Row, _row_pitch(), _text_clusters(), RowRefinementTests

### Community 44 - "balance.ts"
Cohesion: 0.20
Nodes (11): PairRuleSync, syncPairRules(), scope, Candidate, IndexedPair, movedPlayers(), PairRule, selectDiverse() (+3 more)

### Community 45 - "remoteStore"
Cohesion: 0.29
Nodes (4): json(), remoteStore(), playerList(), request()

### Community 46 - "profile.test.ts"
Cohesion: 0.15
Nodes (10): MatchPlayerResult, RatingEvent, deriveProfile(), percent(), rank(), viewsFromOutcomes(), match(), profileOf() (+2 more)

### Community 47 - "scripts"
Cohesion: 0.15
Nodes (13): scripts, build, build:api, build:vercel, dev, ocr:captures, ocr:serve, ocr:test (+5 more)

### Community 48 - "balance.test.ts"
Cohesion: 0.18
Nodes (7): bruteMinSpread(), walk(), cases, Player, Arrangement, suggestSitOuts(), teamSizes()

### Community 49 - "groups.test.ts"
Cohesion: 0.31
Nodes (9): addTag(), app, base(), call(), createGroup(), Group, GroupTagView, invite() (+1 more)

### Community 50 - "App.tsx"
Cohesion: 0.10
Nodes (28): applyPatch(), initialJoinToken(), profilePath(), ProfileRoute, readProfileRoute(), roleName(), NewGroupDialog(), submit() (+20 more)

### Community 51 - "presentation.test.ts"
Cohesion: 0.29
Nodes (7): Props, ResultStatus(), coverageText(), describeSolveResult(), SolvePresentation, SolveResult, renderResult()

### Community 52 - "groups.ts"
Cohesion: 0.09
Nodes (24): base64url(), createGroup(), ensureGroupForUser(), GroupRow, isGroupRole(), listGroups(), mapTag(), MAX_EMAIL_LENGTH (+16 more)

### Community 53 - "rivals.ts"
Cohesion: 0.12
Nodes (21): draftStatuses(), rowCandidates(), candidateOf(), foldConfusables(), levenshtein(), matchRoster(), normalizeUsername(), RIVALS_ACCEPTED_TYPES (+13 more)

### Community 56 - "parse_row"
Cohesion: 0.31
Nodes (5): DamageColumn, _join(), parse_row(), RowText, DisplayNameTests

### Community 58 - "Build"
Cohesion: 0.20
Nodes (7): Build(), generate(), toleranceHint(), ensureWorker(), pending, solveInWorker(), SolverOptions

### Community 59 - "profiles.ts"
Cohesion: 0.36
Nodes (7): foldProfile(), PlayerProfileResponse, ProfileBaseline, foldProfileBaselines(), loadProfileBaseline(), ProfilePlayerRow, readStats()

### Community 60 - "normalizeBaseline"
Cohesion: 0.39
Nodes (8): normalizeBaseline(), count(), finite(), normalizeBaseline(), readMark(), readRival(), readTallies(), readTeammate()

### Community 61 - "vercel.json"
Cohesion: 0.22
Nodes (8): maxDuration, buildCommand, functions, api/index.js, installCommand, outputDirectory, rewrites, $schema

### Community 62 - "vite.config.ts"
Cohesion: 0.39
Nodes (5): @cloudflare/vite-plugin@^1.64.0, @cloudflare/vite-plugin, vite, @vitejs/plugin-react, ocrAliases

### Community 63 - "preview-replay.ts"
Cohesion: 0.25
Nodes (5): args, db, proposedK, DEFAULT_K_FACTOR, MatchInput

### Community 65 - "customTeams.ts"
Cohesion: 0.28
Nodes (12): assignPlayer(), CustomArrangement, customArrangement(), emptyTeams(), reconcileTeams(), resizeTeams(), teamOfPlayer(), unassignPlayer() (+4 more)

### Community 66 - "Statement"
Cohesion: 0.18
Nodes (3): LibsqlStatement, toRecord(), Statement

### Community 68 - "TagsDialog"
Cohesion: 0.67
Nodes (4): TagsDialog(), draftFor(), run(), update()

### Community 70 - "guard.ts"
Cohesion: 0.24
Nodes (12): hono@^4.13.0, hono, GroupRole, appOrigin(), ensureSchema(), roleFor(), AppContext, Authenticate (+4 more)

### Community 72 - "RivalsImport"
Cohesion: 0.23
Nodes (10): percent(), RivalsImport(), acceptFile(), cancelScan(), chooseFile(), clearPreview(), reset(), runScan() (+2 more)

### Community 73 - "rivals.test.ts"
Cohesion: 0.21
Nodes (10): buildImportInput(), swapTeams(), buildRivalsMatchInput(), readDraftName(), RivalsDraft, players, row(), scan() (+2 more)

### Community 74 - "compactLog"
Cohesion: 0.50
Nodes (9): eventFormula(), isKFactor(), replay(), compactLog(), getKFactor(), getLegacyK(), loadEvents(), matchViews() (+1 more)

## Knowledge Gaps
- **11 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `hono` connect `guard.ts` to `index.js`, `package.json`, `app.ts`?**
  _High betweenness centrality (0.040) - this node is a cross-community bridge._
- **Are the 16 inferred relationships involving `App()` (e.g. with `initialJoinToken()` and `readProfileRoute()`) actually correct?**
  _`App()` has 16 INFERRED edges - model-reasoned connections that need verification._
- **Should `index.js` be split into smaller, more focused modules?**
  _Cohesion score 0.056049213943950786 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Build.tsx` to `rivalsImport.ts`, `Profile.tsx`, `Roster.tsx`, `FullRoster.tsx`, `package.json`, `App.tsx`, `presentation.test.ts`, `Matches.tsx`?**
  _High betweenness centrality (0.027) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `createApp()` (e.g. with `.batch()` and `.prepare()`) actually correct?**
  _`createApp()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `rivalsImport.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.14492753623188406 - nodes in this community are weakly interconnected._
- **Why does `Statement` connect `Statement` to `app.ts`, `libsql.test.ts`, `profiles.ts`, `groups.ts`, `db.ts`?**
  _High betweenness centrality (0.021) - this node is a cross-community bridge._