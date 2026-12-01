# Graph Report - teammaker  (2026-12-01)

## Corpus Check
- 152 files · ~215,947 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 5, .tar 2, .lock 1)

## Summary
- 2125 nodes · 4757 edges · 111 communities (99 shown, 12 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 198 edges (avg confidence: 0.89)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `7112fd2d`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- createApp
- problem
- captures.py
- lab.ts
- Profile.tsx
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
- app.ts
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
- customTeams-browser.test.tsx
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
- guard.ts
- scripts
- refine_rows
- groups.test.ts
- Requests.tsx
- presentation.test.ts
- registerGoogleRoutes
- _confirm_score
- Handler
- decode
- remoteStore
- Props
- profile.test.ts
- libsql.test.ts
- compactLog
- vercel.json
- Roster.tsx
- libsql.ts
- LibsqlStatement
- auth.test.ts
- Statement
- Props
- serve-node.ts
- scenery_above_table
- visibility-browser.test.tsx
- RatingEventView
- loadTags
- ref_bun_test
- vite.config.ts
- worker/auth.ts
- sharing-browser.test.tsx
- me-profile.test.ts
- identity.ts
- Build
- Player
- Guest mode never loads the workspace
- A squash can delete almost the whole match log
- react
- _confirm_score
- Improvements — Teammaker — 2026-11-27
- Reconcile the README with the current tree
- Preserve places when editing a placement event
- Adjustments bypass the 1000-event cap
- balance.ts
- Stop recomputing every player's history
- package.json
- profile.ts
- build
- Repository guidance
- roster-controls-browser.test.tsx
- visibility.test.ts
- ServerTests
- Database
- bookmarks.test.ts
- Improvements — Teammaker — 2026-11-29
- TagsDialog
- SkillPicker.tsx
- FullRoster
- Props
- Props
- gallery.test.ts
- MyGroups.tsx
- DomNode

## God Nodes (most connected - your core abstractions)
1. `App()` - 91 edges
2. `createApp()` - 90 edges
3. `createApp()` - 45 edges
4. `Roster()` - 28 edges
5. `solve()` - 28 edges
6. `registerGoogleRoutes()` - 27 edges
7. `Player` - 26 edges
8. `RivalsImport()` - 26 edges
9. `Build()` - 23 edges
10. `analyzeImage()` - 23 edges

## Surprising Connections (you probably didn't know these)
- `Guest mode vs shared` --references--> `Store`  [INFERRED]
  README.md → src/client/store.ts
- `Limits of this pass` --references--> `Database`  [INFERRED]
  docs/improvements/2026-11-29/findings.md → src/worker/db.ts
- `Changes` --references--> `Database`  [INFERRED]
  docs/improvements/2026-11-29/plans/03-adjustment-rev.md → src/worker/db.ts
- `Evidence` --references--> `Database`  [INFERRED]
  docs/improvements/2026-11-29/plans/03-adjustment-rev.md → src/worker/db.ts
- `Deploying to Vercel` --references--> `Database`  [INFERRED]
  README.md → src/worker/db.ts

## Import Cycles
- None detected.

## Communities (111 total, 12 thin omitted)

### Community 0 - "createApp"
Cohesion: 0.10
Nodes (25): applyPlayerRequest(), appOrigin(), authMode(), countOwnedGroups(), createApp(), createGroup(), ensureGroupForUser(), ensureSchema() (+17 more)

### Community 1 - "problem"
Cohesion: 0.11
Nodes (31): Approach, api(), GroupSettingsDialog(), remove(), save(), JoinGroupDialog(), submitClaim(), submitCreate() (+23 more)

### Community 2 - "captures.py"
Cohesion: 0.08
Nodes (20): _actual_winner(), apply_transform(), Capture, _capture_names(), CaptureReport, _expected_team(), format_capture(), format_summary() (+12 more)

### Community 3 - "lab.ts"
Cohesion: 0.23
Nodes (11): baseName(), Capture, Counts, lines, log(), NAMES, record(), run() (+3 more)

### Community 4 - "Profile.tsx"
Cohesion: 0.12
Nodes (18): CHART, eloChart(), Link, percent(), PlayerLink(), PlayerProfile(), plural(), Props (+10 more)

### Community 5 - "Roster.tsx"
Cohesion: 0.18
Nodes (7): ChevronsIcon(), parseNames(), Roster(), addBulk(), commitDetails(), commitElo(), editorKeyDown()

### Community 6 - "Matches.tsx"
Cohesion: 0.10
Nodes (23): cloneTeams(), emptyTeams(), formatWhen(), Matches(), addRandom(), addTracked(), remove(), reset() (+15 more)

### Community 7 - "elo.ts"
Cohesion: 0.08
Nodes (37): args, db, proposedK, AdjustEventView, AdjustInput, AdjustOutcome, DEFAULT_K_FACTOR, ELO_MAX (+29 more)

### Community 8 - "layout.ts"
Cohesion: 0.09
Nodes (37): analyze(), bandBox(), bands(), centreY(), classify(), cluster(), clusterCentre(), colorRuns() (+29 more)

### Community 9 - "AccountMenu.tsx"
Cohesion: 0.21
Nodes (14): AccountMenu(), nameOf(), MePage(), visibilityLabel(), signInHref(), signOutHref(), BookmarkedGroup, GroupMember (+6 more)

### Community 10 - "pipeline.py"
Cohesion: 0.09
Nodes (16): crop(), damage_column(), ScoreRead, analyze_image(), _centre_y(), _issue(), _offset(), _read_score() (+8 more)

### Community 11 - "session.ts"
Cohesion: 0.08
Nodes (50): hono, defaultGoogleDeps, ExchangeInput, GoogleDeps, Handshake, handshakeCookie(), JWKS, redirectUri() (+42 more)

### Community 12 - "App"
Cohesion: 0.08
Nodes (36): Approach, Evidence, api(), App(), addTag(), createGroupAction(), deleteGroupAction(), deleteTag() (+28 more)

### Community 13 - "rosterView.ts"
Cohesion: 0.16
Nodes (12): chooseSort(), EMPTY_FILTER, readAll(), readRosterView(), writeAll(), writeRosterSort(), writeRosterView(), context (+4 more)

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
Cohesion: 0.13
Nodes (15): dependencies, @freebuff/auth@0.1.0, hono@^4.13.0, @hono/node-server@^2.1.11, jose@^6.2.17, @libsql/client@^0.18.0, @paddleocr/paddleocr-js@^0.4.2, react@^19.2.0 (+7 more)

### Community 19 - "profile.ts"
Cohesion: 0.17
Nodes (4): api(), row(), api(), row()

### Community 20 - "connections-browser.test.tsx"
Cohesion: 0.06
Nodes (42): A failed live reload is reported as an update and never retried, Changes, Desired behaviour, Out of scope, Problem, Risks and rollback, Verification, api() (+34 more)

### Community 21 - "TextLine"
Cohesion: 0.09
Nodes (9): _bbox(), _clamp(), EngineUnavailable, _from_ocr(), _from_predict(), PaddleTextReader, TextReader, create_server() (+1 more)

### Community 22 - "app.ts"
Cohesion: 0.06
Nodes (85): eventFormula(), isKFactor(), priorMatchCounts(), replay(), usesProvisionalK(), viewsFromOutcomes(), ROLE_IDS, cleanText() (+77 more)

### Community 23 - "app.test.ts"
Cohesion: 0.11
Nodes (22): MatchRoster, RATING_FORMULA, app, Breakdown, call(), DATA_ROUTES, groupFor(), groupIds (+14 more)

### Community 24 - "store.ts"
Cohesion: 0.10
Nodes (27): Changes, Approach, Changes, Desired behaviour, Evidence, Guest rating changes are discarded, Out of scope, Problem (+19 more)

### Community 25 - "rivals-browser.test.tsx"
Cohesion: 0.14
Nodes (18): button(), cleanScan, click(), env, issueScan, OcrMode, openImport(), pasteScreenshot() (+10 more)

### Community 26 - "ocr.mjs"
Cohesion: 0.12
Nodes (10): child, OCR, probe, python, ROOT, TARGETS, VENV, clean() (+2 more)

### Community 27 - "db.ts"
Cohesion: 0.11
Nodes (29): clampElo(), skillFromElo(), foldProfile(), normalizeTags(), asString(), backfill, backfillIdentities(), bootstrap() (+21 more)

### Community 28 - "rivals.ts"
Cohesion: 0.06
Nodes (65): percent(), Props, RivalsImport(), acceptFile(), cancelScan(), chooseFile(), clearPreview(), reset() (+57 more)

### Community 29 - "my-groups-browser.test.tsx"
Cohesion: 0.08
Nodes (27): api(), asUser(), bodyText(), ButtonLike, Clickable, DomNode, env, findBookmark() (+19 more)

### Community 30 - "image.ts"
Cohesion: 0.16
Nodes (15): Box, decodeScreenshot(), DEFAULT_MAX_BYTES, DEFAULT_MAX_DIMENSION, DEFAULT_MIN_DIMENSION, JPEG_MAGIC, PNG_MAGIC, ScanFailure (+7 more)

### Community 31 - "types.ts"
Cohesion: 0.05
Nodes (33): Assumptions worth checking before implementation, Decisions taken (user answers, 2026-11-30), Group visibility, gallery and user profiles — overview, Non-goals, Shared plumbing, The three levels, Changes, Desired behaviour (+25 more)

### Community 32 - "roles.ts"
Cohesion: 0.19
Nodes (12): byId, Role, ROLE_COUNT, RoleCoverage, roleCoverage(), roleGapScore(), roleLabel(), roleMask() (+4 more)

### Community 33 - "balance.ts"
Cohesion: 0.11
Nodes (19): started, suite, tagged, time(), wall, byRoleFirst(), byTightness(), now() (+11 more)

### Community 34 - "index.js"
Cohesion: 0.14
Nodes (18): estimateRandomElo(), expectationsFromStrengths(), filePlayerRequest(), guestCookie(), isPlacement(), knownAverage(), linkableAccount(), loadPlayerEmailList() (+10 more)

### Community 35 - "customTeams-browser.test.tsx"
Cohesion: 0.19
Nodes (5): happy-dom@^21.0.4, happy-dom, RoundConfig, win, win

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
Cohesion: 0.13
Nodes (14): _clean_number(), DamageColumn, _digits(), _join(), parse_row(), read_score_number(), RowText, TextLine (+6 more)

### Community 40 - "package.json"
Cohesion: 0.14
Nodes (14): devDependencies, @cloudflare/workers-types@^5.20261019.0, miniflare@5.20261110.0-beta, @types/bun@^1.3.0, @types/react-dom@^19.2.0, typescript@^5.9.0, vite@^8.3.0, @vitejs/plugin-react@^6.1.0 (+6 more)

### Community 41 - "localState.ts"
Cohesion: 0.30
Nodes (15): Approach, importLegacyRounds(), legacyTag(), read(), readCollapsed(), readGuestTags(), readLocalRounds(), readSitOuts() (+7 more)

### Community 42 - "customTeams.ts"
Cohesion: 0.29
Nodes (8): assignPlayer(), BuilderMode, emptyTeams(), reconcileTeams(), resizeTeams(), teamOfPlayer(), unassignPlayer(), players

### Community 43 - "Bound the match-log payload"
Cohesion: 0.17
Nodes (12): Approach, Bound the match-log payload, Desired behaviour, Evidence, Open questions, Out of scope, Phase 1 — stop refetching the whole log for one adjustment, Phase 2 — window the detail and move the aggregate to the server (+4 more)

### Community 44 - "balance.ts"
Cohesion: 0.10
Nodes (28): scope, WorkerRequest, WorkerResponse, pending, WorkerRequest, WorkerResponse, indexPairRules(), SolverOptions (+20 more)

### Community 45 - "normalizeBaseline"
Cohesion: 0.12
Nodes (16): API, Current limits, Data model, Deploying to Vercel, Guarantees and limits, Guest mode vs shared, How optimizing works, How the balancing works (+8 more)

### Community 46 - "guard.ts"
Cohesion: 0.30
Nodes (11): GroupRole, appOrigin(), ensureSchema(), loadGroupAccess(), roleFor(), Authenticate, groupGuard(), GuestResolver (+3 more)

### Community 47 - "scripts"
Cohesion: 0.15
Nodes (13): scripts, build, build:api, build:vercel, dev, ocr:captures, ocr:serve, ocr:test (+5 more)

### Community 48 - "refine_rows"
Cohesion: 0.22
Nodes (7): _cluster_centre(), _drop_clipped(), refine_rows(), Row, _row_pitch(), _text_clusters(), RowRefinementTests

### Community 49 - "groups.test.ts"
Cohesion: 0.15
Nodes (15): resolveGuest(), loadInvite(), hashInviteToken(), GUEST_COOKIE, guestCookie(), readGuestToken(), addTag(), app (+7 more)

### Community 50 - "Requests.tsx"
Cohesion: 0.19
Nodes (11): Claim, ClaimPayload, ConnectDialog(), submit(), JoinSource(), problem(), RequestsDialog(), run() (+3 more)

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
Cohesion: 0.16
Nodes (4): decode(), ImageError, sniff_type(), FailureTests

### Community 56 - "remoteStore"
Cohesion: 0.29
Nodes (4): json(), remoteStore(), playerList(), request()

### Community 58 - "profile.test.ts"
Cohesion: 0.29
Nodes (4): MatchPlayerResult, match(), Seat, seat()

### Community 59 - "libsql.test.ts"
Cohesion: 0.22
Nodes (6): app, call(), DATA_ROUTES, groupByEnv, groupFor(), groupPath()

### Community 60 - "compactLog"
Cohesion: 0.22
Nodes (14): compactLog(), countEvents(), eventFormula(), getKFactor(), getLegacyK(), loadEmailMap(), loadEvents(), loadPlayers() (+6 more)

### Community 61 - "vercel.json"
Cohesion: 0.20
Nodes (9): maxDuration, buildCommand, functions, api/index.js, headers, installCommand, outputDirectory, rewrites (+1 more)

### Community 62 - "Roster.tsx"
Cohesion: 0.23
Nodes (15): GridIcon(), PersonIcon(), DEFAULT_VIEW, FIELD_LABELS, filterActive(), filterPlayers(), ROSTER_FIELDS, RosterDensity (+7 more)

### Community 64 - "LibsqlStatement"
Cohesion: 0.14
Nodes (6): connectDatabase(), createLibsqlDatabase(), databaseFromExecutor(), LibsqlDatabase, LibsqlStatement, readEnv()

### Community 65 - "auth.test.ts"
Cohesion: 0.17
Nodes (13): Database, clean(), GoogleProfile, IdentityUser, linkableAccount(), NEW_ACCOUNT_PREFIX, resolveIdentity(), upsertUser() (+5 more)

### Community 66 - "Statement"
Cohesion: 0.13
Nodes (5): Executor, LibsqlDatabase, LibsqlStatement, toRecord(), Statement

### Community 68 - "serve-node.ts"
Cohesion: 0.24
Nodes (6): bunSqliteExecutor(), createBunSqliteDatabase(), app, env, server, databaseFromExecutor()

### Community 70 - "visibility-browser.test.tsx"
Cohesion: 0.10
Nodes (21): api(), asUser(), bodyText(), ButtonLike, Clickable, env, Field, findButton() (+13 more)

### Community 72 - "RatingEventView"
Cohesion: 0.27
Nodes (8): Findings, Evidence, Findings, RatingEventView, playerHistory(), PlayerHistoryEntry, sparklinePoints(), events

### Community 73 - "loadTags"
Cohesion: 0.22
Nodes (9): accumulate(), deriveProfile(), emptyBaseline(), foldProfile(), foldProfileBaselines(), loadGroupDetail(), loadPlayerProfile(), loadProfileBaseline() (+1 more)

### Community 74 - "ref_bun_test"
Cohesion: 0.29
Nodes (7): CustomArrangement, customArrangement(), Arrangement, arrangementSpread(), spreadFromSums(), expectationsFromStrengths(), teamStrength()

### Community 75 - "vite.config.ts"
Cohesion: 0.39
Nodes (5): @cloudflare/vite-plugin@^1.64.0, @cloudflare/vite-plugin, vite, @vitejs/plugin-react, ocrAliases

### Community 76 - "worker/auth.ts"
Cohesion: 0.13
Nodes (23): @freebuff/auth, app, config, connectDatabase(), environment(), handler(), readEnv(), createLibsqlDatabase() (+15 more)

### Community 77 - "sharing-browser.test.tsx"
Cohesion: 0.17
Nodes (9): RivalsScan, currentUser, env, root, rootHost, runtime, text(), waitFor() (+1 more)

### Community 78 - "me-profile.test.ts"
Cohesion: 0.33
Nodes (8): app, base(), call(), createGroup(), joinWithPlayer(), represented(), Row, runtime

### Community 79 - "identity.ts"
Cohesion: 0.15
Nodes (12): Anti-goals, Approaches, Constraints, Decided by the user, Goals, My calls, Non-goals, Roster layout: roomy rows and a readable rename editor (+4 more)

### Community 80 - "Build"
Cohesion: 0.21
Nodes (8): Build(), generate(), optimizeTeams(), toleranceHint(), ensureWorker(), optimizeInWorker(), request(), solveInWorker()

### Community 82 - "Player"
Cohesion: 0.27
Nodes (8): BenchCounts, matchSitOutCounts(), savedRoundSitOutCounts(), sitOutCounts(), Player, Round, adjustment, players

### Community 83 - "Guest mode never loads the workspace"
Cohesion: 0.20
Nodes (9): Approach, Desired behaviour, Evidence, Guest mode never loads the workspace, Open questions, Out of scope, Problem, Risks and rollback (+1 more)

### Community 84 - "A squash can delete almost the whole match log"
Cohesion: 0.20
Nodes (10): A squash can delete almost the whole match log, Approach, Changes, Desired behaviour, Evidence, Open questions, Out of scope, Problem (+2 more)

### Community 85 - "react"
Cohesion: 0.21
Nodes (8): react, Props, DragState, DropTarget, PressOptions, sameTarget(), targetAt(), usePlayerDrag()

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

### Community 91 - "balance.ts"
Cohesion: 0.14
Nodes (16): bruteMinSpread(), walk(), cases, Player, PairRuleSync, syncPairRules(), Candidate, IndexedPair (+8 more)

### Community 92 - "Stop recomputing every player's history"
Cohesion: 0.25
Nodes (8): Approach, Changes, Desired behaviour, Out of scope, Problem, Risks and rollback, Stop recomputing every player's history, Verification

### Community 93 - "package.json"
Cohesion: 0.22
Nodes (8): onnxruntime-web@^1.31.1, @types/react@^19.2.0, name, private, type, version, onnxruntime-web, @types/react

### Community 94 - "profile.ts"
Cohesion: 0.10
Nodes (29): normalizeBaseline(), RatingOutcome, accumulate(), Accumulated, copyBaseline(), count(), deriveProfile(), emptyBaseline() (+21 more)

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
Cohesion: 0.29
Nodes (7): Carried over, still open, Checks run, Improvements — Teammaker — 2026-11-29, Limits of this pass, Plans written, What this project is, Where I would start

### Community 103 - "TagsDialog"
Cohesion: 0.53
Nodes (5): TagsDialog(), draftFor(), run(), saveAndClose(), update()

### Community 104 - "SkillPicker.tsx"
Cohesion: 0.40
Nodes (3): LEVELS, Props, SkillPicker()

### Community 105 - "FullRoster"
Cohesion: 0.39
Nodes (6): FullRoster(), dropOn(), moveBy(), moveOnto(), orderPlayers(), reconcileOrder()

### Community 108 - "gallery.test.ts"
Cohesion: 0.16
Nodes (11): miniflare, parseJoinToken(), app, runtime, app, call(), Card, createGroup() (+3 more)

### Community 109 - "MyGroups.tsx"
Cohesion: 0.19
Nodes (18): chipLabel(), day(), Gallery(), plural(), problem(), BookmarkIcon(), BookmarkButton(), day() (+10 more)

## Knowledge Gaps
- **12 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@freebuff/auth` connect `worker/auth.ts` to `index.js`, `session.ts`, `guard.ts`, `package.json`, `app.ts`, `package.json`?**
  _High betweenness centrality (0.043) - this node is a cross-community bridge._
- **Are the 22 inferred relationships involving `App()` (e.g. with `Approach` and `initialJoinToken()`) actually correct?**
  _`App()` has 22 INFERRED edges - model-reasoned connections that need verification._
- **Should `createApp` be split into smaller, more focused modules?**
  _Cohesion score 0.10333333333333333 - nodes in this community are weakly interconnected._
- **Why does `hono` connect `session.ts` to `index.js`, `guard.ts`, `package.json`, `app.ts`, `package.json`?**
  _High betweenness centrality (0.035) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `createApp()` (e.g. with `.batch()` and `.prepare()`) actually correct?**
  _`createApp()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `problem` be split into smaller, more focused modules?**
  _Cohesion score 0.10810810810810811 - nodes in this community are weakly interconnected._
- **Why does `clampElo()` connect `db.ts` to `balance.ts`, `Roster.tsx`, `elo.ts`, `balance.ts`, `app.ts`, `store.ts`, `balance.ts`, `Roster.tsx`?**
  _High betweenness centrality (0.028) - this node is a cross-community bridge._