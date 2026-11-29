# Graph Report - teammaker  (2026-11-29)

## Corpus Check
- 134 files · ~173,196 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 5, .tar 2, .lock 1)

## Summary
- 1629 nodes · 3810 edges · 75 communities (67 shown, 8 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 128 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `bdc2b257`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- createApp
- guard.ts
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
- package.json
- problem
- app.test.ts
- store.ts
- rivals-browser.test.tsx
- ocr.mjs
- db.ts
- Profile.tsx
- Matches.tsx
- image.ts
- preview-replay.ts
- roles.ts
- solve
- index.js
- remoteStore
- rivals-layout.test.ts
- TagsDialog
- History.tsx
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
- registerGoogleRoutes
- _confirm_score
- Handler
- profiles.ts
- test_pipeline.py
- customTeams.ts
- libsql.test.ts
- compactLog
- vercel.json
- libsql.ts
- LibsqlStatement
- Props
- Statement
- Props
- serve-node.ts
- Build
- balance.test.ts
- App.tsx
- ServerTests
- appOrigin
- vite.config.ts
- auth.ts
- google.ts
- Props

## God Nodes (most connected - your core abstractions)
1. `createApp()` - 74 edges
2. `App()` - 73 edges
3. `createApp()` - 40 edges
4. `solve()` - 28 edges
5. `RivalsImport()` - 26 edges
6. `Player` - 23 edges
7. `analyzeImage()` - 23 edges
8. `run()` - 23 edges
9. `registerGoogleRoutes()` - 22 edges
10. `Matches()` - 20 edges

## Surprising Connections (you probably didn't know these)
- `loadTags()` --indirect_call--> `mapTag()`  [INFERRED]
  api/index.js → src/worker/groups.ts
- `mount()` --indirect_call--> `App()`  [INFERRED]
  tests/connections-browser.test.tsx → src/client/App.tsx
- `sessionFor()` --calls--> `issueSession()`  [EXTRACTED]
  tests/auth.test.ts → src/worker/session.ts
- `normalizeBaseline()` --indirect_call--> `readRival()`  [INFERRED]
  api/index.js → src/shared/profile.ts
- `normalizeBaseline()` --indirect_call--> `readTeammate()`  [INFERRED]
  api/index.js → src/shared/profile.ts

## Import Cycles
- None detected.

## Communities (75 total, 8 thin omitted)

### Community 0 - "createApp"
Cohesion: 0.09
Nodes (24): applyPlayerRequest(), countOwnedGroups(), createApp(), createGroup(), ensureGroupForUser(), filePlayerRequest(), findEvent(), guestCookie() (+16 more)

### Community 1 - "guard.ts"
Cohesion: 0.29
Nodes (11): hono, appOrigin(), ensureSchema(), roleFor(), AppContext, Authenticate, groupGuard(), GuestResolver (+3 more)

### Community 2 - "captures.py"
Cohesion: 0.09
Nodes (19): _actual_winner(), apply_transform(), Capture, _capture_names(), CaptureReport, _expected_team(), format_capture(), format_summary() (+11 more)

### Community 3 - "lab.ts"
Cohesion: 0.23
Nodes (11): baseName(), Capture, Counts, lines, log(), NAMES, record(), run() (+3 more)

### Community 4 - "rivals.ts"
Cohesion: 0.06
Nodes (64): percent(), Props, RivalsImport(), acceptFile(), cancelScan(), chooseFile(), clearPreview(), reset() (+56 more)

### Community 5 - "Roster.tsx"
Cohesion: 0.06
Nodes (19): Props, RolePicker(), parseNames(), Props, Roster(), addBulk(), commitDetails(), commitElo() (+11 more)

### Community 6 - "app.ts"
Cohesion: 0.06
Nodes (89): eventFormula(), isKFactor(), priorMatchCounts(), replay(), usesProvisionalK(), viewsFromOutcomes(), ROLE_IDS, cleanText() (+81 more)

### Community 7 - "elo.ts"
Cohesion: 0.09
Nodes (31): AdjustEventView, AdjustInput, AdjustOutcome, ELO_MAX, ELO_MIN, ELO_PER_SKILL, EloRosterPlayer, estimateRandomElo() (+23 more)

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

### Community 17 - "layout.py"
Cohesion: 0.09
Nodes (26): crop(), decode(), sniff_type(), analyze(), _band_box(), _bands(), _classify(), _color_runs() (+18 more)

### Community 18 - "package.json"
Cohesion: 0.13
Nodes (15): dependencies, @freebuff/auth@0.1.0, hono@^4.13.0, @hono/node-server@^2.1.11, @libsql/client@^0.18.0, onnxruntime-web@^1.31.1, @paddleocr/paddleocr-js@^0.4.2, react@^19.2.0 (+7 more)

### Community 19 - "profile.ts"
Cohesion: 0.13
Nodes (16): RatingOutcome, accumulate(), Accumulated, copyBaseline(), emptyBaseline(), findPlayer(), PlayerProfile, ProfileCoverage (+8 more)

### Community 20 - "connections-browser.test.tsx"
Cohesion: 0.08
Nodes (35): api(), apiJoin(), approveRequest(), asUser(), bodyText(), ButtonLike, calls, choose() (+27 more)

### Community 21 - "package.json"
Cohesion: 0.18
Nodes (10): jose@^6.2.17, @cloudflare/workers-types@^5.20261019.0, @types/bun@^1.3.0, name, private, type, version, @cloudflare/workers-types (+2 more)

### Community 22 - "problem"
Cohesion: 0.23
Nodes (15): api(), GroupSettingsDialog(), remove(), save(), accept(), json(), NewGroupDialog(), submit() (+7 more)

### Community 23 - "app.test.ts"
Cohesion: 0.11
Nodes (22): MatchRoster, RATING_FORMULA, app, Breakdown, call(), DATA_ROUTES, groupFor(), groupIds (+14 more)

### Community 24 - "store.ts"
Cohesion: 0.21
Nodes (15): cleanTags(), createStore(), localKey(), localStore(), readLocal(), readLocalPlayers(), scanRivals(), withElo() (+7 more)

### Community 25 - "rivals-browser.test.tsx"
Cohesion: 0.07
Nodes (26): button(), cleanScan, click(), env, issueScan, OcrMode, openImport(), pasteScreenshot() (+18 more)

### Community 26 - "ocr.mjs"
Cohesion: 0.12
Nodes (10): child, OCR, probe, python, ROOT, TARGETS, VENV, clean() (+2 more)

### Community 27 - "db.ts"
Cohesion: 0.09
Nodes (29): normalizeTags(), AuthMode, asString(), backfill, backfillIdentities(), bootstrap(), Database, ensureColumns() (+21 more)

### Community 28 - "Profile.tsx"
Cohesion: 0.16
Nodes (16): CHART, eloChart(), Link, percent(), PlayerLink(), PlayerProfile(), plural(), record() (+8 more)

### Community 29 - "Matches.tsx"
Cohesion: 0.09
Nodes (25): cloneTeams(), emptyTeams(), formatWhen(), Matches(), addRandom(), addTracked(), remove(), reset() (+17 more)

### Community 30 - "image.ts"
Cohesion: 0.10
Nodes (26): Bitmap, Box, decodeScreenshot(), DEFAULT_MAX_BYTES, DEFAULT_MAX_DIMENSION, DEFAULT_MIN_DIMENSION, JPEG_MAGIC, PNG_MAGIC (+18 more)

### Community 31 - "preview-replay.ts"
Cohesion: 0.33
Nodes (4): args, db, proposedK, MatchInput

### Community 32 - "roles.ts"
Cohesion: 0.16
Nodes (14): byId, Role, ROLE_COUNT, RoleCoverage, roleCoverage(), roleGapScore(), roleLabel(), roleMask() (+6 more)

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

### Community 37 - "TagsDialog"
Cohesion: 0.67
Nodes (4): TagsDialog(), draftFor(), run(), update()

### Community 38 - "History.tsx"
Cohesion: 0.12
Nodes (22): react, TEAM_COLORS, teamColor(), countRoles(), TeamColumn(), DropDock(), Props, formatWhen() (+14 more)

### Community 40 - "devDependencies"
Cohesion: 0.14
Nodes (14): devDependencies, happy-dom@^21.0.4, miniflare@5.20261110.0-beta, @types/react@^19.2.0, @types/react-dom@^19.2.0, typescript@^5.9.0, vite@^8.3.0, @vitejs/plugin-react@^6.1.0 (+6 more)

### Community 41 - "localState.ts"
Cohesion: 0.32
Nodes (14): importLegacyRounds(), legacyTag(), read(), readCollapsed(), readGuestTags(), readLocalRounds(), readSitOuts(), removeLocalRound() (+6 more)

### Community 42 - "json"
Cohesion: 0.17
Nodes (4): api(), row(), api(), row()

### Community 44 - "balance.ts"
Cohesion: 0.14
Nodes (17): PairRuleSync, syncPairRules(), scope, pending, byRoleFirst(), Candidate, IndexedPair, movedPlayers() (+9 more)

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
Cohesion: 0.10
Nodes (26): JoinPanel(), continueAsGuest(), roleLabel(), Claim, ClaimPayload, ConnectDialog(), submit(), JoinSource() (+18 more)

### Community 51 - "Build.tsx"
Cohesion: 0.27
Nodes (7): Props, ResultStatus(), coverageText(), describeSolveResult(), SolvePresentation, SolverPlayer, renderResult()

### Community 52 - "registerGoogleRoutes"
Cohesion: 0.15
Nodes (17): allowRequest(), clearCookie(), clientKey(), cookie(), currentUser(), freebuffSignOut(), getAuth(), handler() (+9 more)

### Community 55 - "profiles.ts"
Cohesion: 0.31
Nodes (9): foldProfile(), PlayerProfileResponse, ProfileBaseline, parseTags(), foldProfileBaselines(), loadPlayerProfile(), loadProfileBaseline(), ProfilePlayerRow (+1 more)

### Community 56 - "test_pipeline.py"
Cohesion: 0.10
Nodes (7): ScoreboardError, scan_image(), build(), FakeReader, _font(), _frac(), FailureTests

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

### Community 70 - "balance.test.ts"
Cohesion: 0.18
Nodes (7): bruteMinSpread(), walk(), cases, Player, Arrangement, suggestSitOuts(), teamSizes()

### Community 72 - "App.tsx"
Cohesion: 0.14
Nodes (11): applyPatch(), initialJoinToken(), profilePath(), ProfileRoute, readProfileRoute(), roleName(), parseJoinToken(), readActiveGroupId() (+3 more)

### Community 74 - "appOrigin"
Cohesion: 0.25
Nodes (9): appOrigin(), authMode(), ensureSchema(), googleCredentials(), groupGuard(), isLocalPreview(), preflight(), roleFor() (+1 more)

### Community 75 - "vite.config.ts"
Cohesion: 0.39
Nodes (5): @cloudflare/vite-plugin@^1.64.0, @cloudflare/vite-plugin, vite, @vitejs/plugin-react, ocrAliases

### Community 76 - "auth.ts"
Cohesion: 0.12
Nodes (24): @freebuff/auth, miniflare, app, config, connectDatabase(), environment(), handler(), readEnv() (+16 more)

### Community 77 - "google.ts"
Cohesion: 0.10
Nodes (38): ExchangeInput, freebuffSignOut(), GoogleDeps, Handshake, handshakeCookie(), JWKS, redirectUri(), registerGoogleRoutes() (+30 more)

## Knowledge Gaps
- **8 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `hono` connect `guard.ts` to `index.js`, `app.ts`, `google.ts`, `package.json`, `package.json`?**
  _High betweenness centrality (0.062) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `createApp()` (e.g. with `.batch()` and `.prepare()`) actually correct?**
  _`createApp()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `createApp` be split into smaller, more focused modules?**
  _Cohesion score 0.09420289855072464 - nodes in this community are weakly interconnected._
- **Why does `react` connect `History.tsx` to `rivals.ts`, `Roster.tsx`, `App.tsx`, `FullRoster.tsx`, `package.json`, `types.ts`, `Build.tsx`, `package.json`, `Profile.tsx`, `Matches.tsx`?**
  _High betweenness centrality (0.032) - this node is a cross-community bridge._
- **Are the 16 inferred relationships involving `App()` (e.g. with `initialJoinToken()` and `readProfileRoute()`) actually correct?**
  _`App()` has 16 INFERRED edges - model-reasoned connections that need verification._
- **Should `captures.py` be split into smaller, more focused modules?**
  _Cohesion score 0.08603145235892692 - nodes in this community are weakly interconnected._
- **Why does `RivalsImport()` connect `rivals.ts` to `Matches.tsx`?**
  _High betweenness centrality (0.029) - this node is a cross-community bridge._