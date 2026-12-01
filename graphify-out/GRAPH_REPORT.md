# Graph Report - teammaker  (2026-12-01)

## Corpus Check
- 153 files · ~222,833 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 5, .tar 2, .lock 1)

## Summary
- 2136 nodes · 4809 edges · 115 communities (102 shown, 13 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 199 edges (avg confidence: 0.89)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `e834bddb`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- createApp
- problem
- captures.py
- lab.ts
- app.ts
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
- groups.ts
- app.test.ts
- store.ts
- rivals-browser.test.tsx
- ocr.mjs
- db.ts
- rivals.ts
- my-groups-browser.test.tsx
- image.ts
- types.ts
- roles.ts
- balance.ts
- index.js
- App.tsx
- rivals-layout.test.ts
- reader.ts
- Build.tsx
- test_pipeline.py
- package.json
- localState.ts
- RivalsImport.tsx
- Player
- balance.ts
- normalizeBaseline
- guard.ts
- scripts
- refine_rows
- worker/auth.ts
- types.ts
- presentation.test.ts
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
- rivals.test.ts
- libsql.ts
- LibsqlStatement
- profile.ts
- Statement
- Props
- serve-node.ts
- scenery_above_table
- visibility-browser.test.tsx
- balance.test.ts
- loadTags
- remoteStore
- vite.config.ts
- vercel.ts
- sharing-browser.test.tsx
- A failed live reload is reported as an update and never retried
- identity.ts
- Build
- profiles.ts
- ref_bun_test
- A squash can delete almost the whole match log
- react
- customTeams.ts
- Improvements — Teammaker — 2026-11-27
- Reconcile the README with the current tree
- Preserve places when editing a placement event
- Adjustments bypass the 1000-event cap
- balance.ts
- Stop recomputing every player's history
- package.json
- Profile.tsx
- server.py
- Repository guidance
- roster-controls-browser.test.tsx
- visibility.test.ts
- ServerTests
- Guest mode never loads the workspace
- normalizeBaseline
- Improvements — Teammaker — 2026-11-29
- TagsDialog
- worker/index.ts
- Guest rating changes are discarded
- Props
- Props
- preview-replay.ts
- MyGroups.tsx
- Props
- Real RIVALS captures
- ConnectDialog
- Props
- MatchesResponse

## God Nodes (most connected - your core abstractions)
1. `App()` - 92 edges
2. `createApp()` - 90 edges
3. `createApp()` - 45 edges
4. `Roster()` - 32 edges
5. `solve()` - 28 edges
6. `registerGoogleRoutes()` - 27 edges
7. `RivalsImport()` - 27 edges
8. `Player` - 26 edges
9. `Build()` - 24 edges
10. `analyzeImage()` - 23 edges

## Surprising Connections (you probably didn't know these)
- `Guest mode vs shared` --references--> `Store`  [INFERRED]
  README.md → src/client/store.ts
- `Limits of this pass` --references--> `Database`  [INFERRED]
  docs/improvements/2026-11-29/findings.md → src/worker/db.ts
- `Deploying to Vercel` --references--> `Database`  [INFERRED]
  README.md → src/worker/db.ts
- `Shared plumbing` --references--> `GroupDetail`  [INFERRED]
  docs/improvements/2026-11-30/plans/00-overview.md → src/shared/types.ts
- `Evidence` --references--> `seedLog()`  [INFERRED]
  docs/improvements/2026-11-29/plans/01-squash-cut.md → tests/app.test.ts

## Import Cycles
- None detected.

## Communities (115 total, 13 thin omitted)

### Community 0 - "createApp"
Cohesion: 0.10
Nodes (25): applyPlayerRequest(), appOrigin(), authMode(), countOwnedGroups(), createApp(), createGroup(), ensureGroupForUser(), ensureSchema() (+17 more)

### Community 1 - "problem"
Cohesion: 0.18
Nodes (22): api(), GroupSettingsDialog(), remove(), save(), JoinGroupDialog(), submitClaim(), submitCreate(), JoinPanel() (+14 more)

### Community 2 - "captures.py"
Cohesion: 0.08
Nodes (21): _actual_winner(), apply_transform(), Capture, _capture_names(), CaptureReport, _expected_team(), format_capture(), format_summary() (+13 more)

### Community 3 - "lab.ts"
Cohesion: 0.23
Nodes (11): baseName(), Capture, Counts, lines, log(), NAMES, record(), run() (+3 more)

### Community 4 - "app.ts"
Cohesion: 0.07
Nodes (72): Approach, eventFormula(), isKFactor(), viewsFromOutcomes(), normalizeTags(), cleanText(), AppliedRequest, applyPlayerRequest() (+64 more)

### Community 5 - "Roster.tsx"
Cohesion: 0.09
Nodes (22): ChevronsIcon(), GridIcon(), PersonIcon(), RolePicker(), parseNames(), Roster(), addBulk(), commitDetails() (+14 more)

### Community 6 - "Matches.tsx"
Cohesion: 0.09
Nodes (25): cloneTeams(), emptyTeams(), formatWhen(), Matches(), addRandom(), addTracked(), remove(), reset() (+17 more)

### Community 7 - "elo.ts"
Cohesion: 0.09
Nodes (33): AdjustEventView, AdjustInput, AdjustOutcome, ELO_MAX, ELO_MIN, ELO_PER_SKILL, EloRosterPlayer, estimateRandomElo() (+25 more)

### Community 8 - "layout.ts"
Cohesion: 0.09
Nodes (37): analyze(), bandBox(), bands(), centreY(), classify(), cluster(), clusterCentre(), colorRuns() (+29 more)

### Community 9 - "AccountMenu.tsx"
Cohesion: 0.32
Nodes (9): AccountMenu(), nameOf(), MePage(), visibilityLabel(), signInHref(), signOutHref(), RepresentedPlayer, Session (+1 more)

### Community 10 - "pipeline.py"
Cohesion: 0.10
Nodes (15): crop(), damage_column(), ScoreRead, analyze_image(), _centre_y(), _issue(), _offset(), _read_score() (+7 more)

### Community 11 - "session.ts"
Cohesion: 0.07
Nodes (57): currentUser(), getAuth(), googleCredentials(), defaultGoogleDeps, ExchangeInput, freebuffSignOut(), GoogleDeps, Handshake (+49 more)

### Community 12 - "App"
Cohesion: 0.12
Nodes (16): api(), App(), addTag(), createGroupAction(), deleteGroupAction(), deleteTag(), finishJoin(), renameTag() (+8 more)

### Community 13 - "rosterView.ts"
Cohesion: 0.11
Nodes (29): FullRoster(), dropOn(), moveBy(), moveOnto(), chooseSort(), DEFAULT_VIEW, EMPTY_FILTER, FIELD_LABELS (+21 more)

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
Cohesion: 0.13
Nodes (15): dependencies, @freebuff/auth@0.1.0, hono@^4.13.0, @hono/node-server@^2.1.11, @libsql/client@^0.18.0, onnxruntime-web@^1.31.1, @paddleocr/paddleocr-js@^0.4.2, react@^19.2.0 (+7 more)

### Community 19 - "profile.ts"
Cohesion: 0.17
Nodes (4): api(), row(), api(), row()

### Community 20 - "connections-browser.test.tsx"
Cohesion: 0.08
Nodes (36): Changes, api(), apiJoin(), approveRequest(), asUser(), bodyText(), ButtonLike, calls (+28 more)

### Community 21 - "TextLine"
Cohesion: 0.12
Nodes (9): read_score_number(), _bbox(), _clamp(), EngineUnavailable, _from_ocr(), _from_predict(), TextLine, TextReader (+1 more)

### Community 22 - "groups.ts"
Cohesion: 0.09
Nodes (29): Approach, ROLE_IDS, GroupRole, GroupSummary, base64url(), BookmarkRow, GroupAccess, isGroupRole() (+21 more)

### Community 23 - "app.test.ts"
Cohesion: 0.11
Nodes (23): MatchRoster, RATING_FORMULA, replay(), app, Breakdown, call(), DATA_ROUTES, groupFor() (+15 more)

### Community 24 - "store.ts"
Cohesion: 0.26
Nodes (13): Approach, cleanTags(), localKey(), localStore(), readLocal(), readLocalPlayers(), scanRivals(), withElo() (+5 more)

### Community 25 - "rivals-browser.test.tsx"
Cohesion: 0.14
Nodes (18): button(), cleanScan, click(), env, issueScan, OcrMode, openImport(), pasteScreenshot() (+10 more)

### Community 26 - "ocr.mjs"
Cohesion: 0.12
Nodes (10): child, OCR, probe, python, ROOT, TARGETS, VENV, clean() (+2 more)

### Community 27 - "db.ts"
Cohesion: 0.09
Nodes (31): An elo edit announces a revision before the adjustment exists, Changes, Desired behaviour, Evidence, Out of scope, Problem, Risks and rollback, Verification (+23 more)

### Community 28 - "rivals.ts"
Cohesion: 0.11
Nodes (23): draftStatuses(), rowCandidates(), candidateOf(), foldConfusables(), levenshtein(), matchRoster(), normalizeUsername(), RIVALS_DEFAULT_LABEL (+15 more)

### Community 29 - "my-groups-browser.test.tsx"
Cohesion: 0.08
Nodes (27): api(), asUser(), bodyText(), ButtonLike, Clickable, DomNode, env, findBookmark() (+19 more)

### Community 30 - "image.ts"
Cohesion: 0.16
Nodes (15): Box, decodeScreenshot(), DEFAULT_MAX_BYTES, DEFAULT_MAX_DIMENSION, DEFAULT_MIN_DIMENSION, JPEG_MAGIC, PNG_MAGIC, ScanFailure (+7 more)

### Community 31 - "types.ts"
Cohesion: 0.05
Nodes (32): Assumptions worth checking before implementation, Decisions taken (user answers, 2026-11-30), Group visibility, gallery and user profiles — overview, Non-goals, Shared plumbing, The three levels, Changes, Desired behaviour (+24 more)

### Community 32 - "roles.ts"
Cohesion: 0.19
Nodes (12): byId, Role, ROLE_COUNT, RoleCoverage, roleCoverage(), roleGapScore(), roleLabel(), roleMask() (+4 more)

### Community 33 - "balance.ts"
Cohesion: 0.12
Nodes (20): started, suite, tagged, time(), wall, bruteMinSpread(), walk(), cases (+12 more)

### Community 34 - "index.js"
Cohesion: 0.14
Nodes (18): estimateRandomElo(), expectationsFromStrengths(), filePlayerRequest(), guestCookie(), isPlacement(), knownAverage(), linkableAccount(), loadPlayerEmailList() (+10 more)

### Community 35 - "App.tsx"
Cohesion: 0.13
Nodes (16): profilePath(), ProfileRoute, readGroupsRoute(), roleName(), NewGroupDialog(), ArrowLeftIcon(), base, CompassIcon() (+8 more)

### Community 36 - "rivals-layout.test.ts"
Cohesion: 0.13
Nodes (12): cleanNumber(), DamageColumn, damageColumn(), digits(), handleTail(), Hsv, join(), parseRow() (+4 more)

### Community 37 - "reader.ts"
Cohesion: 0.18
Nodes (11): Bitmap, toImageData(), TextLine, TextReader, bbox(), BrowserTextReader, clamp(), DEFAULT_MODELS (+3 more)

### Community 38 - "Build.tsx"
Cohesion: 0.21
Nodes (13): TEAM_COLORS, teamColor(), countRoles(), TeamColumn(), formatWhen(), History(), Props, OptimizeGoals() (+5 more)

### Community 39 - "test_pipeline.py"
Cohesion: 0.12
Nodes (10): DamageColumn, _join(), parse_row(), RowText, _confirm_score(), build(), _font(), _frac() (+2 more)

### Community 40 - "package.json"
Cohesion: 0.14
Nodes (14): devDependencies, happy-dom@^21.0.4, miniflare@5.20261110.0-beta, @types/react@^19.2.0, @types/react-dom@^19.2.0, typescript@^5.9.0, vite@^8.3.0, @vitejs/plugin-react@^6.1.0 (+6 more)

### Community 41 - "localState.ts"
Cohesion: 0.23
Nodes (19): Approach, importLegacyRounds(), legacyTag(), read(), readAddFormFolded(), readCollapsed(), readGuestTags(), readLocalRounds() (+11 more)

### Community 42 - "RivalsImport.tsx"
Cohesion: 0.18
Nodes (18): Stage, STATUS_LABEL, STATUS_TONE, choosePlayer(), draftFromScan(), edit(), ImportChoice, ImportDraft (+10 more)

### Community 43 - "Player"
Cohesion: 0.12
Nodes (20): Approach, Bound the match-log payload, Desired behaviour, Evidence, Open questions, Out of scope, Phase 1 — stop refetching the whole log for one adjustment, Phase 2 — window the detail and move the aggregate to the server (+12 more)

### Community 44 - "balance.ts"
Cohesion: 0.10
Nodes (28): scope, WorkerRequest, WorkerResponse, pending, WorkerRequest, WorkerResponse, indexPairRules(), SolverOptions (+20 more)

### Community 45 - "normalizeBaseline"
Cohesion: 0.12
Nodes (16): API, Current limits, Data model, Deploying to Vercel, Guarantees and limits, Guest mode vs shared, How optimizing works, How the balancing works (+8 more)

### Community 46 - "guard.ts"
Cohesion: 0.27
Nodes (12): hono, appOrigin(), ensureSchema(), loadGroupAccess(), roleFor(), AppContext, Authenticate, groupGuard() (+4 more)

### Community 47 - "scripts"
Cohesion: 0.15
Nodes (13): scripts, build, build:api, build:vercel, dev, ocr:captures, ocr:serve, ocr:test (+5 more)

### Community 48 - "refine_rows"
Cohesion: 0.22
Nodes (7): _cluster_centre(), _drop_clipped(), refine_rows(), Row, _row_pitch(), _text_clusters(), RowRefinementTests

### Community 49 - "worker/auth.ts"
Cohesion: 0.07
Nodes (39): @freebuff/auth, miniflare, AuthMode, Env, GoogleCredentials, LOOPBACK, app, runtime (+31 more)

### Community 50 - "types.ts"
Cohesion: 0.12
Nodes (21): Approach, VISIBILITY_CHOICES, CaretDownIcon(), Claim, ClaimPayload, JoinSource(), PlayerClaimForm(), Props (+13 more)

### Community 51 - "presentation.test.ts"
Cohesion: 0.29
Nodes (7): Props, ResultStatus(), coverageText(), describeSolveResult(), SolvePresentation, SolveResult, renderResult()

### Community 52 - "registerGoogleRoutes"
Cohesion: 0.13
Nodes (21): accountsCookie(), allowRequest(), clearCookie(), clientKey(), cookie(), currentUser(), forgetAccount(), freebuffSignOut() (+13 more)

### Community 53 - "_confirm_score"
Cohesion: 0.13
Nodes (14): CPU speed, Docker, `GET /health`, Injecting a reader, Interface, Limitations, Pipeline, `POST /scan` (+6 more)

### Community 55 - "decode"
Cohesion: 0.11
Nodes (6): decode(), ImageError, sniff_type(), scan_image(), FakeReader, FailureTests

### Community 56 - "RivalsImport"
Cohesion: 0.21
Nodes (11): percent(), RivalsImport(), acceptFile(), cancelScan(), chooseFile(), clearPreview(), reset(), runScan() (+3 more)

### Community 58 - "profile.test.ts"
Cohesion: 0.18
Nodes (8): MatchPlayerResult, deriveProfile(), percent(), rank(), match(), profileOf(), Seat, seat()

### Community 59 - "libsql.test.ts"
Cohesion: 0.22
Nodes (6): app, call(), DATA_ROUTES, groupByEnv, groupFor(), groupPath()

### Community 60 - "compactLog"
Cohesion: 0.22
Nodes (14): compactLog(), countEvents(), eventFormula(), getKFactor(), getLegacyK(), loadEmailMap(), loadEvents(), loadPlayers() (+6 more)

### Community 61 - "vercel.json"
Cohesion: 0.20
Nodes (9): maxDuration, buildCommand, functions, api/index.js, headers, installCommand, outputDirectory, rewrites (+1 more)

### Community 62 - "rivals.test.ts"
Cohesion: 0.21
Nodes (10): buildImportInput(), swapTeams(), buildRivalsMatchInput(), readDraftName(), RivalsDraft, players, row(), scan() (+2 more)

### Community 64 - "LibsqlStatement"
Cohesion: 0.14
Nodes (6): connectDatabase(), createLibsqlDatabase(), databaseFromExecutor(), LibsqlDatabase, LibsqlStatement, readEnv()

### Community 65 - "profile.ts"
Cohesion: 0.13
Nodes (16): RatingOutcome, accumulate(), Accumulated, copyBaseline(), emptyBaseline(), findPlayer(), PlayerProfile, ProfileCoverage (+8 more)

### Community 66 - "Statement"
Cohesion: 0.13
Nodes (5): Executor, LibsqlDatabase, LibsqlStatement, toRecord(), Statement

### Community 68 - "serve-node.ts"
Cohesion: 0.24
Nodes (6): bunSqliteExecutor(), createBunSqliteDatabase(), app, env, server, databaseFromExecutor()

### Community 70 - "visibility-browser.test.tsx"
Cohesion: 0.08
Nodes (22): api(), asUser(), bodyText(), ButtonLike, Clickable, DomNode, env, Field (+14 more)

### Community 72 - "balance.test.ts"
Cohesion: 0.21
Nodes (8): CustomArrangement, customArrangement(), arrangementSpread(), spreadFromSums(), tightestReachable(), expectationsFromStrengths(), teamSizeFactor(), teamStrength()

### Community 73 - "loadTags"
Cohesion: 0.22
Nodes (9): accumulate(), deriveProfile(), emptyBaseline(), foldProfile(), foldProfileBaselines(), loadGroupDetail(), loadPlayerProfile(), loadProfileBaseline() (+1 more)

### Community 74 - "remoteStore"
Cohesion: 0.29
Nodes (4): json(), remoteStore(), playerList(), request()

### Community 75 - "vite.config.ts"
Cohesion: 0.39
Nodes (5): @cloudflare/vite-plugin@^1.64.0, @cloudflare/vite-plugin, vite, @vitejs/plugin-react, ocrAliases

### Community 76 - "vercel.ts"
Cohesion: 0.39
Nodes (7): app, config, connectDatabase(), environment(), handler(), readEnv(), createLibsqlDatabase()

### Community 77 - "sharing-browser.test.tsx"
Cohesion: 0.17
Nodes (9): RivalsScan, currentUser, env, root, rootHost, runtime, text(), waitFor() (+1 more)

### Community 78 - "A failed live reload is reported as an update and never retried"
Cohesion: 0.20
Nodes (10): A failed live reload is reported as an update and never retried, Approach, Desired behaviour, Evidence, Out of scope, Problem, Risks and rollback, Verification (+2 more)

### Community 79 - "identity.ts"
Cohesion: 0.15
Nodes (12): Anti-goals, Approaches, Constraints, Decided by the user, Goals, My calls, Non-goals, Roster layout: roomy rows and a readable rename editor (+4 more)

### Community 80 - "Build"
Cohesion: 0.21
Nodes (8): Build(), generate(), optimizeTeams(), toleranceHint(), ensureWorker(), optimizeInWorker(), request(), solveInWorker()

### Community 82 - "profiles.ts"
Cohesion: 0.36
Nodes (7): foldProfile(), PlayerProfileResponse, ProfileBaseline, foldProfileBaselines(), loadProfileBaseline(), ProfilePlayerRow, readStats()

### Community 83 - "ref_bun_test"
Cohesion: 0.40
Nodes (3): initialJoinToken(), parseJoinToken(), token

### Community 84 - "A squash can delete almost the whole match log"
Cohesion: 0.20
Nodes (10): A squash can delete almost the whole match log, Approach, Changes, Desired behaviour, Evidence, Open questions, Out of scope, Problem (+2 more)

### Community 85 - "react"
Cohesion: 0.11
Nodes (12): react, DropDock(), Props, DragState, DropTarget, PressOptions, sameTarget(), targetAt() (+4 more)

### Community 86 - "customTeams.ts"
Cohesion: 0.29
Nodes (8): assignPlayer(), BuilderMode, emptyTeams(), reconcileTeams(), resizeTeams(), teamOfPlayer(), unassignPlayer(), players

### Community 87 - "Improvements — Teammaker — 2026-11-27"
Cohesion: 0.20
Nodes (10): Backlog, Checks run, Considered and rejected, Findings, Improvements — Teammaker — 2026-11-27, Limits of this pass, Plans written, What this project is (+2 more)

### Community 88 - "Reconcile the README with the current tree"
Cohesion: 0.22
Nodes (9): Approach, Changes, Desired behaviour, Evidence, Out of scope, Problem, Reconcile the README with the current tree, Risks and rollback (+1 more)

### Community 89 - "Preserve places when editing a placement event"
Cohesion: 0.22
Nodes (9): Approach, Changes, Desired behaviour, Evidence, Out of scope, Preserve places when editing a placement event, Problem, Risks and rollback (+1 more)

### Community 90 - "Adjustments bypass the 1000-event cap"
Cohesion: 0.22
Nodes (9): Adjustments bypass the 1000-event cap, Approach, Changes, Desired behaviour, Evidence, Out of scope, Problem, Risks and rollback (+1 more)

### Community 91 - "balance.ts"
Cohesion: 0.15
Nodes (14): PairRuleSync, syncPairRules(), Arrangement, byRoleFirst(), byTightness(), Candidate, IndexedPair, movedPlayers() (+6 more)

### Community 92 - "Stop recomputing every player's history"
Cohesion: 0.22
Nodes (9): Approach, Changes, Desired behaviour, Evidence, Out of scope, Problem, Risks and rollback, Stop recomputing every player's history (+1 more)

### Community 93 - "package.json"
Cohesion: 0.18
Nodes (10): jose@^6.2.17, @cloudflare/workers-types@^5.20261019.0, @types/bun@^1.3.0, name, private, type, version, @cloudflare/workers-types (+2 more)

### Community 94 - "Profile.tsx"
Cohesion: 0.16
Nodes (16): CHART, eloChart(), Link, percent(), PlayerLink(), PlayerProfile(), plural(), record() (+8 more)

### Community 96 - "Repository guidance"
Cohesion: 0.50
Nodes (3): Commits, Project knowledge graph, Repository guidance

### Community 97 - "roster-controls-browser.test.tsx"
Cohesion: 0.16
Nodes (7): chooseSort(), mountRoster(), players, setNativeValue(), tags, typeInto(), win

### Community 98 - "visibility.test.ts"
Cohesion: 0.27
Nodes (9): addPlayers(), app, base(), call(), createGroup(), Detail, JoinBody, runtime (+1 more)

### Community 100 - "Guest mode never loads the workspace"
Cohesion: 0.20
Nodes (9): Approach, Desired behaviour, Evidence, Guest mode never loads the workspace, Open questions, Out of scope, Problem, Risks and rollback (+1 more)

### Community 101 - "normalizeBaseline"
Cohesion: 0.39
Nodes (8): normalizeBaseline(), count(), finite(), normalizeBaseline(), readMark(), readRival(), readTallies(), readTeammate()

### Community 102 - "Improvements — Teammaker — 2026-11-29"
Cohesion: 0.25
Nodes (8): Carried over, still open, Checks run, Findings, Improvements — Teammaker — 2026-11-29, Limits of this pass, Plans written, What this project is, Where I would start

### Community 103 - "TagsDialog"
Cohesion: 0.53
Nodes (5): TagsDialog(), draftFor(), run(), saveAndClose(), update()

### Community 104 - "worker/index.ts"
Cohesion: 0.33
Nodes (7): DEV_SECURITY_HEADERS, SECURITY_HEADERS, authMode(), isLocalPreview(), app, fetch(), hardened()

### Community 105 - "Guest rating changes are discarded"
Cohesion: 0.25
Nodes (8): Changes, Desired behaviour, Evidence, Guest rating changes are discarded, Out of scope, Problem, Risks and rollback, Verification

### Community 108 - "preview-replay.ts"
Cohesion: 0.25
Nodes (6): args, db, proposedK, DEFAULT_K_FACTOR, MatchInput, RatingEvent

### Community 109 - "MyGroups.tsx"
Cohesion: 0.17
Nodes (19): chipLabel(), day(), Gallery(), plural(), problem(), BookmarkIcon(), BookmarkButton(), day() (+11 more)

### Community 111 - "Real RIVALS captures"
Cohesion: 0.40
Nodes (4): Reading a failure, Real RIVALS captures, Running it, The sidecar

### Community 112 - "ConnectDialog"
Cohesion: 0.40
Nodes (5): ConnectDialog(), submit(), problem(), RequestsDialog(), run()

### Community 114 - "MatchesResponse"
Cohesion: 0.67
Nodes (3): Changes, Changes, MatchesResponse

## Knowledge Gaps
- **13 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@freebuff/auth` connect `worker/auth.ts` to `index.js`, `app.ts`, `session.ts`, `guard.ts`, `package.json`, `package.json`?**
  _High betweenness centrality (0.062) - this node is a cross-community bridge._
- **Are the 22 inferred relationships involving `App()` (e.g. with `Approach` and `initialJoinToken()`) actually correct?**
  _`App()` has 22 INFERRED edges - model-reasoned connections that need verification._
- **Should `createApp` be split into smaller, more focused modules?**
  _Cohesion score 0.10333333333333333 - nodes in this community are weakly interconnected._
- **Why does `hono` connect `guard.ts` to `index.js`, `app.ts`, `session.ts`, `package.json`, `package.json`?**
  _High betweenness centrality (0.045) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `createApp()` (e.g. with `.batch()` and `.prepare()`) actually correct?**
  _`createApp()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `captures.py` be split into smaller, more focused modules?**
  _Cohesion score 0.08333333333333333 - nodes in this community are weakly interconnected._
- **Why does `App()` connect `App` to `problem`, `Roster.tsx`, `Matches.tsx`, `AccountMenu.tsx`, `rosterView.ts`, `connections-browser.test.tsx`, `store.ts`, `rivals-browser.test.tsx`, `my-groups-browser.test.tsx`, `App.tsx`, `Build.tsx`, `localState.ts`, `Player`, `types.ts`, `visibility-browser.test.tsx`, `sharing-browser.test.tsx`, `A failed live reload is reported as an update and never retried`, `Build`, `ref_bun_test`, `react`, `customTeams.ts`, `Profile.tsx`, `TagsDialog`, `MyGroups.tsx`, `ConnectDialog`?**
  _High betweenness centrality (0.032) - this node is a cross-community bridge._