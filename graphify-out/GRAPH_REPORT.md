# Graph Report - teammaker  (2026-11-30)

## Corpus Check
- 141 files · ~190,788 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 5, .tar 2, .lock 1)

## Summary
- 1929 nodes · 4299 edges · 99 communities (91 shown, 8 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 185 edges (avg confidence: 0.89)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `d86cc3d7`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- createApp
- Bound the match-log payload
- captures.py
- lab.ts
- rivals.ts
- Roster.tsx
- app.ts
- elo.ts
- layout.ts
- Real RIVALS captures
- pipeline.py
- session.ts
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
- rivalsImport.ts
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
- test_pipeline.py
- devDependencies
- localState.ts
- Me.tsx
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
- decode
- RivalsImport
- Props
- auth.test.ts
- libsql.test.ts
- compactLog
- vercel.json
- compactLog
- libsql.ts
- LibsqlStatement
- rivals.test.ts
- Statement
- Props
- serve-node.ts
- scenery_above_table
- package.json
- profiles.ts
- loadTags
- A failed live reload is reported as an update and never retried
- vite.config.ts
- auth.ts
- google.ts
- vercel.ts
- identity.ts
- pairRules.ts
- bench.test.ts
- Build.tsx
- A squash can delete almost the whole match log
- auth.test.ts
- Improvements — Teammaker — 2026-11-29
- Improvements — Teammaker — 2026-11-27
- Reconcile the README with the current tree
- Preserve places when editing a placement event
- Adjustments bypass the 1000-event cap
- pairRules.ts
- Stop recomputing every player's history
- Props
- profile.ts
- Repository guidance
- Database
- _confirm_score
- balance.ts

## God Nodes (most connected - your core abstractions)
1. `createApp()` - 80 edges
2. `App()` - 76 edges
3. `createApp()` - 45 edges
4. `solve()` - 28 edges
5. `registerGoogleRoutes()` - 27 edges
6. `RivalsImport()` - 26 edges
7. `Player` - 24 edges
8. `run()` - 23 edges
9. `Build()` - 23 edges
10. `analyzeImage()` - 23 edges

## Surprising Connections (you probably didn't know these)
- `Evidence` --references--> `loadWorkspace()`  [INFERRED]
  docs/improvements/2026-11-29/plans/02-live-reload-retry.md → src/client/App.tsx
- `Guest mode vs shared` --references--> `Store`  [INFERRED]
  README.md → src/client/store.ts
- `Considered and rejected` --references--> `scanRivals()`  [INFERRED]
  docs/improvements/2026-11-27/findings.md → src/client/store.ts
- `Evidence` --references--> `sitOutCounts()`  [INFERRED]
  docs/improvements/2026-11-27/plans/03-match-log-payload.md → src/shared/bench.ts
- `Phase 2 — window the detail and move the aggregate to the server` --references--> `sitOutCounts()`  [INFERRED]
  docs/improvements/2026-11-27/plans/03-match-log-payload.md → src/shared/bench.ts

## Import Cycles
- None detected.

## Communities (99 total, 8 thin omitted)

### Community 0 - "createApp"
Cohesion: 0.10
Nodes (25): applyPlayerRequest(), appOrigin(), authMode(), countOwnedGroups(), createApp(), createGroup(), ensureGroupForUser(), ensureSchema() (+17 more)

### Community 1 - "Bound the match-log payload"
Cohesion: 0.17
Nodes (12): Approach, Bound the match-log payload, Desired behaviour, Evidence, Open questions, Out of scope, Phase 1 — stop refetching the whole log for one adjustment, Phase 2 — window the detail and move the aggregate to the server (+4 more)

### Community 2 - "captures.py"
Cohesion: 0.09
Nodes (20): _actual_winner(), apply_transform(), Capture, _capture_names(), CaptureReport, _expected_team(), format_capture(), format_summary() (+12 more)

### Community 3 - "lab.ts"
Cohesion: 0.23
Nodes (11): baseName(), Capture, Counts, lines, log(), NAMES, record(), run() (+3 more)

### Community 4 - "rivals.ts"
Cohesion: 0.11
Nodes (23): draftStatuses(), rowCandidates(), candidateOf(), foldConfusables(), levenshtein(), matchRoster(), normalizeUsername(), RIVALS_DEFAULT_LABEL (+15 more)

### Community 5 - "Roster.tsx"
Cohesion: 0.14
Nodes (9): parseNames(), Roster(), addBulk(), commitDetails(), commitElo(), editorKeyDown(), LEVELS, Props (+1 more)

### Community 6 - "app.ts"
Cohesion: 0.13
Nodes (29): Findings, Approach, applyPlayerRequest(), countEvents(), createApp(), resolveGuest(), filePlayerRequest(), findEvent() (+21 more)

### Community 7 - "elo.ts"
Cohesion: 0.08
Nodes (44): Approach, AdjustEventView, AdjustInput, AdjustOutcome, clampElo(), ELO_MAX, ELO_MIN, ELO_PER_SKILL (+36 more)

### Community 8 - "layout.ts"
Cohesion: 0.09
Nodes (37): analyze(), bandBox(), bands(), centreY(), classify(), cluster(), clusterCentre(), colorRuns() (+29 more)

### Community 9 - "Real RIVALS captures"
Cohesion: 0.40
Nodes (4): Reading a failure, Real RIVALS captures, Running it, The sidecar

### Community 10 - "pipeline.py"
Cohesion: 0.09
Nodes (18): crop(), damage_column(), _same_score_box(), score_regions(), ScoreRead, analyze_image(), _centre_y(), _issue() (+10 more)

### Community 11 - "session.ts"
Cohesion: 0.12
Nodes (24): AccountsClaims, base64url(), CookieOptions, decoder, encoder, fromBase64url(), hmacKey(), issueSession() (+16 more)

### Community 12 - "App"
Cohesion: 0.10
Nodes (22): Approach, api(), App(), addTag(), createGroupAction(), deleteGroupAction(), deleteTag(), finishJoin() (+14 more)

### Community 13 - "FullRoster.tsx"
Cohesion: 0.11
Nodes (21): FullRoster(), dropOn(), moveBy(), moveOnto(), Props, sortLabel, DEFAULT_VIEW, FIELD_LABELS (+13 more)

### Community 14 - "pipeline.ts"
Cohesion: 0.13
Nodes (25): cropBitmap(), upscaleBitmap(), Row, sameScoreBox(), scoreRegions(), TeamColor, toHsv(), analyzeImage() (+17 more)

### Community 15 - "test_pipeline.py"
Cohesion: 0.10
Nodes (7): DocumentTests, ExtractionTests, MultiPlayerTests, row_by_name(), run(), ScoreTests, ServerTests

### Community 16 - "compilerOptions"
Cohesion: 0.08
Nodes (21): compilerOptions, types, extends, include, compilerOptions, jsx, lib, module (+13 more)

### Community 17 - "layout.py"
Cohesion: 0.12
Nodes (17): analyze(), _band_box(), _bands(), _classify(), _cluster(), _color_runs(), _column_spans(), Layout (+9 more)

### Community 18 - "package.json"
Cohesion: 0.13
Nodes (15): dependencies, @freebuff/auth@0.1.0, hono@^4.13.0, @hono/node-server@^2.1.11, @libsql/client@^0.18.0, onnxruntime-web@^1.31.1, @paddleocr/paddleocr-js@^0.4.2, react@^19.2.0 (+7 more)

### Community 19 - "profile.ts"
Cohesion: 0.17
Nodes (4): api(), row(), api(), row()

### Community 20 - "connections-browser.test.tsx"
Cohesion: 0.08
Nodes (36): Changes, api(), apiJoin(), approveRequest(), asUser(), bodyText(), ButtonLike, calls (+28 more)

### Community 21 - "server.py"
Cohesion: 0.07
Nodes (9): _bbox(), _clamp(), EngineUnavailable, _from_ocr(), _from_predict(), PaddleTextReader, TextReader, create_server() (+1 more)

### Community 22 - "problem"
Cohesion: 0.18
Nodes (20): api(), GroupSettingsDialog(), remove(), save(), JoinPanel(), accept(), continueAsGuest(), json() (+12 more)

### Community 23 - "app.test.ts"
Cohesion: 0.11
Nodes (22): MatchRoster, RATING_FORMULA, app, Breakdown, call(), DATA_ROUTES, groupFor(), groupIds (+14 more)

### Community 24 - "store.ts"
Cohesion: 0.07
Nodes (34): Approach, Changes, Desired behaviour, Evidence, Guest mode never loads the workspace, Open questions, Out of scope, Problem (+26 more)

### Community 25 - "rivals-browser.test.tsx"
Cohesion: 0.14
Nodes (18): button(), cleanScan, click(), env, issueScan, OcrMode, openImport(), pasteScreenshot() (+10 more)

### Community 26 - "ocr.mjs"
Cohesion: 0.12
Nodes (10): child, OCR, probe, python, ROOT, TARGETS, VENV, clean() (+2 more)

### Community 27 - "db.ts"
Cohesion: 0.18
Nodes (15): asString(), backfill, backfillIdentities(), bootstrap(), ensureColumns(), ensureGroupColumns(), GROUP_COLUMNS, groupIndexes (+7 more)

### Community 28 - "rivalsImport.ts"
Cohesion: 0.18
Nodes (18): Stage, STATUS_LABEL, STATUS_TONE, choosePlayer(), draftFromScan(), edit(), ImportChoice, ImportDraft (+10 more)

### Community 29 - "Matches.tsx"
Cohesion: 0.08
Nodes (22): cloneTeams(), emptyTeams(), formatWhen(), Matches(), addRandom(), addTracked(), remove(), reset() (+14 more)

### Community 30 - "image.ts"
Cohesion: 0.16
Nodes (15): Box, decodeScreenshot(), DEFAULT_MAX_BYTES, DEFAULT_MAX_DIMENSION, DEFAULT_MIN_DIMENSION, JPEG_MAGIC, PNG_MAGIC, ScanFailure (+7 more)

### Community 31 - "types.ts"
Cohesion: 0.05
Nodes (32): Assumptions worth checking before implementation, Decisions taken (user answers, 2026-11-30), Group visibility, gallery and user profiles — overview, Non-goals, Shared plumbing, The three levels, Changes, Desired behaviour (+24 more)

### Community 32 - "roles.ts"
Cohesion: 0.19
Nodes (13): byId, normalizeTags(), Role, ROLE_COUNT, RoleCoverage, roleCoverage(), roleGapScore(), roleLabel() (+5 more)

### Community 33 - "solve"
Cohesion: 0.12
Nodes (18): started, suite, tagged, time(), wall, byRoleFirst(), now(), solve() (+10 more)

### Community 34 - "index.js"
Cohesion: 0.14
Nodes (18): estimateRandomElo(), expectationsFromStrengths(), filePlayerRequest(), guestCookie(), isPlacement(), knownAverage(), linkableAccount(), loadPlayerEmailList() (+10 more)

### Community 35 - "sharing-browser.test.tsx"
Cohesion: 0.17
Nodes (9): RivalsScan, currentUser, env, root, rootHost, runtime, text(), waitFor() (+1 more)

### Community 36 - "rivals-layout.test.ts"
Cohesion: 0.13
Nodes (12): cleanNumber(), DamageColumn, damageColumn(), digits(), handleTail(), Hsv, join(), parseRow() (+4 more)

### Community 37 - "reader.ts"
Cohesion: 0.18
Nodes (11): Bitmap, toImageData(), TextLine, TextReader, bbox(), BrowserTextReader, clamp(), DEFAULT_MODELS (+3 more)

### Community 38 - "Build.tsx"
Cohesion: 0.18
Nodes (16): ProfileRoute, assignPlayer(), BuilderMode, CustomArrangement, customArrangement(), emptyTeams(), reconcileTeams(), resizeTeams() (+8 more)

### Community 39 - "test_pipeline.py"
Cohesion: 0.11
Nodes (14): _clean_number(), DamageColumn, _digits(), _join(), parse_row(), read_score_number(), RowText, TextLine (+6 more)

### Community 40 - "devDependencies"
Cohesion: 0.15
Nodes (13): devDependencies, @cloudflare/workers-types@^5.20261019.0, @types/bun@^1.3.0, @types/react-dom@^19.2.0, typescript@^5.9.0, vite@^8.3.0, @vitejs/plugin-react@^6.1.0, wrangler@^4.151.0 (+5 more)

### Community 41 - "localState.ts"
Cohesion: 0.26
Nodes (17): Approach, importLegacyRounds(), legacyTag(), read(), readCollapsed(), readGuestTags(), readLocalRounds(), readSitOuts() (+9 more)

### Community 42 - "Me.tsx"
Cohesion: 0.31
Nodes (10): AccountMenu(), nameOf(), day(), MePage(), plural(), roleName(), signInHref(), signOutHref() (+2 more)

### Community 43 - "react"
Cohesion: 0.10
Nodes (13): initialJoinToken(), DropDock(), Props, parseJoinToken(), DragState, DropTarget, sameTarget(), targetAt() (+5 more)

### Community 44 - "balance.ts"
Cohesion: 0.13
Nodes (21): scope, WorkerRequest, WorkerResponse, indexPairRules(), SolverRequest, byScore(), Candidate, movedPlayers() (+13 more)

### Community 45 - "normalizeBaseline"
Cohesion: 0.12
Nodes (16): API, Current limits, Data model, Deploying to Vercel, Guarantees and limits, Guest mode vs shared, How optimizing works, How the balancing works (+8 more)

### Community 46 - "profile.test.ts"
Cohesion: 0.12
Nodes (12): args, db, proposedK, DEFAULT_K_FACTOR, MatchEventView, MatchInput, MatchPlayerResult, RatingEvent (+4 more)

### Community 47 - "scripts"
Cohesion: 0.15
Nodes (13): scripts, build, build:api, build:vercel, dev, ocr:captures, ocr:serve, ocr:test (+5 more)

### Community 48 - "refine_rows"
Cohesion: 0.22
Nodes (7): _cluster_centre(), _drop_clipped(), refine_rows(), Row, _row_pitch(), _text_clusters(), RowRefinementTests

### Community 49 - "groups.test.ts"
Cohesion: 0.17
Nodes (14): miniflare@5.20261110.0-beta, miniflare, Env, app, runtime, addTag(), app, base() (+6 more)

### Community 50 - "Requests.tsx"
Cohesion: 0.09
Nodes (27): Approach, Approach, react, NewGroupDialog(), submit(), Claim, ClaimPayload, ConnectDialog() (+19 more)

### Community 51 - "Build.tsx"
Cohesion: 0.29
Nodes (7): Props, ResultStatus(), coverageText(), describeSolveResult(), SolvePresentation, SolveResult, renderResult()

### Community 52 - "registerGoogleRoutes"
Cohesion: 0.13
Nodes (21): accountsCookie(), allowRequest(), clearCookie(), clientKey(), cookie(), currentUser(), forgetAccount(), freebuffSignOut() (+13 more)

### Community 53 - "_confirm_score"
Cohesion: 0.13
Nodes (14): CPU speed, Docker, `GET /health`, Injecting a reader, Interface, Limitations, Pipeline, `POST /scan` (+6 more)

### Community 55 - "decode"
Cohesion: 0.16
Nodes (4): decode(), ImageError, sniff_type(), FailureTests

### Community 56 - "RivalsImport"
Cohesion: 0.21
Nodes (11): percent(), RivalsImport(), acceptFile(), cancelScan(), chooseFile(), clearPreview(), reset(), runScan() (+3 more)

### Community 58 - "auth.test.ts"
Cohesion: 0.24
Nodes (11): @freebuff/auth, hono, ensureSchema(), roleFor(), AppContext, Authenticate, groupGuard(), GuestResolver (+3 more)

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
Cohesion: 0.07
Nodes (52): isKFactor(), ROLE_IDS, cleanText(), GroupMember, AppliedRequest, BaseRow, Claim, ClaimDraft (+44 more)

### Community 63 - "libsql.ts"
Cohesion: 0.20
Nodes (4): Executor, LibsqlClient, LibsqlDatabase, Result

### Community 64 - "LibsqlStatement"
Cohesion: 0.14
Nodes (6): connectDatabase(), createLibsqlDatabase(), databaseFromExecutor(), LibsqlDatabase, LibsqlStatement, readEnv()

### Community 65 - "rivals.test.ts"
Cohesion: 0.21
Nodes (10): buildImportInput(), swapTeams(), buildRivalsMatchInput(), readDraftName(), RivalsDraft, players, row(), scan() (+2 more)

### Community 66 - "Statement"
Cohesion: 0.18
Nodes (3): LibsqlStatement, toRecord(), Statement

### Community 68 - "serve-node.ts"
Cohesion: 0.24
Nodes (6): bunSqliteExecutor(), createBunSqliteDatabase(), app, env, server, databaseFromExecutor()

### Community 70 - "package.json"
Cohesion: 0.18
Nodes (10): jose@^6.2.17, happy-dom@^21.0.4, @types/react@^19.2.0, name, private, type, version, happy-dom (+2 more)

### Community 72 - "profiles.ts"
Cohesion: 0.33
Nodes (9): foldProfile(), parseTags(), loadTags(), mapTag(), foldProfileBaselines(), loadPlayerProfile(), loadProfileBaseline(), ProfilePlayerRow (+1 more)

### Community 73 - "loadTags"
Cohesion: 0.22
Nodes (9): accumulate(), deriveProfile(), emptyBaseline(), foldProfile(), foldProfileBaselines(), loadGroupDetail(), loadPlayerProfile(), loadProfileBaseline() (+1 more)

### Community 74 - "A failed live reload is reported as an update and never retried"
Cohesion: 0.25
Nodes (7): A failed live reload is reported as an update and never retried, Desired behaviour, Evidence, Out of scope, Problem, Risks and rollback, Verification

### Community 75 - "vite.config.ts"
Cohesion: 0.39
Nodes (5): @cloudflare/vite-plugin@^1.64.0, @cloudflare/vite-plugin, vite, @vitejs/plugin-react, ocrAliases

### Community 76 - "auth.ts"
Cohesion: 0.21
Nodes (14): DEV_SECURITY_HEADERS, SECURITY_HEADERS, appOrigin(), authMode(), currentUser(), getAuth(), googleCredentials(), isLocalPreview() (+6 more)

### Community 77 - "google.ts"
Cohesion: 0.14
Nodes (21): GoogleCredentials, defaultGoogleDeps, ExchangeInput, GoogleDeps, Handshake, handshakeCookie(), JWKS, redirectUri() (+13 more)

### Community 78 - "vercel.ts"
Cohesion: 0.39
Nodes (7): app, config, connectDatabase(), environment(), handler(), readEnv(), createLibsqlDatabase()

### Community 79 - "identity.ts"
Cohesion: 0.15
Nodes (12): Anti-goals, Approaches, Constraints, Decided by the user, Goals, My calls, Non-goals, Roster layout: roomy rows and a readable rename editor (+4 more)

### Community 80 - "pairRules.ts"
Cohesion: 0.15
Nodes (13): Build(), generate(), optimizeTeams(), toleranceHint(), ensureWorker(), optimizeInWorker(), pending, request() (+5 more)

### Community 82 - "bench.test.ts"
Cohesion: 0.15
Nodes (14): Findings, Evidence, BenchCounts, matchSitOutCounts(), savedRoundSitOutCounts(), sitOutCounts(), RatingEventView, playerHistory() (+6 more)

### Community 83 - "Build.tsx"
Cohesion: 0.20
Nodes (14): TEAM_COLORS, teamColor(), countRoles(), TeamColumn(), formatWhen(), History(), Props, OptimizeGoals() (+6 more)

### Community 84 - "A squash can delete almost the whole match log"
Cohesion: 0.20
Nodes (10): A squash can delete almost the whole match log, Approach, Changes, Desired behaviour, Evidence, Open questions, Out of scope, Problem (+2 more)

### Community 85 - "auth.test.ts"
Cohesion: 0.13
Nodes (16): AuthMode, clean(), GoogleProfile, IdentityUser, linkableAccount(), NEW_ACCOUNT_PREFIX, resolveIdentity(), upsertUser() (+8 more)

### Community 86 - "Improvements — Teammaker — 2026-11-29"
Cohesion: 0.29
Nodes (7): Carried over, still open, Checks run, Improvements — Teammaker — 2026-11-29, Limits of this pass, Plans written, What this project is, Where I would start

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

### Community 91 - "pairRules.ts"
Cohesion: 0.47
Nodes (4): PairRuleSync, syncPairRules(), PairRule, rules

### Community 92 - "Stop recomputing every player's history"
Cohesion: 0.25
Nodes (8): Approach, Changes, Desired behaviour, Out of scope, Problem, Risks and rollback, Stop recomputing every player's history, Verification

### Community 94 - "profile.ts"
Cohesion: 0.05
Nodes (48): normalizeBaseline(), CHART, eloChart(), Link, percent(), PlayerLink(), PlayerProfile(), plural() (+40 more)

### Community 96 - "Repository guidance"
Cohesion: 0.50
Nodes (3): Commits, Project knowledge graph, Repository guidance

### Community 100 - "Database"
Cohesion: 0.25
Nodes (9): An elo edit announces a revision before the adjustment exists, Changes, Desired behaviour, Evidence, Out of scope, Problem, Risks and rollback, Verification (+1 more)

### Community 105 - "balance.ts"
Cohesion: 0.11
Nodes (16): bruteMinSpread(), walk(), cases, Player, Arrangement, byTightness(), Candidate, IndexedPair (+8 more)

## Knowledge Gaps
- **8 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@freebuff/auth` connect `auth.test.ts` to `index.js`, `package.json`, `auth.ts`, `google.ts`, `package.json`, `compactLog`?**
  _High betweenness centrality (0.043) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `createApp()` (e.g. with `.batch()` and `.prepare()`) actually correct?**
  _`createApp()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `createApp` be split into smaller, more focused modules?**
  _Cohesion score 0.10333333333333333 - nodes in this community are weakly interconnected._
- **Why does `hono` connect `auth.test.ts` to `index.js`, `package.json`, `google.ts`, `package.json`, `compactLog`?**
  _High betweenness centrality (0.038) - this node is a cross-community bridge._
- **Are the 18 inferred relationships involving `App()` (e.g. with `Approach` and `initialJoinToken()`) actually correct?**
  _`App()` has 18 INFERRED edges - model-reasoned connections that need verification._
- **Should `captures.py` be split into smaller, more focused modules?**
  _Cohesion score 0.0898989898989899 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Requests.tsx` to `Build.tsx`, `package.json`, `Me.tsx`, `react`, `FullRoster.tsx`, `package.json`, `Build.tsx`, `Build.tsx`, `rivalsImport.ts`, `Matches.tsx`, `profile.ts`?**
  _High betweenness centrality (0.029) - this node is a cross-community bridge._