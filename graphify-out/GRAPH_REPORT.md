# Graph Report - teammaker  (2026-11-29)

## Corpus Check
- 135 files · ~175,512 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 5, .tar 2, .lock 1)

## Summary
- 1646 nodes · 3831 edges · 82 communities (70 shown, 12 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 122 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `e0dd5dc2`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- createApp
- groups.ts
- captures.py
- lab.ts
- rivals.ts
- Roster.tsx
- app.ts
- elo.ts
- layout.ts
- parse_row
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
- server.py
- problem
- app.test.ts
- store.ts
- rivals-browser.test.tsx
- ocr.mjs
- db.ts
- Profile.tsx
- Matches.tsx
- image.ts
- types.ts
- roles.ts
- solve
- index.js
- sharing-browser.test.tsx
- rivals-layout.test.ts
- reader.ts
- Build.tsx
- decode
- devDependencies
- localState.ts
- session.ts
- react
- balance.ts
- normalizeBaseline
- profile.test.ts
- scripts
- refine_rows
- groups.test.ts
- Requests.tsx
- Build.tsx
- registerGoogleRoutes
- _confirm_score
- Handler
- profiles.ts
- test_pipeline.py
- Props
- auth.test.ts
- libsql.test.ts
- compactLog
- vercel.json
- compactLog
- libsql.ts
- LibsqlStatement
- Props
- Statement
- Props
- serve-node.ts
- scenery_above_table
- balance.test.ts
- vercel.ts
- ServerTests
- appOrigin
- vite.config.ts
- auth.ts
- google.ts
- Props
- identity.ts
- pairRules.ts
- tightestReachable

## God Nodes (most connected - your core abstractions)
1. `createApp()` - 74 edges
2. `App()` - 73 edges
3. `createApp()` - 40 edges
4. `solve()` - 28 edges
5. `RivalsImport()` - 26 edges
6. `run()` - 23 edges
7. `Player` - 23 edges
8. `analyzeImage()` - 23 edges
9. `registerGoogleRoutes()` - 22 edges
10. `analyze()` - 20 edges

## Surprising Connections (you probably didn't know these)
- `mount()` --indirect_call--> `App()`  [INFERRED]
  tests/connections-browser.test.tsx → src/client/App.tsx
- `loadTags()` --indirect_call--> `mapTag()`  [INFERRED]
  api/index.js → src/worker/groups.ts
- `database()` --calls--> `ensureSchema()`  [EXTRACTED]
  tests/auth.test.ts → src/worker/db.ts
- `seedLog()` --calls--> `replay()`  [EXTRACTED]
  tests/app.test.ts → src/shared/elo.ts
- `seedLog()` --calls--> `skillFromElo()`  [EXTRACTED]
  tests/app.test.ts → src/shared/elo.ts

## Import Cycles
- None detected.

## Communities (82 total, 12 thin omitted)

### Community 0 - "createApp"
Cohesion: 0.09
Nodes (24): applyPlayerRequest(), countOwnedGroups(), createApp(), createGroup(), ensureGroupForUser(), filePlayerRequest(), findEvent(), guestCookie() (+16 more)

### Community 1 - "groups.ts"
Cohesion: 0.10
Nodes (21): GroupMember, base64url(), countOwnedGroups(), GroupRow, isGroupRole(), listGroups(), loadTags(), mapTag() (+13 more)

### Community 2 - "captures.py"
Cohesion: 0.06
Nodes (24): api(), row(), api(), row(), _actual_winner(), apply_transform(), Capture, _capture_names() (+16 more)

### Community 3 - "lab.ts"
Cohesion: 0.23
Nodes (11): baseName(), Capture, Counts, lines, log(), NAMES, record(), run() (+3 more)

### Community 4 - "rivals.ts"
Cohesion: 0.05
Nodes (66): percent(), Props, RivalsImport(), acceptFile(), cancelScan(), chooseFile(), clearPreview(), reset() (+58 more)

### Community 5 - "Roster.tsx"
Cohesion: 0.09
Nodes (19): Props, RolePicker(), parseNames(), Roster(), addBulk(), commitDetails(), commitElo(), editorKeyDown() (+11 more)

### Community 6 - "app.ts"
Cohesion: 0.09
Nodes (53): cleanText(), AppliedRequest, applyPlayerRequest(), BaseRow, Claim, ClaimDraft, countEvents(), createApp() (+45 more)

### Community 7 - "elo.ts"
Cohesion: 0.07
Nodes (44): args, db, proposedK, AdjustEventView, AdjustInput, AdjustOutcome, clampElo(), DEFAULT_K_FACTOR (+36 more)

### Community 8 - "layout.ts"
Cohesion: 0.09
Nodes (37): analyze(), bandBox(), bands(), centreY(), classify(), cluster(), clusterCentre(), colorRuns() (+29 more)

### Community 9 - "parse_row"
Cohesion: 0.31
Nodes (5): DamageColumn, _join(), parse_row(), RowText, DisplayNameTests

### Community 10 - "pipeline.py"
Cohesion: 0.13
Nodes (15): crop(), damage_column(), ScoreRead, analyze_image(), _centre_y(), _issue(), _offset(), _read_score() (+7 more)

### Community 11 - "server.py"
Cohesion: 0.09
Nodes (9): _bbox(), _clamp(), EngineUnavailable, _from_ocr(), _from_predict(), PaddleTextReader, TextReader, run() (+1 more)

### Community 12 - "App"
Cohesion: 0.15
Nodes (14): api(), App(), addTag(), createGroupAction(), deleteGroupAction(), deleteTag(), finishJoin(), renameTag() (+6 more)

### Community 13 - "FullRoster.tsx"
Cohesion: 0.11
Nodes (21): FullRoster(), dropOn(), moveBy(), moveOnto(), Props, sortLabel, DEFAULT_VIEW, FIELD_LABELS (+13 more)

### Community 14 - "pipeline.ts"
Cohesion: 0.13
Nodes (25): cropBitmap(), upscaleBitmap(), Row, sameScoreBox(), scoreRegions(), TeamColor, toHsv(), analyzeImage() (+17 more)

### Community 15 - "test_pipeline.py"
Cohesion: 0.13
Nodes (6): DocumentTests, ExtractionTests, MultiPlayerTests, row_by_name(), run(), ScoreTests

### Community 16 - "compilerOptions"
Cohesion: 0.08
Nodes (21): compilerOptions, types, extends, include, compilerOptions, jsx, lib, module (+13 more)

### Community 17 - "layout.py"
Cohesion: 0.11
Nodes (20): analyze(), _band_box(), _bands(), _classify(), _clean_number(), _cluster(), _color_runs(), _column_spans() (+12 more)

### Community 18 - "package.json"
Cohesion: 0.11
Nodes (21): dependencies, @freebuff/auth@0.1.0, @hono/node-server@^2.1.11, jose@^6.2.17, @libsql/client@^0.18.0, onnxruntime-web@^1.31.1, @paddleocr/paddleocr-js@^0.4.2, react@^19.2.0 (+13 more)

### Community 19 - "profile.ts"
Cohesion: 0.13
Nodes (16): RatingOutcome, accumulate(), Accumulated, copyBaseline(), emptyBaseline(), findPlayer(), PlayerProfile, ProfileCoverage (+8 more)

### Community 20 - "connections-browser.test.tsx"
Cohesion: 0.08
Nodes (35): api(), apiJoin(), approveRequest(), asUser(), bodyText(), ButtonLike, calls, choose() (+27 more)

### Community 22 - "problem"
Cohesion: 0.14
Nodes (26): api(), GroupSettingsDialog(), remove(), save(), JoinPanel(), accept(), continueAsGuest(), json() (+18 more)

### Community 23 - "app.test.ts"
Cohesion: 0.11
Nodes (22): MatchRoster, RATING_FORMULA, app, Breakdown, call(), DATA_ROUTES, groupFor(), groupIds (+14 more)

### Community 24 - "store.ts"
Cohesion: 0.12
Nodes (16): cleanTags(), createGuestStore(), createStore(), json(), localKey(), localStore(), readLocal(), readLocalPlayers() (+8 more)

### Community 25 - "rivals-browser.test.tsx"
Cohesion: 0.14
Nodes (18): button(), cleanScan, click(), env, issueScan, OcrMode, openImport(), pasteScreenshot() (+10 more)

### Community 26 - "ocr.mjs"
Cohesion: 0.12
Nodes (10): child, OCR, probe, python, ROOT, TARGETS, VENV, clean() (+2 more)

### Community 27 - "db.ts"
Cohesion: 0.10
Nodes (32): hono@^4.13.0, hono, skillFromElo(), normalizeTags(), appOrigin(), asString(), backfill, backfillIdentities() (+24 more)

### Community 28 - "Profile.tsx"
Cohesion: 0.16
Nodes (16): CHART, eloChart(), Link, percent(), PlayerLink(), PlayerProfile(), plural(), record() (+8 more)

### Community 29 - "Matches.tsx"
Cohesion: 0.14
Nodes (13): cloneTeams(), emptyTeams(), formatWhen(), Matches(), addRandom(), addTracked(), remove(), reset() (+5 more)

### Community 30 - "image.ts"
Cohesion: 0.16
Nodes (15): Box, decodeScreenshot(), DEFAULT_MAX_BYTES, DEFAULT_MAX_DIMENSION, DEFAULT_MIN_DIMENSION, JPEG_MAGIC, PNG_MAGIC, ScanFailure (+7 more)

### Community 31 - "types.ts"
Cohesion: 0.11
Nodes (22): RematchDraft, rematchDraft(), RematchPlayer, RematchTeam, BenchCounts, matchSitOutCounts(), savedRoundSitOutCounts(), sitOutCounts() (+14 more)

### Community 32 - "roles.ts"
Cohesion: 0.16
Nodes (15): byId, Role, ROLE_COUNT, ROLE_IDS, RoleCoverage, roleCoverage(), roleGapScore(), roleLabel() (+7 more)

### Community 33 - "solve"
Cohesion: 0.13
Nodes (19): started, suite, tagged, time(), wall, byRoleFirst(), byTightness(), indexPairRules() (+11 more)

### Community 34 - "index.js"
Cohesion: 0.15
Nodes (19): accumulate(), deriveProfile(), emptyBaseline(), estimateRandomElo(), expectationsFromStrengths(), foldProfile(), foldProfileBaselines(), isPlacement() (+11 more)

### Community 35 - "sharing-browser.test.tsx"
Cohesion: 0.12
Nodes (12): happy-dom@^21.0.4, miniflare@5.20261110.0-beta, happy-dom, miniflare, currentUser, env, root, rootHost (+4 more)

### Community 36 - "rivals-layout.test.ts"
Cohesion: 0.13
Nodes (12): cleanNumber(), DamageColumn, damageColumn(), digits(), handleTail(), Hsv, join(), parseRow() (+4 more)

### Community 37 - "reader.ts"
Cohesion: 0.18
Nodes (11): Bitmap, toImageData(), TextLine, TextReader, bbox(), BrowserTextReader, clamp(), DEFAULT_MODELS (+3 more)

### Community 38 - "Build.tsx"
Cohesion: 0.11
Nodes (26): TEAM_COLORS, teamColor(), Build(), countRoles(), TeamColumn(), toleranceHint(), formatWhen(), History() (+18 more)

### Community 39 - "decode"
Cohesion: 0.14
Nodes (4): decode(), ImageError, sniff_type(), FailureTests

### Community 40 - "devDependencies"
Cohesion: 0.13
Nodes (15): devDependencies, @cloudflare/workers-types@^5.20261019.0, @types/bun@^1.3.0, @types/react@^19.2.0, @types/react-dom@^19.2.0, typescript@^5.9.0, vite@^8.3.0, @vitejs/plugin-react@^6.1.0 (+7 more)

### Community 41 - "localState.ts"
Cohesion: 0.16
Nodes (23): applyPatch(), initialJoinToken(), profilePath(), ProfileRoute, readProfileRoute(), roleName(), parseJoinToken(), importLegacyRounds() (+15 more)

### Community 42 - "session.ts"
Cohesion: 0.20
Nodes (15): base64url(), CookieOptions, decoder, encoder, fromBase64url(), hmacKey(), open(), randomToken() (+7 more)

### Community 43 - "react"
Cohesion: 0.19
Nodes (10): react, DropDock(), Props, DragState, DropTarget, sameTarget(), targetAt(), usePlayerDrag() (+2 more)

### Community 44 - "balance.ts"
Cohesion: 0.18
Nodes (13): generate(), scope, ensureWorker(), pending, solveInWorker(), Candidate, IndexedPair, movedPlayers() (+5 more)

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
Cohesion: 0.17
Nodes (12): Claim, ClaimPayload, ConnectDialog(), submit(), JoinSource(), PlayerClaimForm(), problem(), RequestsDialog() (+4 more)

### Community 51 - "Build.tsx"
Cohesion: 0.29
Nodes (7): Props, ResultStatus(), coverageText(), describeSolveResult(), SolvePresentation, SolveResult, renderResult()

### Community 52 - "registerGoogleRoutes"
Cohesion: 0.15
Nodes (17): allowRequest(), clearCookie(), clientKey(), cookie(), currentUser(), freebuffSignOut(), getAuth(), handler() (+9 more)

### Community 55 - "profiles.ts"
Cohesion: 0.36
Nodes (7): foldProfile(), PlayerProfileResponse, ProfileBaseline, foldProfileBaselines(), loadProfileBaseline(), ProfilePlayerRow, readStats()

### Community 56 - "test_pipeline.py"
Cohesion: 0.16
Nodes (7): read_score_number(), TextLine, build(), FakeReader, _font(), _frac(), ScoreNumeralTests

### Community 58 - "auth.test.ts"
Cohesion: 0.20
Nodes (9): AuthMode, GoogleProfile, issueSession(), refreshSession(), SESSION_COOKIE, database(), envWith(), runtime (+1 more)

### Community 59 - "libsql.test.ts"
Cohesion: 0.22
Nodes (6): app, call(), DATA_ROUTES, groupByEnv, groupFor(), groupPath()

### Community 60 - "compactLog"
Cohesion: 0.22
Nodes (14): compactLog(), countEvents(), eventFormula(), getKFactor(), getLegacyK(), loadEmailMap(), loadEvents(), loadPlayers() (+6 more)

### Community 61 - "vercel.json"
Cohesion: 0.20
Nodes (9): maxDuration, buildCommand, functions, api/index.js, headers, installCommand, outputDirectory, rewrites (+1 more)

### Community 62 - "compactLog"
Cohesion: 0.42
Nodes (10): eventFormula(), isKFactor(), replay(), viewsFromOutcomes(), compactLog(), getKFactor(), getLegacyK(), loadEvents() (+2 more)

### Community 64 - "LibsqlStatement"
Cohesion: 0.14
Nodes (6): connectDatabase(), createLibsqlDatabase(), databaseFromExecutor(), LibsqlDatabase, LibsqlStatement, readEnv()

### Community 66 - "Statement"
Cohesion: 0.13
Nodes (5): Executor, LibsqlDatabase, LibsqlStatement, toRecord(), Statement

### Community 68 - "serve-node.ts"
Cohesion: 0.24
Nodes (6): bunSqliteExecutor(), createBunSqliteDatabase(), app, env, server, databaseFromExecutor()

### Community 70 - "balance.test.ts"
Cohesion: 0.17
Nodes (8): bruteMinSpread(), walk(), cases, Player, Arrangement, SolverPlayer, suggestSitOuts(), teamSizes()

### Community 72 - "vercel.ts"
Cohesion: 0.39
Nodes (7): app, config, connectDatabase(), environment(), handler(), readEnv(), createLibsqlDatabase()

### Community 74 - "appOrigin"
Cohesion: 0.25
Nodes (9): appOrigin(), authMode(), ensureSchema(), googleCredentials(), groupGuard(), isLocalPreview(), preflight(), roleFor() (+1 more)

### Community 75 - "vite.config.ts"
Cohesion: 0.39
Nodes (5): @cloudflare/vite-plugin@^1.64.0, @cloudflare/vite-plugin, vite, @vitejs/plugin-react, ocrAliases

### Community 76 - "auth.ts"
Cohesion: 0.17
Nodes (16): DEV_SECURITY_HEADERS, SECURITY_HEADERS, authMode(), currentUser(), Env, getAuth(), GoogleCredentials, googleCredentials() (+8 more)

### Community 77 - "google.ts"
Cohesion: 0.14
Nodes (21): defaultGoogleDeps, ExchangeInput, freebuffSignOut(), GoogleDeps, Handshake, handshakeCookie(), JWKS, redirectUri() (+13 more)

### Community 79 - "identity.ts"
Cohesion: 0.43
Nodes (6): clean(), IdentityUser, linkableAccount(), NEW_ACCOUNT_PREFIX, resolveIdentity(), upsertUser()

### Community 80 - "pairRules.ts"
Cohesion: 0.47
Nodes (4): PairRuleSync, syncPairRules(), PairRule, rules

## Knowledge Gaps
- **12 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `hono` connect `db.ts` to `index.js`, `package.json`, `google.ts`, `app.ts`?**
  _High betweenness centrality (0.050) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `createApp()` (e.g. with `.batch()` and `.prepare()`) actually correct?**
  _`createApp()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `createApp` be split into smaller, more focused modules?**
  _Cohesion score 0.09420289855072464 - nodes in this community are weakly interconnected._
- **Why does `react` connect `react` to `rivals.ts`, `Roster.tsx`, `Build.tsx`, `localState.ts`, `FullRoster.tsx`, `package.json`, `Requests.tsx`, `Build.tsx`, `problem`, `Profile.tsx`, `types.ts`?**
  _High betweenness centrality (0.037) - this node is a cross-community bridge._
- **Are the 16 inferred relationships involving `App()` (e.g. with `initialJoinToken()` and `readProfileRoute()`) actually correct?**
  _`App()` has 16 INFERRED edges - model-reasoned connections that need verification._
- **Should `groups.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.1038961038961039 - nodes in this community are weakly interconnected._
- **Why does `scripts` connect `scripts` to `package.json`?**
  _High betweenness centrality (0.029) - this node is a cross-community bridge._