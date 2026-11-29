# Graph Report - teammaker  (2026-11-29)

## Corpus Check
- 127 files · ~156,764 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 5, .tar 2, .lock 1)

## Summary
- 1525 nodes · 3501 edges · 75 communities (64 shown, 11 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 118 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `f3f41531`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- index.js
- rivals.ts
- captures.py
- lab.ts
- rivalsImport.ts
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
- test_engine.py
- package.json
- profile.ts
- connections-browser.test.tsx
- types.ts
- problem
- app.test.ts
- store.ts
- rivals-browser.test.tsx
- ocr.mjs
- db.ts
- Profile.tsx
- Matches.tsx
- image.ts
- RivalsImport
- roles.ts
- solve
- Matches
- remoteStore
- rivals-layout.test.ts
- sharing-browser.test.tsx
- History.tsx
- test_pipeline.py
- devDependencies
- localState.ts
- json
- rivals.test.ts
- balance.ts
- normalizeBaseline
- profile.test.ts
- scripts
- refine_rows
- groups.test.ts
- Requests.tsx
- Build.tsx
- app.ts
- _confirm_score
- Handler
- profiles.ts
- TextLine
- ServerTests
- customTeams.ts
- libsql.test.ts
- preview-replay.ts
- vercel.json
- vite.config.ts
- serve-node.ts
- Props
- Props
- Statement
- Props
- ref_bun_test
- Props
- libsql.ts
- limit.ts
- ref_node_fs
- Props

## God Nodes (most connected - your core abstractions)
1. `App()` - 69 edges
2. `createApp()` - 65 edges
3. `createApp()` - 33 edges
4. `solve()` - 28 edges
5. `RivalsImport()` - 26 edges
6. `Player` - 23 edges
7. `analyzeImage()` - 23 edges
8. `run()` - 23 edges
9. `Matches()` - 20 edges
10. `Roster()` - 19 edges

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

## Communities (75 total, 11 thin omitted)

### Community 0 - "index.js"
Cohesion: 0.06
Nodes (68): accumulate(), applyPlayerRequest(), appOrigin(), compactLog(), connectDatabase(), countEvents(), countOwnedGroups(), createApp() (+60 more)

### Community 1 - "rivals.ts"
Cohesion: 0.11
Nodes (23): draftStatuses(), rowCandidates(), candidateOf(), foldConfusables(), levenshtein(), matchRoster(), normalizeUsername(), RIVALS_DEFAULT_LABEL (+15 more)

### Community 2 - "captures.py"
Cohesion: 0.09
Nodes (19): _actual_winner(), apply_transform(), Capture, _capture_names(), CaptureReport, _expected_team(), format_capture(), format_summary() (+11 more)

### Community 3 - "lab.ts"
Cohesion: 0.23
Nodes (11): baseName(), Capture, Counts, lines, log(), NAMES, record(), run() (+3 more)

### Community 4 - "rivalsImport.ts"
Cohesion: 0.17
Nodes (18): Stage, STATUS_LABEL, STATUS_TONE, choosePlayer(), draftFromScan(), edit(), ImportChoice, ImportDraft (+10 more)

### Community 5 - "Roster.tsx"
Cohesion: 0.06
Nodes (18): Props, RolePicker(), parseNames(), Props, Roster(), addBulk(), commitDetails(), commitElo() (+10 more)

### Community 6 - "auth.ts"
Cohesion: 0.10
Nodes (30): hono@^4.13.0, hono, app, config, connectDatabase(), environment(), handler(), readEnv() (+22 more)

### Community 7 - "elo.ts"
Cohesion: 0.09
Nodes (31): AdjustEventView, AdjustInput, AdjustOutcome, ELO_MAX, ELO_MIN, ELO_PER_SKILL, EloRosterPlayer, estimateRandomElo() (+23 more)

### Community 8 - "layout.ts"
Cohesion: 0.08
Nodes (42): analyze(), bandBox(), bands(), centreY(), classify(), cleanNumber(), cluster(), clusterCentre() (+34 more)

### Community 9 - "layout.py"
Cohesion: 0.09
Nodes (26): crop(), decode(), sniff_type(), analyze(), _band_box(), _bands(), _classify(), _color_runs() (+18 more)

### Community 10 - "groups.ts"
Cohesion: 0.10
Nodes (25): ROLE_IDS, cleanText(), readClaim(), readClaimDraft(), readMatchInput(), readName(), base64url(), GroupRow (+17 more)

### Community 11 - "server.py"
Cohesion: 0.08
Nodes (10): _bbox(), _clamp(), EngineUnavailable, _from_ocr(), _from_predict(), PaddleTextReader, TextReader, create_server() (+2 more)

### Community 12 - "App"
Cohesion: 0.12
Nodes (16): api(), App(), addTag(), createGroupAction(), deleteGroupAction(), deleteTag(), finishJoin(), renameTag() (+8 more)

### Community 13 - "FullRoster.tsx"
Cohesion: 0.15
Nodes (20): FullRoster(), dropOn(), moveBy(), moveOnto(), sortLabel, DEFAULT_VIEW, FIELD_LABELS, orderPlayers() (+12 more)

### Community 14 - "pipeline.ts"
Cohesion: 0.14
Nodes (23): cropBitmap(), upscaleBitmap(), Row, TeamColor, toHsv(), analyzeImage(), centreY(), confirmScore() (+15 more)

### Community 15 - "test_pipeline.py"
Cohesion: 0.13
Nodes (6): DocumentTests, ExtractionTests, MultiPlayerTests, row_by_name(), run(), ScoreTests

### Community 16 - "compilerOptions"
Cohesion: 0.08
Nodes (21): compilerOptions, types, extends, include, compilerOptions, jsx, lib, module (+13 more)

### Community 17 - "test_engine.py"
Cohesion: 0.17
Nodes (5): damage_column(), _fixture_image(), _header_box(), _hsv(), PaddleEngineTests

### Community 18 - "package.json"
Cohesion: 0.13
Nodes (15): dependencies, @freebuff/auth@0.1.0, @hono/node-server@^2.1.11, @libsql/client@^0.18.0, onnxruntime-web@^1.31.1, @paddleocr/paddleocr-js@^0.4.2, react@^19.2.0, react-dom@^19.2.0 (+7 more)

### Community 19 - "profile.ts"
Cohesion: 0.12
Nodes (17): RatingOutcome, accumulate(), Accumulated, copyBaseline(), emptyBaseline(), findPlayer(), PlayerProfile, ProfileBaseline (+9 more)

### Community 20 - "connections-browser.test.tsx"
Cohesion: 0.08
Nodes (32): api(), apiJoin(), approveRequest(), asUser(), bodyText(), ButtonLike, calls, choose() (+24 more)

### Community 21 - "types.ts"
Cohesion: 0.13
Nodes (17): BenchCounts, matchSitOutCounts(), savedRoundSitOutCounts(), sitOutCounts(), GroupDetail, GroupInvite, GroupInvitePreview, GroupMember (+9 more)

### Community 22 - "problem"
Cohesion: 0.16
Nodes (22): api(), GroupSettingsDialog(), remove(), save(), JoinPanel(), accept(), json(), NewGroupDialog() (+14 more)

### Community 23 - "app.test.ts"
Cohesion: 0.11
Nodes (22): MatchRoster, RATING_FORMULA, app, Breakdown, call(), DATA_ROUTES, groupFor(), groupIds (+14 more)

### Community 24 - "store.ts"
Cohesion: 0.31
Nodes (9): cleanTags(), readLocal(), readLocalPlayers(), withElo(), writeLocal(), clampElo(), eloFromSkill(), ratingFromPatch() (+1 more)

### Community 25 - "rivals-browser.test.tsx"
Cohesion: 0.14
Nodes (18): button(), cleanScan, click(), env, issueScan, OcrMode, openImport(), pasteScreenshot() (+10 more)

### Community 26 - "ocr.mjs"
Cohesion: 0.15
Nodes (8): child, OCR, probe, python, ROOT, TARGETS, VENV, clean()

### Community 27 - "db.ts"
Cohesion: 0.17
Nodes (16): normalizeTags(), asString(), bootstrap(), ensureColumns(), ensureGroupColumns(), GROUP_COLUMNS, groupIndexes, hasColumn() (+8 more)

### Community 28 - "Profile.tsx"
Cohesion: 0.15
Nodes (18): CHART, eloChart(), Link, percent(), PlayerLink(), PlayerProfile(), plural(), record() (+10 more)

### Community 29 - "Matches.tsx"
Cohesion: 0.18
Nodes (13): startRematch(), RematchDraft, rematchDraft(), RematchPlayer, RematchTeam, MatchEventView, MAX_DAMAGE, MAX_K_FACTOR (+5 more)

### Community 30 - "image.ts"
Cohesion: 0.10
Nodes (26): Bitmap, Box, decodeScreenshot(), DEFAULT_MAX_BYTES, DEFAULT_MAX_DIMENSION, DEFAULT_MIN_DIMENSION, JPEG_MAGIC, PNG_MAGIC (+18 more)

### Community 31 - "RivalsImport"
Cohesion: 0.21
Nodes (11): percent(), RivalsImport(), acceptFile(), cancelScan(), chooseFile(), clearPreview(), reset(), runScan() (+3 more)

### Community 32 - "roles.ts"
Cohesion: 0.18
Nodes (13): byId, Role, ROLE_COUNT, RoleCoverage, roleCoverage(), roleGapScore(), roleLabel(), roleMask() (+5 more)

### Community 33 - "solve"
Cohesion: 0.11
Nodes (20): started, suite, tagged, time(), wall, byRoleFirst(), byTightness(), indexPairRules() (+12 more)

### Community 34 - "Matches"
Cohesion: 0.15
Nodes (12): cloneTeams(), emptyTeams(), formatWhen(), Matches(), addRandom(), addTracked(), remove(), reset() (+4 more)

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
Cohesion: 0.11
Nodes (23): react, TEAM_COLORS, teamColor(), countRoles(), TeamColumn(), DropDock(), Props, formatWhen() (+15 more)

### Community 39 - "test_pipeline.py"
Cohesion: 0.10
Nodes (7): ScoreboardError, scan_image(), build(), FakeReader, _font(), _frac(), FailureTests

### Community 40 - "devDependencies"
Cohesion: 0.12
Nodes (23): devDependencies, @cloudflare/vite-plugin@^1.64.0, @cloudflare/workers-types@^5.20261019.0, happy-dom@^21.0.4, miniflare@5.20261110.0-beta, @types/bun@^1.3.0, @types/react@^19.2.0, @types/react-dom@^19.2.0 (+15 more)

### Community 41 - "localState.ts"
Cohesion: 0.15
Nodes (26): applyPatch(), ProfileRoute, roleName(), importLegacyRounds(), legacyTag(), read(), readActiveGroupId(), readCollapsed() (+18 more)

### Community 42 - "json"
Cohesion: 0.17
Nodes (4): api(), row(), api(), row()

### Community 43 - "rivals.test.ts"
Cohesion: 0.21
Nodes (10): buildImportInput(), swapTeams(), buildRivalsMatchInput(), readDraftName(), RivalsDraft, players, row(), scan() (+2 more)

### Community 44 - "balance.ts"
Cohesion: 0.11
Nodes (19): bruteMinSpread(), walk(), cases, Player, scope, ensureWorker(), pending, solveInWorker() (+11 more)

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

### Community 50 - "Requests.tsx"
Cohesion: 0.19
Nodes (11): Claim, ClaimPayload, ConnectDialog(), submit(), JoinSource(), problem(), RequestsDialog(), run() (+3 more)

### Community 51 - "Build.tsx"
Cohesion: 0.16
Nodes (10): Build(), generate(), toleranceHint(), Props, ResultStatus(), coverageText(), describeSolveResult(), SolvePresentation (+2 more)

### Community 52 - "app.ts"
Cohesion: 0.10
Nodes (54): eventFormula(), isKFactor(), replay(), usesProvisionalK(), viewsFromOutcomes(), AppliedRequest, applyPlayerRequest(), BaseRow (+46 more)

### Community 55 - "profiles.ts"
Cohesion: 0.36
Nodes (8): foldProfile(), loadTags(), mapTag(), foldProfileBaselines(), loadPlayerProfile(), loadProfileBaseline(), ProfilePlayerRow, readStats()

### Community 56 - "TextLine"
Cohesion: 0.14
Nodes (12): _clean_number(), _cluster(), DamageColumn, _digits(), _join(), parse_row(), read_score_number(), RowText (+4 more)

### Community 58 - "customTeams.ts"
Cohesion: 0.28
Nodes (12): assignPlayer(), CustomArrangement, customArrangement(), emptyTeams(), reconcileTeams(), resizeTeams(), teamOfPlayer(), unassignPlayer() (+4 more)

### Community 59 - "libsql.test.ts"
Cohesion: 0.22
Nodes (6): app, call(), DATA_ROUTES, groupByEnv, groupFor(), groupPath()

### Community 60 - "preview-replay.ts"
Cohesion: 0.25
Nodes (5): args, db, proposedK, MatchInput, RatingEvent

### Community 61 - "vercel.json"
Cohesion: 0.20
Nodes (9): maxDuration, buildCommand, functions, api/index.js, headers, installCommand, outputDirectory, rewrites (+1 more)

### Community 62 - "vite.config.ts"
Cohesion: 0.27
Nodes (7): vite@^8.3.0, @vitejs/plugin-react@^6.1.0, vite, @vitejs/plugin-react, SECURITY_HEADERS, devCsp, ocrAliases

### Community 63 - "serve-node.ts"
Cohesion: 0.27
Nodes (6): bunSqliteExecutor(), createBunSqliteDatabase(), app, env, server, databaseFromExecutor()

### Community 66 - "Statement"
Cohesion: 0.13
Nodes (5): Executor, LibsqlDatabase, LibsqlStatement, toRecord(), Statement

### Community 68 - "ref_bun_test"
Cohesion: 0.21
Nodes (7): initialJoinToken(), parseJoinToken(), PairRuleSync, syncPairRules(), PairRule, token, rules

### Community 72 - "limit.ts"
Cohesion: 0.47
Nodes (4): allowRequest(), Bucket, buckets, clientKey()

## Knowledge Gaps
- **11 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `hono` connect `auth.ts` to `index.js`, `devDependencies`, `app.ts`?**
  _High betweenness centrality (0.049) - this node is a cross-community bridge._
- **Are the 16 inferred relationships involving `App()` (e.g. with `initialJoinToken()` and `readProfileRoute()`) actually correct?**
  _`App()` has 16 INFERRED edges - model-reasoned connections that need verification._
- **Should `index.js` be split into smaller, more focused modules?**
  _Cohesion score 0.056049213943950786 - nodes in this community are weakly interconnected._
- **Why does `App()` connect `App` to `Matches`, `ref_bun_test`, `Roster.tsx`, `History.tsx`, `sharing-browser.test.tsx`, `localState.ts`, `balance.ts`, `FullRoster.tsx`, `Requests.tsx`, `Build.tsx`, `connections-browser.test.tsx`, `types.ts`, `problem`, `store.ts`, `rivals-browser.test.tsx`, `customTeams.ts`, `Profile.tsx`?**
  _High betweenness centrality (0.029) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `createApp()` (e.g. with `.batch()` and `.prepare()`) actually correct?**
  _`createApp()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `rivals.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.10869565217391304 - nodes in this community are weakly interconnected._
- **Why does `react` connect `History.tsx` to `rivalsImport.ts`, `Roster.tsx`, `devDependencies`, `localState.ts`, `FullRoster.tsx`, `package.json`, `Requests.tsx`, `Build.tsx`, `problem`, `Profile.tsx`, `Matches.tsx`?**
  _High betweenness centrality (0.028) - this node is a cross-community bridge._