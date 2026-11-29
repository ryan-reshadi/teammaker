# Graph Report - teammaker  (2026-11-29)

## Corpus Check
- 134 files · ~172,487 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 5, .tar 2, .lock 1)

## Summary
- 1628 nodes · 3809 edges · 81 communities (70 shown, 11 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 128 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `5241d9af`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- createApp
- rivalsImport.ts
- captures.py
- lab.ts
- rivals.ts
- Roster.tsx
- app.ts
- elo.ts
- layout.ts
- test_pipeline.py
- pipeline.py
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
- index.js
- remoteStore
- rivals-layout.test.ts
- sharing-browser.test.tsx
- History.tsx
- Props
- devDependencies
- localState.ts
- json
- server.py
- balance.ts
- normalizeBaseline
- profile.test.ts
- scripts
- refine_rows
- groups.test.ts
- types.ts
- Build.tsx
- registerGoogleRoutes
- _confirm_score
- Handler
- profiles.ts
- decode
- Matches.tsx
- customTeams.ts
- libsql.test.ts
- compactLog
- vercel.json
- Props
- libsql.ts
- LibsqlStatement
- Props
- Statement
- Props
- serve-node.ts
- Build
- solver_truth.ts
- App.tsx
- ServerTests
- appOrigin
- vite.config.ts
- auth.ts
- google.ts
- Props
- Props
- pairRules.ts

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
10. `Matches()` - 20 edges

## Surprising Connections (you probably didn't know these)
- `loadTags()` --indirect_call--> `mapTag()`  [INFERRED]
  api/index.js → src/worker/groups.ts
- `mount()` --indirect_call--> `App()`  [INFERRED]
  tests/connections-browser.test.tsx → src/client/App.tsx
- `time()` --calls--> `solve()`  [EXTRACTED]
  .e2e/solver_bench.ts → src/shared/balance.ts
- `normalizeBaseline()` --indirect_call--> `readRival()`  [INFERRED]
  api/index.js → src/shared/profile.ts
- `normalizeBaseline()` --indirect_call--> `readTeammate()`  [INFERRED]
  api/index.js → src/shared/profile.ts

## Import Cycles
- None detected.

## Communities (81 total, 11 thin omitted)

### Community 0 - "createApp"
Cohesion: 0.09
Nodes (24): applyPlayerRequest(), countOwnedGroups(), createApp(), createGroup(), ensureGroupForUser(), filePlayerRequest(), findEvent(), guestCookie() (+16 more)

### Community 1 - "rivalsImport.ts"
Cohesion: 0.15
Nodes (20): percent(), RivalsImport(), acceptFile(), cancelScan(), chooseFile(), clearPreview(), reset(), runScan() (+12 more)

### Community 2 - "captures.py"
Cohesion: 0.10
Nodes (19): _actual_winner(), apply_transform(), Capture, _capture_names(), CaptureReport, _expected_team(), format_capture(), format_summary() (+11 more)

### Community 3 - "lab.ts"
Cohesion: 0.23
Nodes (11): baseName(), Capture, Counts, lines, log(), NAMES, record(), run() (+3 more)

### Community 4 - "rivals.ts"
Cohesion: 0.10
Nodes (25): buildImportInput(), ImportChoice, ImportDraft, ImportRow, setWinner(), buildRivalsMatchInput(), readDraftName(), RIVALS_ACCEPTED_TYPES (+17 more)

### Community 5 - "Roster.tsx"
Cohesion: 0.10
Nodes (18): Props, RolePicker(), parseNames(), Roster(), addBulk(), commitDetails(), commitElo(), editorKeyDown() (+10 more)

### Community 6 - "app.ts"
Cohesion: 0.06
Nodes (83): AdjustInput, MatchPlayerInput, MatchResult, MatchTeamInput, MAX_EVENTS, ReplayResult, cleanText(), GroupRole (+75 more)

### Community 7 - "elo.ts"
Cohesion: 0.09
Nodes (37): args, db, proposedK, AdjustEventView, AdjustOutcome, DEFAULT_K_FACTOR, ELO_MAX, ELO_MIN (+29 more)

### Community 8 - "layout.ts"
Cohesion: 0.08
Nodes (42): analyze(), bandBox(), bands(), centreY(), classify(), cleanNumber(), cluster(), clusterCentre() (+34 more)

### Community 9 - "test_pipeline.py"
Cohesion: 0.10
Nodes (15): _clean_number(), DamageColumn, _digits(), _join(), parse_row(), read_score_number(), RowText, scan_image() (+7 more)

### Community 10 - "pipeline.py"
Cohesion: 0.11
Nodes (15): crop(), damage_column(), ScoreRead, analyze_image(), _centre_y(), _issue(), _offset(), _read_score() (+7 more)

### Community 11 - "server.py"
Cohesion: 0.11
Nodes (7): _bbox(), _clamp(), _from_ocr(), _from_predict(), PaddleTextReader, TextReader, CaptureTests

### Community 12 - "App"
Cohesion: 0.15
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

### Community 17 - "layout.py"
Cohesion: 0.12
Nodes (17): analyze(), _band_box(), _bands(), _classify(), _cluster(), _color_runs(), _column_spans(), Layout (+9 more)

### Community 18 - "package.json"
Cohesion: 0.12
Nodes (21): dependencies, @freebuff/auth@0.1.0, @hono/node-server@^2.1.11, jose@^6.2.17, @libsql/client@^0.18.0, onnxruntime-web@^1.31.1, @paddleocr/paddleocr-js@^0.4.2, react@^19.2.0 (+13 more)

### Community 19 - "profile.ts"
Cohesion: 0.13
Nodes (16): RatingOutcome, accumulate(), Accumulated, copyBaseline(), emptyBaseline(), findPlayer(), PlayerProfile, ProfileCoverage (+8 more)

### Community 20 - "connections-browser.test.tsx"
Cohesion: 0.08
Nodes (35): api(), apiJoin(), approveRequest(), asUser(), bodyText(), ButtonLike, calls, choose() (+27 more)

### Community 21 - "bench.test.ts"
Cohesion: 0.29
Nodes (7): BenchCounts, matchSitOutCounts(), savedRoundSitOutCounts(), sitOutCounts(), Round, adjustment, players

### Community 22 - "problem"
Cohesion: 0.15
Nodes (24): api(), GroupSettingsDialog(), remove(), save(), JoinPanel(), accept(), continueAsGuest(), json() (+16 more)

### Community 23 - "app.test.ts"
Cohesion: 0.10
Nodes (23): FLAT_K_FORMULA, MatchRoster, RATING_FORMULA, app, Breakdown, call(), DATA_ROUTES, groupFor() (+15 more)

### Community 24 - "store.ts"
Cohesion: 0.26
Nodes (12): cleanTags(), localKey(), localStore(), readLocal(), readLocalPlayers(), scanRivals(), withElo(), writeLocal() (+4 more)

### Community 25 - "rivals-browser.test.tsx"
Cohesion: 0.14
Nodes (18): button(), cleanScan, click(), env, issueScan, OcrMode, openImport(), pasteScreenshot() (+10 more)

### Community 26 - "ocr.mjs"
Cohesion: 0.12
Nodes (10): child, OCR, probe, python, ROOT, TARGETS, VENV, clean() (+2 more)

### Community 27 - "db.ts"
Cohesion: 0.10
Nodes (27): AuthMode, asString(), backfill, backfillIdentities(), bootstrap(), Database, ensureColumns(), ensureGroupColumns() (+19 more)

### Community 28 - "Profile.tsx"
Cohesion: 0.16
Nodes (16): CHART, eloChart(), Link, percent(), PlayerLink(), PlayerProfile(), plural(), record() (+8 more)

### Community 29 - "Matches.tsx"
Cohesion: 0.14
Nodes (13): cloneTeams(), emptyTeams(), formatWhen(), Matches(), addRandom(), addTracked(), remove(), reset() (+5 more)

### Community 30 - "image.ts"
Cohesion: 0.10
Nodes (26): Bitmap, Box, decodeScreenshot(), DEFAULT_MAX_BYTES, DEFAULT_MAX_DIMENSION, DEFAULT_MIN_DIMENSION, JPEG_MAGIC, PNG_MAGIC (+18 more)

### Community 31 - "rivals.test.ts"
Cohesion: 0.15
Nodes (17): draftFromScan(), draftStatuses(), issueText(), rowCandidates(), swapTeams(), candidateOf(), foldConfusables(), levenshtein() (+9 more)

### Community 32 - "roles.ts"
Cohesion: 0.17
Nodes (15): byId, normalizeTags(), Role, ROLE_COUNT, ROLE_IDS, RoleCoverage, roleCoverage(), roleGapScore() (+7 more)

### Community 33 - "solve"
Cohesion: 0.11
Nodes (19): started, suite, tagged, time(), wall, byTightness(), indexPairRules(), now() (+11 more)

### Community 34 - "index.js"
Cohesion: 0.15
Nodes (19): accumulate(), deriveProfile(), emptyBaseline(), estimateRandomElo(), expectationsFromStrengths(), foldProfile(), foldProfileBaselines(), isPlacement() (+11 more)

### Community 35 - "remoteStore"
Cohesion: 0.29
Nodes (4): json(), remoteStore(), playerList(), request()

### Community 36 - "rivals-layout.test.ts"
Cohesion: 0.25
Nodes (5): DamageColumn, damageColumn(), Hsv, header, scoreboard()

### Community 37 - "sharing-browser.test.tsx"
Cohesion: 0.12
Nodes (12): happy-dom@^21.0.4, miniflare@5.20261110.0-beta, happy-dom, miniflare, currentUser, env, root, rootHost (+4 more)

### Community 38 - "History.tsx"
Cohesion: 0.12
Nodes (23): react, TEAM_COLORS, teamColor(), countRoles(), TeamColumn(), DropDock(), Props, formatWhen() (+15 more)

### Community 40 - "devDependencies"
Cohesion: 0.13
Nodes (15): devDependencies, @cloudflare/workers-types@^5.20261019.0, @types/bun@^1.3.0, @types/react@^19.2.0, @types/react-dom@^19.2.0, typescript@^5.9.0, vite@^8.3.0, @vitejs/plugin-react@^6.1.0 (+7 more)

### Community 41 - "localState.ts"
Cohesion: 0.27
Nodes (16): importLegacyRounds(), legacyTag(), read(), readCollapsed(), readGuestTags(), readLocalRounds(), readSitOuts(), removeLocalRound() (+8 more)

### Community 42 - "json"
Cohesion: 0.17
Nodes (4): api(), row(), api(), row()

### Community 43 - "server.py"
Cohesion: 0.13
Nodes (3): EngineUnavailable, create_server(), run()

### Community 44 - "balance.ts"
Cohesion: 0.13
Nodes (15): scope, pending, Arrangement, byRoleFirst(), Candidate, IndexedPair, movedPlayers(), selectDiverse() (+7 more)

### Community 45 - "normalizeBaseline"
Cohesion: 0.39
Nodes (8): normalizeBaseline(), count(), finite(), normalizeBaseline(), readMark(), readRival(), readTallies(), readTeammate()

### Community 46 - "profile.test.ts"
Cohesion: 0.16
Nodes (9): MatchPlayerResult, deriveProfile(), percent(), rank(), viewsFromOutcomes(), match(), profileOf(), Seat (+1 more)

### Community 47 - "scripts"
Cohesion: 0.15
Nodes (13): scripts, build, build:api, build:vercel, dev, ocr:captures, ocr:serve, ocr:test (+5 more)

### Community 48 - "refine_rows"
Cohesion: 0.22
Nodes (7): _cluster_centre(), _drop_clipped(), refine_rows(), Row, _row_pitch(), _text_clusters(), RowRefinementTests

### Community 49 - "groups.test.ts"
Cohesion: 0.15
Nodes (15): resolveGuest(), loadInvite(), hashInviteToken(), GUEST_COOKIE, guestCookie(), readGuestToken(), addTag(), app (+7 more)

### Community 50 - "types.ts"
Cohesion: 0.12
Nodes (18): Claim, ClaimPayload, ConnectDialog(), submit(), JoinSource(), problem(), RequestsDialog(), run() (+10 more)

### Community 51 - "Build.tsx"
Cohesion: 0.29
Nodes (7): Props, ResultStatus(), coverageText(), describeSolveResult(), SolvePresentation, SolveResult, renderResult()

### Community 52 - "registerGoogleRoutes"
Cohesion: 0.15
Nodes (17): allowRequest(), clearCookie(), clientKey(), cookie(), currentUser(), freebuffSignOut(), getAuth(), handler() (+9 more)

### Community 55 - "profiles.ts"
Cohesion: 0.38
Nodes (6): foldProfile(), PlayerProfileResponse, ProfileBaseline, foldProfileBaselines(), ProfilePlayerRow, readStats()

### Community 56 - "decode"
Cohesion: 0.16
Nodes (4): decode(), ImageError, sniff_type(), FailureTests

### Community 57 - "Matches.tsx"
Cohesion: 0.18
Nodes (13): RematchDraft, rematchDraft(), RematchPlayer, RematchTeam, MatchEventView, MAX_DAMAGE, MAX_K_FACTOR, MAX_MATCH_PLAYERS (+5 more)

### Community 58 - "customTeams.ts"
Cohesion: 0.28
Nodes (12): assignPlayer(), CustomArrangement, customArrangement(), emptyTeams(), reconcileTeams(), resizeTeams(), teamOfPlayer(), unassignPlayer() (+4 more)

### Community 59 - "libsql.test.ts"
Cohesion: 0.22
Nodes (6): app, call(), DATA_ROUTES, groupByEnv, groupFor(), groupPath()

### Community 60 - "compactLog"
Cohesion: 0.22
Nodes (14): compactLog(), countEvents(), eventFormula(), getKFactor(), getLegacyK(), loadEmailMap(), loadEvents(), loadPlayers() (+6 more)

### Community 61 - "vercel.json"
Cohesion: 0.20
Nodes (9): maxDuration, buildCommand, functions, api/index.js, headers, installCommand, outputDirectory, rewrites (+1 more)

### Community 64 - "LibsqlStatement"
Cohesion: 0.14
Nodes (6): connectDatabase(), createLibsqlDatabase(), databaseFromExecutor(), LibsqlDatabase, LibsqlStatement, readEnv()

### Community 66 - "Statement"
Cohesion: 0.13
Nodes (5): Executor, LibsqlDatabase, LibsqlStatement, toRecord(), Statement

### Community 68 - "serve-node.ts"
Cohesion: 0.24
Nodes (6): bunSqliteExecutor(), createBunSqliteDatabase(), app, env, server, databaseFromExecutor()

### Community 69 - "Build"
Cohesion: 0.25
Nodes (5): Build(), generate(), toleranceHint(), ensureWorker(), solveInWorker()

### Community 70 - "solver_truth.ts"
Cohesion: 0.40
Nodes (5): bruteMinSpread(), walk(), cases, Player, teamSizes()

### Community 72 - "App.tsx"
Cohesion: 0.13
Nodes (12): applyPatch(), initialJoinToken(), profilePath(), ProfileRoute, readProfileRoute(), roleName(), parseJoinToken(), readActiveGroupId() (+4 more)

### Community 74 - "appOrigin"
Cohesion: 0.25
Nodes (9): appOrigin(), authMode(), ensureSchema(), googleCredentials(), groupGuard(), isLocalPreview(), preflight(), roleFor() (+1 more)

### Community 75 - "vite.config.ts"
Cohesion: 0.39
Nodes (5): @cloudflare/vite-plugin@^1.64.0, @cloudflare/vite-plugin, vite, @vitejs/plugin-react, ocrAliases

### Community 76 - "auth.ts"
Cohesion: 0.14
Nodes (22): app, config, connectDatabase(), environment(), handler(), readEnv(), createLibsqlDatabase(), DEV_SECURITY_HEADERS (+14 more)

### Community 77 - "google.ts"
Cohesion: 0.07
Nodes (52): hono@^4.13.0, hono, appOrigin(), GoogleCredentials, ensureSchema(), defaultGoogleDeps, ExchangeInput, freebuffSignOut() (+44 more)

### Community 80 - "pairRules.ts"
Cohesion: 0.47
Nodes (4): PairRuleSync, syncPairRules(), PairRule, rules

## Knowledge Gaps
- **11 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `hono` connect `google.ts` to `index.js`, `package.json`, `app.ts`?**
  _High betweenness centrality (0.052) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `createApp()` (e.g. with `.batch()` and `.prepare()`) actually correct?**
  _`createApp()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `createApp` be split into smaller, more focused modules?**
  _Cohesion score 0.09420289855072464 - nodes in this community are weakly interconnected._
- **Why does `@freebuff/auth` connect `package.json` to `index.js`, `auth.ts`, `google.ts`?**
  _High betweenness centrality (0.029) - this node is a cross-community bridge._
- **Are the 16 inferred relationships involving `App()` (e.g. with `initialJoinToken()` and `readProfileRoute()`) actually correct?**
  _`App()` has 16 INFERRED edges - model-reasoned connections that need verification._
- **Should `captures.py` be split into smaller, more focused modules?**
  _Cohesion score 0.10128205128205128 - nodes in this community are weakly interconnected._
- **Why does `App()` connect `App` to `Build`, `History.tsx`, `Roster.tsx`, `App.tsx`, `localState.ts`, `sharing-browser.test.tsx`, `balance.ts`, `FullRoster.tsx`, `types.ts`, `connections-browser.test.tsx`, `bench.test.ts`, `problem`, `store.ts`, `rivals-browser.test.tsx`, `customTeams.ts`, `Profile.tsx`, `Matches.tsx`?**
  _High betweenness centrality (0.027) - this node is a cross-community bridge._