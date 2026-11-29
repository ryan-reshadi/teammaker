# Graph Report - teammaker  (2026-11-29)

## Corpus Check
- 121 files · ~154,770 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 8 file(s) not represented in the graph (top: (none) 5, .log 1, .lock 1)

## Summary
- 1506 nodes · 3455 edges · 71 communities (63 shown, 8 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 118 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `e6edcd8c`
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
- createApp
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
- decode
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
- ocr/index.ts
- rivals.test.ts
- balance.ts
- normalizeBaseline
- profile.test.ts
- scripts
- solver_truth.ts
- groups.test.ts
- App.tsx
- Build.tsx
- groups.ts
- _confirm_score
- Handler
- profiles.ts
- TextLine
- ServerTests
- customTeams.ts
- compactLog
- preview-replay.ts
- vercel.json
- vite.config.ts
- TagsDialog
- Props
- Props
- libsql.test.ts
- Props
- ref_bun_test
- Props

## God Nodes (most connected - your core abstractions)
1. `App()` - 69 edges
2. `createApp()` - 63 edges
3. `createApp()` - 33 edges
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
- `profileOf()` --calls--> `deriveProfile()`  [EXTRACTED]
  tests/profile.test.ts → src/shared/profile.ts

## Import Cycles
- None detected.

## Communities (71 total, 8 thin omitted)

### Community 0 - "index.js"
Cohesion: 0.06
Nodes (68): accumulate(), applyPlayerRequest(), appOrigin(), compactLog(), connectDatabase(), countEvents(), countOwnedGroups(), createApp() (+60 more)

### Community 1 - "rivals.ts"
Cohesion: 0.11
Nodes (23): draftStatuses(), rowCandidates(), candidateOf(), foldConfusables(), levenshtein(), matchRoster(), normalizeUsername(), RIVALS_DEFAULT_LABEL (+15 more)

### Community 2 - "captures.py"
Cohesion: 0.07
Nodes (23): api(), row(), api(), row(), _actual_winner(), apply_transform(), Capture, _capture_names() (+15 more)

### Community 3 - "lab.ts"
Cohesion: 0.23
Nodes (11): baseName(), Capture, Counts, lines, log(), NAMES, record(), run() (+3 more)

### Community 4 - "rivalsImport.ts"
Cohesion: 0.17
Nodes (18): Stage, STATUS_LABEL, STATUS_TONE, choosePlayer(), draftFromScan(), edit(), ImportChoice, ImportDraft (+10 more)

### Community 5 - "Roster.tsx"
Cohesion: 0.06
Nodes (19): Props, RolePicker(), parseNames(), Props, Roster(), addBulk(), commitDetails(), commitElo() (+11 more)

### Community 6 - "auth.ts"
Cohesion: 0.16
Nodes (18): app, env, server, app, config, connectDatabase(), environment(), handler() (+10 more)

### Community 7 - "elo.ts"
Cohesion: 0.09
Nodes (32): AdjustEventView, AdjustInput, AdjustOutcome, ELO_MAX, ELO_MIN, ELO_PER_SKILL, EloRosterPlayer, estimateRandomElo() (+24 more)

### Community 8 - "layout.ts"
Cohesion: 0.10
Nodes (34): analyze(), bandBox(), bands(), centreY(), classify(), clusterCentre(), colorRuns(), columnSpans() (+26 more)

### Community 9 - "layout.py"
Cohesion: 0.11
Nodes (19): analyze(), _band_box(), _bands(), _classify(), _cluster(), _cluster_centre(), _color_runs(), _column_spans() (+11 more)

### Community 10 - "createApp"
Cohesion: 0.14
Nodes (31): clampElo(), skillFromElo(), normalizeTags(), applyPlayerRequest(), createApp(), filePlayerRequest(), findEvent(), linkEmailStatement() (+23 more)

### Community 11 - "server.py"
Cohesion: 0.08
Nodes (10): _bbox(), _clamp(), EngineUnavailable, _from_ocr(), _from_predict(), PaddleTextReader, TextReader, create_server() (+2 more)

### Community 12 - "App"
Cohesion: 0.14
Nodes (14): api(), App(), addTag(), createGroupAction(), deleteGroupAction(), deleteTag(), finishJoin(), renameTag() (+6 more)

### Community 13 - "FullRoster.tsx"
Cohesion: 0.08
Nodes (28): FullRoster(), dropOn(), moveBy(), moveOnto(), Props, sortLabel, DEFAULT_VIEW, FIELD_LABELS (+20 more)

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
Cohesion: 0.11
Nodes (15): crop(), damage_column(), ScoreRead, analyze_image(), _centre_y(), _issue(), _offset(), _read_score() (+7 more)

### Community 18 - "package.json"
Cohesion: 0.12
Nodes (21): dependencies, @freebuff/auth@0.1.0, hono@^4.13.0, @hono/node-server@^2.1.11, @libsql/client@^0.18.0, onnxruntime-web@^1.31.1, @paddleocr/paddleocr-js@^0.4.2, react@^19.2.0 (+13 more)

### Community 19 - "profile.ts"
Cohesion: 0.11
Nodes (19): RatingOutcome, accumulate(), Accumulated, copyBaseline(), emptyBaseline(), findPlayer(), PlayerProfile, ProfileCoverage (+11 more)

### Community 20 - "connections-browser.test.tsx"
Cohesion: 0.08
Nodes (32): api(), apiJoin(), approveRequest(), asUser(), bodyText(), ButtonLike, calls, choose() (+24 more)

### Community 21 - "decode"
Cohesion: 0.14
Nodes (5): decode(), ImageError, sniff_type(), scan_image(), FailureTests

### Community 22 - "problem"
Cohesion: 0.25
Nodes (15): api(), GroupSettingsDialog(), remove(), save(), JoinPanel(), accept(), json(), problem() (+7 more)

### Community 23 - "app.test.ts"
Cohesion: 0.11
Nodes (22): MatchRoster, RATING_FORMULA, app, Breakdown, call(), DATA_ROUTES, groupFor(), groupIds (+14 more)

### Community 24 - "store.ts"
Cohesion: 0.19
Nodes (14): applyPatch(), cleanTags(), createStore(), localKey(), localStore(), readLocal(), readLocalPlayers(), scanRivals() (+6 more)

### Community 25 - "rivals-browser.test.tsx"
Cohesion: 0.14
Nodes (18): button(), cleanScan, click(), env, issueScan, OcrMode, openImport(), pasteScreenshot() (+10 more)

### Community 26 - "ocr.mjs"
Cohesion: 0.12
Nodes (10): child, OCR, probe, python, ROOT, TARGETS, VENV, clean() (+2 more)

### Community 27 - "db.ts"
Cohesion: 0.13
Nodes (22): GroupRole, asString(), bootstrap(), Database, ensureColumns(), ensureGroupColumns(), ensureSchema(), GROUP_COLUMNS (+14 more)

### Community 28 - "Profile.tsx"
Cohesion: 0.20
Nodes (14): CHART, eloChart(), Link, percent(), PlayerLink(), PlayerProfile(), plural(), record() (+6 more)

### Community 29 - "Matches.tsx"
Cohesion: 0.18
Nodes (13): startRematch(), RematchDraft, rematchDraft(), RematchPlayer, RematchTeam, MatchEventView, MAX_DAMAGE, MAX_K_FACTOR (+5 more)

### Community 30 - "image.ts"
Cohesion: 0.16
Nodes (15): Box, decodeScreenshot(), DEFAULT_MAX_BYTES, DEFAULT_MAX_DIMENSION, DEFAULT_MIN_DIMENSION, JPEG_MAGIC, PNG_MAGIC, ScanFailure (+7 more)

### Community 31 - "RivalsImport"
Cohesion: 0.21
Nodes (11): percent(), RivalsImport(), acceptFile(), cancelScan(), chooseFile(), clearPreview(), reset(), runScan() (+3 more)

### Community 32 - "roles.ts"
Cohesion: 0.17
Nodes (14): byId, Role, ROLE_COUNT, ROLE_IDS, RoleCoverage, roleCoverage(), roleGapScore(), roleLabel() (+6 more)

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
Cohesion: 0.13
Nodes (13): cleanNumber(), cluster(), DamageColumn, damageColumn(), digits(), handleTail(), Hsv, join() (+5 more)

### Community 37 - "sharing-browser.test.tsx"
Cohesion: 0.17
Nodes (9): RivalsScan, currentUser, env, root, rootHost, runtime, text(), waitFor() (+1 more)

### Community 38 - "History.tsx"
Cohesion: 0.15
Nodes (17): react, TEAM_COLORS, teamColor(), countRoles(), TeamColumn(), DropDock(), Props, formatWhen() (+9 more)

### Community 39 - "test_pipeline.py"
Cohesion: 0.10
Nodes (8): _drop_clipped(), refine_rows(), Row, build(), FakeReader, _font(), _frac(), RowRefinementTests

### Community 40 - "devDependencies"
Cohesion: 0.11
Nodes (19): devDependencies, @cloudflare/workers-types@^5.20261019.0, happy-dom@^21.0.4, miniflare@5.20261110.0-beta, @types/bun@^1.3.0, @types/react@^19.2.0, @types/react-dom@^19.2.0, typescript@^5.9.0 (+11 more)

### Community 41 - "localState.ts"
Cohesion: 0.32
Nodes (14): importLegacyRounds(), legacyTag(), read(), readCollapsed(), readGuestTags(), readLocalRounds(), readSitOuts(), removeLocalRound() (+6 more)

### Community 42 - "ocr/index.ts"
Cohesion: 0.22
Nodes (9): Bitmap, toImageData(), TextLine, TextReader, bbox(), BrowserTextReader, clamp(), Engine (+1 more)

### Community 43 - "rivals.test.ts"
Cohesion: 0.21
Nodes (10): buildImportInput(), swapTeams(), buildRivalsMatchInput(), readDraftName(), RivalsDraft, players, row(), scan() (+2 more)

### Community 44 - "balance.ts"
Cohesion: 0.17
Nodes (13): PairRuleSync, syncPairRules(), scope, Candidate, IndexedPair, movedPlayers(), PairRule, selectDiverse() (+5 more)

### Community 45 - "normalizeBaseline"
Cohesion: 0.39
Nodes (8): normalizeBaseline(), count(), finite(), normalizeBaseline(), readMark(), readRival(), readTallies(), readTeammate()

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
Cohesion: 0.10
Nodes (29): initialJoinToken(), profilePath(), ProfileRoute, readProfileRoute(), roleName(), NewGroupDialog(), submit(), Claim (+21 more)

### Community 51 - "Build.tsx"
Cohesion: 0.14
Nodes (15): Build(), generate(), toleranceHint(), Props, ResultStatus(), coverageText(), describeSolveResult(), SolvePresentation (+7 more)

### Community 52 - "groups.ts"
Cohesion: 0.07
Nodes (43): GroupDetail, AppliedRequest, BaseRow, Claim, ClaimDraft, Draft, EmailRow, EventRow (+35 more)

### Community 55 - "profiles.ts"
Cohesion: 0.36
Nodes (7): foldProfile(), PlayerProfileResponse, ProfileBaseline, foldProfileBaselines(), loadProfileBaseline(), ProfilePlayerRow, readStats()

### Community 56 - "TextLine"
Cohesion: 0.16
Nodes (10): _clean_number(), DamageColumn, _digits(), _join(), parse_row(), read_score_number(), RowText, TextLine (+2 more)

### Community 58 - "customTeams.ts"
Cohesion: 0.16
Nodes (16): assignPlayer(), BuilderMode, CustomArrangement, customArrangement(), emptyTeams(), reconcileTeams(), resizeTeams(), teamOfPlayer() (+8 more)

### Community 59 - "compactLog"
Cohesion: 0.24
Nodes (13): eventFormula(), isKFactor(), replay(), usesProvisionalK(), viewsFromOutcomes(), compactLog(), countEvents(), getKFactor() (+5 more)

### Community 60 - "preview-replay.ts"
Cohesion: 0.33
Nodes (4): args, db, proposedK, MatchInput

### Community 61 - "vercel.json"
Cohesion: 0.22
Nodes (8): maxDuration, buildCommand, functions, api/index.js, installCommand, outputDirectory, rewrites, $schema

### Community 62 - "vite.config.ts"
Cohesion: 0.39
Nodes (5): @cloudflare/vite-plugin@^1.64.0, @cloudflare/vite-plugin, vite, @vitejs/plugin-react, ocrAliases

### Community 63 - "TagsDialog"
Cohesion: 0.67
Nodes (4): TagsDialog(), draftFor(), run(), update()

### Community 66 - "libsql.test.ts"
Cohesion: 0.07
Nodes (16): bunSqliteExecutor(), createBunSqliteDatabase(), databaseFromExecutor(), Executor, LibsqlClient, LibsqlDatabase, LibsqlStatement, Result (+8 more)

### Community 68 - "ref_bun_test"
Cohesion: 0.18
Nodes (4): RoundConfig, app, runtime, win

## Knowledge Gaps
- **8 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `hono` connect `package.json` to `index.js`, `db.ts`, `groups.ts`?**
  _High betweenness centrality (0.054) - this node is a cross-community bridge._
- **Are the 16 inferred relationships involving `App()` (e.g. with `initialJoinToken()` and `readProfileRoute()`) actually correct?**
  _`App()` has 16 INFERRED edges - model-reasoned connections that need verification._
- **Should `index.js` be split into smaller, more focused modules?**
  _Cohesion score 0.056049213943950786 - nodes in this community are weakly interconnected._
- **Why does `react` connect `History.tsx` to `rivalsImport.ts`, `Roster.tsx`, `ref_bun_test`, `FullRoster.tsx`, `package.json`, `Build.tsx`, `App.tsx`, `Profile.tsx`, `Matches.tsx`?**
  _High betweenness centrality (0.042) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `createApp()` (e.g. with `.batch()` and `.prepare()`) actually correct?**
  _`createApp()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `rivals.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.10869565217391304 - nodes in this community are weakly interconnected._
- **Why does `App()` connect `App` to `Matches`, `Roster.tsx`, `History.tsx`, `sharing-browser.test.tsx`, `localState.ts`, `FullRoster.tsx`, `App.tsx`, `Build.tsx`, `connections-browser.test.tsx`, `problem`, `store.ts`, `rivals-browser.test.tsx`, `customTeams.ts`, `Profile.tsx`, `TagsDialog`?**
  _High betweenness centrality (0.029) - this node is a cross-community bridge._