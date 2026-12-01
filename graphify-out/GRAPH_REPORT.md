# Graph Report - teammaker  (2026-12-01)

## Corpus Check
- 152 files · ~215,049 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 5, .tar 2, .lock 1)

## Summary
- 2116 nodes · 4743 edges · 109 communities (98 shown, 11 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 196 edges (avg confidence: 0.89)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `4024f252`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- createApp
- problem
- captures.py
- lab.ts
- rivals.ts
- Roster.tsx
- Matches.tsx
- elo.ts
- layout.ts
- AccountMenu.tsx
- pipeline.py
- session.ts
- App
- rosterView.ts
- pipeline.ts
- test_pipeline.py
- compilerOptions
- layout.py
- package.json
- profile.ts
- connections-browser.test.tsx
- TextLine
- createApp
- app.test.ts
- store.ts
- rivals-browser.test.tsx
- ocr.mjs
- db.ts
- rivalsImport.ts
- my-groups-browser.test.tsx
- image.ts
- types.ts
- roles.ts
- balance.ts
- index.js
- ref_bun_test
- rivals-layout.test.ts
- reader.ts
- Build.tsx
- test_pipeline.py
- package.json
- localState.ts
- customTeams.ts
- Bound the match-log payload
- balance.ts
- normalizeBaseline
- Profile.tsx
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
- profile.test.ts
- libsql.test.ts
- compactLog
- vercel.json
- app.ts
- libsql.ts
- LibsqlStatement
- rivals.test.ts
- Statement
- Props
- serve-node.ts
- scenery_above_table
- visibility-browser.test.tsx
- RatingEventView
- loadTags
- bench.test.ts
- vite.config.ts
- Env
- limit.ts
- me-profile.test.ts
- identity.ts
- solverClient.ts
- rosterView.test.ts
- GroupTag
- A squash can delete almost the whole match log
- identity.ts
- _confirm_score
- Improvements — Teammaker — 2026-11-27
- Reconcile the README with the current tree
- Preserve places when editing a placement event
- Adjustments bypass the 1000-event cap
- pairRules.ts
- Stop recomputing every player's history
- Props
- profile.ts
- build
- Repository guidance
- roster-controls-browser.test.tsx
- visibility.test.ts
- ServerTests
- Database
- bookmarks.test.ts
- Improvements — Teammaker — 2026-11-29
- Matches.tsx
- A failed live reload is reported as an update and never retried
- vercel.ts
- Props
- gallery.test.ts
- MyGroups.tsx

## God Nodes (most connected - your core abstractions)
1. `App()` - 91 edges
2. `createApp()` - 90 edges
3. `createApp()` - 45 edges
4. `Roster()` - 28 edges
5. `solve()` - 28 edges
6. `registerGoogleRoutes()` - 27 edges
7. `RivalsImport()` - 26 edges
8. `Player` - 26 edges
9. `run()` - 23 edges
10. `Build()` - 23 edges

## Surprising Connections (you probably didn't know these)
- `Approach` --references--> `loadWorkspace()`  [INFERRED]
  docs/improvements/2026-11-29/plans/02-live-reload-retry.md → src/client/App.tsx
- `Evidence` --references--> `loadWorkspace()`  [INFERRED]
  docs/improvements/2026-11-29/plans/02-live-reload-retry.md → src/client/App.tsx
- `Guest mode vs shared` --references--> `Store`  [INFERRED]
  README.md → src/client/store.ts
- `Evidence` --references--> `sitOutCounts()`  [INFERRED]
  docs/improvements/2026-11-27/plans/03-match-log-payload.md → src/shared/bench.ts
- `Phase 2 — window the detail and move the aggregate to the server` --references--> `sitOutCounts()`  [INFERRED]
  docs/improvements/2026-11-27/plans/03-match-log-payload.md → src/shared/bench.ts

## Import Cycles
- None detected.

## Communities (109 total, 11 thin omitted)

### Community 0 - "createApp"
Cohesion: 0.10
Nodes (25): applyPlayerRequest(), appOrigin(), authMode(), countOwnedGroups(), createApp(), createGroup(), ensureGroupForUser(), ensureSchema() (+17 more)

### Community 1 - "problem"
Cohesion: 0.10
Nodes (35): Shared plumbing, Approach, api(), GroupSettingsDialog(), remove(), save(), JoinGroupDialog(), submitClaim() (+27 more)

### Community 2 - "captures.py"
Cohesion: 0.08
Nodes (20): _actual_winner(), apply_transform(), Capture, _capture_names(), CaptureReport, _expected_team(), format_capture(), format_summary() (+12 more)

### Community 3 - "lab.ts"
Cohesion: 0.23
Nodes (11): baseName(), Capture, Counts, lines, log(), NAMES, record(), run() (+3 more)

### Community 4 - "rivals.ts"
Cohesion: 0.14
Nodes (19): draftStatuses(), rowCandidates(), MAX_DAMAGE, MAX_MATCH_PLAYERS, candidateOf(), foldConfusables(), levenshtein(), matchRoster() (+11 more)

### Community 5 - "Roster.tsx"
Cohesion: 0.12
Nodes (11): ChevronsIcon(), GridIcon(), parseNames(), Roster(), addBulk(), commitDetails(), commitElo(), editorKeyDown() (+3 more)

### Community 6 - "Matches.tsx"
Cohesion: 0.14
Nodes (13): cloneTeams(), emptyTeams(), formatWhen(), Matches(), addRandom(), addTracked(), remove(), reset() (+5 more)

### Community 7 - "elo.ts"
Cohesion: 0.09
Nodes (32): AdjustEventView, AdjustInput, AdjustOutcome, ELO_MAX, ELO_MIN, ELO_PER_SKILL, EloRosterPlayer, estimateRandomElo() (+24 more)

### Community 8 - "layout.ts"
Cohesion: 0.09
Nodes (37): analyze(), bandBox(), bands(), centreY(), classify(), cluster(), clusterCentre(), colorRuns() (+29 more)

### Community 9 - "AccountMenu.tsx"
Cohesion: 0.32
Nodes (9): AccountMenu(), nameOf(), MePage(), visibilityLabel(), signInHref(), signOutHref(), RepresentedPlayer, Session (+1 more)

### Community 10 - "pipeline.py"
Cohesion: 0.09
Nodes (16): crop(), damage_column(), ScoreRead, analyze_image(), _centre_y(), _issue(), _offset(), _read_score() (+8 more)

### Community 11 - "session.ts"
Cohesion: 0.07
Nodes (54): @freebuff/auth, AuthMode, currentUser(), getAuth(), GoogleCredentials, googleCredentials(), LOOPBACK, ExchangeInput (+46 more)

### Community 12 - "App"
Cohesion: 0.08
Nodes (36): api(), App(), addTag(), createGroupAction(), deleteGroupAction(), deleteTag(), finishJoin(), renameTag() (+28 more)

### Community 13 - "rosterView.ts"
Cohesion: 0.16
Nodes (25): FullRoster(), dropOn(), moveBy(), moveOnto(), chooseSort(), DEFAULT_VIEW, EMPTY_FILTER, FIELD_LABELS (+17 more)

### Community 14 - "pipeline.ts"
Cohesion: 0.13
Nodes (25): cropBitmap(), upscaleBitmap(), Row, sameScoreBox(), scoreRegions(), TeamColor, toHsv(), analyzeImage() (+17 more)

### Community 15 - "test_pipeline.py"
Cohesion: 0.11
Nodes (7): FakeReader, DocumentTests, ExtractionTests, MultiPlayerTests, row_by_name(), run(), ScoreTests

### Community 16 - "compilerOptions"
Cohesion: 0.08
Nodes (21): compilerOptions, types, extends, include, compilerOptions, jsx, lib, module (+13 more)

### Community 17 - "layout.py"
Cohesion: 0.11
Nodes (19): analyze(), _band_box(), _bands(), _classify(), _cluster(), _color_runs(), _column_spans(), Layout (+11 more)

### Community 18 - "package.json"
Cohesion: 0.12
Nodes (17): dependencies, @freebuff/auth@0.1.0, hono@^4.13.0, @hono/node-server@^2.1.11, jose@^6.2.17, @libsql/client@^0.18.0, onnxruntime-web@^1.31.1, @paddleocr/paddleocr-js@^0.4.2 (+9 more)

### Community 19 - "profile.ts"
Cohesion: 0.17
Nodes (4): api(), row(), api(), row()

### Community 20 - "connections-browser.test.tsx"
Cohesion: 0.08
Nodes (36): Changes, api(), apiJoin(), approveRequest(), asUser(), bodyText(), ButtonLike, calls (+28 more)

### Community 21 - "TextLine"
Cohesion: 0.09
Nodes (9): _bbox(), _clamp(), EngineUnavailable, _from_ocr(), _from_predict(), PaddleTextReader, TextReader, create_server() (+1 more)

### Community 22 - "createApp"
Cohesion: 0.11
Nodes (38): eventFormula(), isKFactor(), priorMatchCounts(), replay(), usesProvisionalK(), viewsFromOutcomes(), applyPlayerRequest(), compactLog() (+30 more)

### Community 23 - "app.test.ts"
Cohesion: 0.11
Nodes (22): MatchRoster, RATING_FORMULA, app, Breakdown, call(), DATA_ROUTES, groupFor(), groupIds (+14 more)

### Community 24 - "store.ts"
Cohesion: 0.06
Nodes (37): Considered and rejected, Approach, Changes, Desired behaviour, Evidence, Guest mode never loads the workspace, Open questions, Out of scope (+29 more)

### Community 25 - "rivals-browser.test.tsx"
Cohesion: 0.14
Nodes (18): button(), cleanScan, click(), env, issueScan, OcrMode, openImport(), pasteScreenshot() (+10 more)

### Community 26 - "ocr.mjs"
Cohesion: 0.12
Nodes (10): child, OCR, probe, python, ROOT, TARGETS, VENV, clean() (+2 more)

### Community 27 - "db.ts"
Cohesion: 0.11
Nodes (30): clampElo(), skillFromElo(), normalizeTags(), asString(), backfill, backfillIdentities(), bootstrap(), Database (+22 more)

### Community 28 - "rivalsImport.ts"
Cohesion: 0.13
Nodes (24): Stage, STATUS_LABEL, STATUS_TONE, choosePlayer(), draftFromScan(), edit(), ImportChoice, ImportDraft (+16 more)

### Community 29 - "my-groups-browser.test.tsx"
Cohesion: 0.08
Nodes (27): api(), asUser(), bodyText(), ButtonLike, Clickable, DomNode, env, findBookmark() (+19 more)

### Community 30 - "image.ts"
Cohesion: 0.16
Nodes (15): Box, decodeScreenshot(), DEFAULT_MAX_BYTES, DEFAULT_MAX_DIMENSION, DEFAULT_MIN_DIMENSION, JPEG_MAGIC, PNG_MAGIC, ScanFailure (+7 more)

### Community 31 - "types.ts"
Cohesion: 0.06
Nodes (31): Assumptions worth checking before implementation, Decisions taken (user answers, 2026-11-30), Group visibility, gallery and user profiles — overview, Non-goals, The three levels, Changes, Desired behaviour, Problem (+23 more)

### Community 32 - "roles.ts"
Cohesion: 0.13
Nodes (16): OptimizeGoals(), Props, OptimizeTeamGoal, byId, Role, ROLE_COUNT, RoleCoverage, roleCoverage() (+8 more)

### Community 33 - "balance.ts"
Cohesion: 0.08
Nodes (31): started, suite, tagged, time(), wall, bruteMinSpread(), walk(), cases (+23 more)

### Community 34 - "index.js"
Cohesion: 0.14
Nodes (18): estimateRandomElo(), expectationsFromStrengths(), filePlayerRequest(), guestCookie(), isPlacement(), knownAverage(), linkableAccount(), loadPlayerEmailList() (+10 more)

### Community 35 - "ref_bun_test"
Cohesion: 0.09
Nodes (15): happy-dom@^21.0.4, happy-dom, parseJoinToken(), RoundConfig, win, token, win, currentUser (+7 more)

### Community 36 - "rivals-layout.test.ts"
Cohesion: 0.13
Nodes (12): cleanNumber(), DamageColumn, damageColumn(), digits(), handleTail(), Hsv, join(), parseRow() (+4 more)

### Community 37 - "reader.ts"
Cohesion: 0.18
Nodes (11): Bitmap, toImageData(), TextLine, TextReader, bbox(), BrowserTextReader, clamp(), DEFAULT_MODELS (+3 more)

### Community 38 - "Build.tsx"
Cohesion: 0.15
Nodes (17): TEAM_COLORS, teamColor(), countRoles(), TeamColumn(), DropDock(), Props, formatWhen(), History() (+9 more)

### Community 39 - "test_pipeline.py"
Cohesion: 0.13
Nodes (14): _clean_number(), DamageColumn, _digits(), _join(), parse_row(), read_score_number(), RowText, TextLine (+6 more)

### Community 40 - "package.json"
Cohesion: 0.12
Nodes (21): devDependencies, @cloudflare/vite-plugin@^1.64.0, @cloudflare/workers-types@^5.20261019.0, @types/bun@^1.3.0, @types/react@^19.2.0, @types/react-dom@^19.2.0, typescript@^5.9.0, vite@^8.3.0 (+13 more)

### Community 41 - "localState.ts"
Cohesion: 0.26
Nodes (17): Approach, importLegacyRounds(), legacyTag(), read(), readCollapsed(), readGuestTags(), readLocalRounds(), readSitOuts() (+9 more)

### Community 42 - "customTeams.ts"
Cohesion: 0.25
Nodes (13): assignPlayer(), BuilderMode, CustomArrangement, customArrangement(), emptyTeams(), reconcileTeams(), resizeTeams(), teamOfPlayer() (+5 more)

### Community 43 - "Bound the match-log payload"
Cohesion: 0.17
Nodes (12): Approach, Bound the match-log payload, Desired behaviour, Evidence, Open questions, Out of scope, Phase 1 — stop refetching the whole log for one adjustment, Phase 2 — window the detail and move the aggregate to the server (+4 more)

### Community 44 - "balance.ts"
Cohesion: 0.16
Nodes (17): indexPairRules(), SolverPlayer, byScore(), Candidate, movedPlayers(), now(), optimize(), canBench() (+9 more)

### Community 45 - "normalizeBaseline"
Cohesion: 0.12
Nodes (16): API, Current limits, Data model, Deploying to Vercel, Guarantees and limits, Guest mode vs shared, How optimizing works, How the balancing works (+8 more)

### Community 46 - "Profile.tsx"
Cohesion: 0.13
Nodes (17): CHART, eloChart(), Link, percent(), PlayerLink(), PlayerProfile(), plural(), Props (+9 more)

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
Cohesion: 0.18
Nodes (12): Approach, Claim, ClaimPayload, ConnectDialog(), submit(), JoinSource(), problem(), RequestsDialog() (+4 more)

### Community 51 - "Build.tsx"
Cohesion: 0.16
Nodes (14): react, Build(), generate(), optimizeTeams(), toleranceHint(), Props, ResultStatus(), coverageText() (+6 more)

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

### Community 58 - "profile.test.ts"
Cohesion: 0.14
Nodes (10): args, db, proposedK, DEFAULT_K_FACTOR, MatchInput, MatchPlayerResult, RatingEvent, match() (+2 more)

### Community 59 - "libsql.test.ts"
Cohesion: 0.22
Nodes (6): app, call(), DATA_ROUTES, groupByEnv, groupFor(), groupPath()

### Community 60 - "compactLog"
Cohesion: 0.22
Nodes (14): compactLog(), countEvents(), eventFormula(), getKFactor(), getLegacyK(), loadEmailMap(), loadEvents(), loadPlayers() (+6 more)

### Community 61 - "vercel.json"
Cohesion: 0.20
Nodes (9): maxDuration, buildCommand, functions, api/index.js, headers, installCommand, outputDirectory, rewrites (+1 more)

### Community 62 - "app.ts"
Cohesion: 0.06
Nodes (62): hono, ROLE_IDS, cleanText(), GroupRole, AppliedRequest, BaseRow, Claim, ClaimDraft (+54 more)

### Community 64 - "LibsqlStatement"
Cohesion: 0.14
Nodes (6): connectDatabase(), createLibsqlDatabase(), databaseFromExecutor(), LibsqlDatabase, LibsqlStatement, readEnv()

### Community 65 - "rivals.test.ts"
Cohesion: 0.19
Nodes (11): buildImportInput(), swapTeams(), buildRivalsMatchInput(), readDraftName(), RivalsDraft, RivalsScan, players, row() (+3 more)

### Community 66 - "Statement"
Cohesion: 0.13
Nodes (5): Executor, LibsqlDatabase, LibsqlStatement, toRecord(), Statement

### Community 68 - "serve-node.ts"
Cohesion: 0.24
Nodes (6): bunSqliteExecutor(), createBunSqliteDatabase(), app, env, server, databaseFromExecutor()

### Community 70 - "visibility-browser.test.tsx"
Cohesion: 0.08
Nodes (22): api(), asUser(), bodyText(), ButtonLike, Clickable, DomNode, env, Field (+14 more)

### Community 72 - "RatingEventView"
Cohesion: 0.47
Nodes (4): RatingEventView, PlayerHistoryEntry, sparklinePoints(), events

### Community 73 - "loadTags"
Cohesion: 0.22
Nodes (9): accumulate(), deriveProfile(), emptyBaseline(), foldProfile(), foldProfileBaselines(), loadGroupDetail(), loadPlayerProfile(), loadProfileBaseline() (+1 more)

### Community 74 - "bench.test.ts"
Cohesion: 0.21
Nodes (11): BenchCounts, matchSitOutCounts(), savedRoundSitOutCounts(), sitOutCounts(), GroupMember, Player, Round, RoundPlayer (+3 more)

### Community 75 - "vite.config.ts"
Cohesion: 0.60
Nodes (3): vite, @vitejs/plugin-react, ocrAliases

### Community 76 - "Env"
Cohesion: 0.29
Nodes (8): DEV_SECURITY_HEADERS, SECURITY_HEADERS, authMode(), Env, isLocalPreview(), app, fetch(), hardened()

### Community 77 - "limit.ts"
Cohesion: 0.39
Nodes (6): allowRequest(), Bucket, buckets, clientKey(), HostPlatform, hostPlatform()

### Community 78 - "me-profile.test.ts"
Cohesion: 0.33
Nodes (8): app, base(), call(), createGroup(), joinWithPlayer(), represented(), Row, runtime

### Community 79 - "identity.ts"
Cohesion: 0.15
Nodes (12): Anti-goals, Approaches, Constraints, Decided by the user, Goals, My calls, Non-goals, Roster layout: roomy rows and a readable rename editor (+4 more)

### Community 80 - "solverClient.ts"
Cohesion: 0.16
Nodes (13): scope, WorkerRequest, WorkerResponse, ensureWorker(), pending, request(), WorkerRequest, WorkerResponse (+5 more)

### Community 82 - "rosterView.test.ts"
Cohesion: 0.25
Nodes (5): context, ranks, roster, tagged, tags

### Community 83 - "GroupTag"
Cohesion: 0.33
Nodes (3): Props, RolePicker(), GroupTag

### Community 84 - "A squash can delete almost the whole match log"
Cohesion: 0.20
Nodes (10): A squash can delete almost the whole match log, Approach, Changes, Desired behaviour, Evidence, Open questions, Out of scope, Problem (+2 more)

### Community 85 - "identity.ts"
Cohesion: 0.36
Nodes (7): clean(), GoogleProfile, IdentityUser, linkableAccount(), NEW_ACCOUNT_PREFIX, resolveIdentity(), upsertUser()

### Community 87 - "Improvements — Teammaker — 2026-11-27"
Cohesion: 0.25
Nodes (8): Backlog, Checks run, Improvements — Teammaker — 2026-11-27, Limits of this pass, Plans written, What this project is, Considered and rejected, draftFingerprint()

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
Cohesion: 0.09
Nodes (35): normalizeBaseline(), RatingOutcome, accumulate(), Accumulated, copyBaseline(), count(), deriveProfile(), emptyBaseline() (+27 more)

### Community 95 - "build"
Cohesion: 0.21
Nodes (3): build(), _font(), _frac()

### Community 96 - "Repository guidance"
Cohesion: 0.50
Nodes (3): Commits, Project knowledge graph, Repository guidance

### Community 97 - "roster-controls-browser.test.tsx"
Cohesion: 0.16
Nodes (7): chooseSort(), mountRoster(), players, setNativeValue(), tags, typeInto(), win

### Community 98 - "visibility.test.ts"
Cohesion: 0.27
Nodes (9): addPlayers(), app, base(), call(), createGroup(), Detail, JoinBody, runtime (+1 more)

### Community 100 - "Database"
Cohesion: 0.22
Nodes (9): An elo edit announces a revision before the adjustment exists, Approach, Changes, Desired behaviour, Evidence, Out of scope, Problem, Risks and rollback (+1 more)

### Community 101 - "bookmarks.test.ts"
Cohesion: 0.27
Nodes (8): app, Bookmark, call(), createGroup(), Group, invite(), list(), runtime

### Community 102 - "Improvements — Teammaker — 2026-11-29"
Cohesion: 0.18
Nodes (11): Findings, Evidence, Carried over, still open, Checks run, Findings, Improvements — Teammaker — 2026-11-29, Limits of this pass, Plans written (+3 more)

### Community 103 - "Matches.tsx"
Cohesion: 0.13
Nodes (11): Props, RematchDraft, rematchDraft(), RematchPlayer, RematchTeam, MatchEventView, MAX_K_FACTOR, MAX_MATCH_TEAMS (+3 more)

### Community 104 - "A failed live reload is reported as an update and never retried"
Cohesion: 0.25
Nodes (8): A failed live reload is reported as an update and never retried, Approach, Desired behaviour, Evidence, Out of scope, Problem, Risks and rollback, Verification

### Community 105 - "vercel.ts"
Cohesion: 0.39
Nodes (7): app, config, connectDatabase(), environment(), handler(), readEnv(), createLibsqlDatabase()

### Community 108 - "gallery.test.ts"
Cohesion: 0.20
Nodes (10): miniflare@5.20261110.0-beta, miniflare, app, runtime, app, call(), Card, createGroup() (+2 more)

### Community 109 - "MyGroups.tsx"
Cohesion: 0.17
Nodes (19): chipLabel(), day(), Gallery(), plural(), problem(), BookmarkIcon(), BookmarkButton(), day() (+11 more)

## Knowledge Gaps
- **11 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@freebuff/auth` connect `session.ts` to `package.json`, `index.js`, `package.json`, `app.ts`?**
  _High betweenness centrality (0.039) - this node is a cross-community bridge._
- **Are the 22 inferred relationships involving `App()` (e.g. with `Approach` and `initialJoinToken()`) actually correct?**
  _`App()` has 22 INFERRED edges - model-reasoned connections that need verification._
- **Should `createApp` be split into smaller, more focused modules?**
  _Cohesion score 0.10333333333333333 - nodes in this community are weakly interconnected._
- **Why does `hono` connect `app.ts` to `package.json`, `session.ts`, `index.js`, `package.json`?**
  _High betweenness centrality (0.033) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `createApp()` (e.g. with `.batch()` and `.prepare()`) actually correct?**
  _`createApp()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `problem` be split into smaller, more focused modules?**
  _Cohesion score 0.10384068278805121 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Build.tsx` to `problem`, `roster-controls-browser.test.tsx`, `ref_bun_test`, `Build.tsx`, `Matches.tsx`, `package.json`, `AccountMenu.tsx`, `App`, `rosterView.ts`, `MyGroups.tsx`, `Profile.tsx`, `package.json`, `Requests.tsx`, `rivalsImport.ts`?**
  _High betweenness centrality (0.031) - this node is a cross-community bridge._