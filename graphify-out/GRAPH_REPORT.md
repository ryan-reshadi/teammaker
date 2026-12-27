# Graph Report - teammaker  (2026-12-27)

## Corpus Check
- 191 files · ~295,826 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 11 file(s) not represented in the graph (top: (none) 5, .jsonc 3, .tar 2)

## Summary
- 2740 nodes · 5995 edges · 146 communities (132 shown, 14 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 219 edges (avg confidence: 0.88)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `153e295f`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- index.js
- problem
- captures.py
- lab.ts
- app.ts
- live-sync-browser.test.tsx
- Matches.tsx
- libsql.test.ts
- layout.ts
- rosterView.test.ts
- pipeline.py
- google.ts
- App
- elo.ts
- pipeline.ts
- test_pipeline.py
- compilerOptions
- layout.py
- package.json
- profile.ts
- connections-browser.test.tsx
- TextLine
- migrate-elo.ts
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
- rateMatch
- .fetch
- rivals-layout.test.ts
- reader.ts
- Roster
- test_pipeline.py
- package.json
- localState.ts
- Env
- Bound the match-log payload
- balance.ts
- normalizeBaseline
- rosterView.ts
- scripts
- refine_rows
- ref_bun_test
- types.ts
- Build.tsx
- registerGoogleRoutes
- _confirm_score
- Handler
- MatchIntelligence.tsx
- App.tsx
- Props
- profile.test.ts
- groups.ts
- compactLog
- vercel.json
- matchBatch.ts
- Roster.tsx
- LibsqlStatement
- profile.ts
- MatchWorkbench.tsx
- Props
- FullRoster
- Improvements — Teammaker — 2026-11-29
- visibility-browser.test.tsx
- character
- loadTags
- solve
- vite.config.ts
- animations
- auth.test.ts
- decode
- identity.ts
- remoteStore
- MatchWorkbench
- bench.test.ts
- A squash can delete almost the whole match log
- teamColor
- customTeams.ts
- client/realtime.ts
- Reconcile the README with the current tree
- Preserve places when editing a placement event
- Adjustments bypass the 1000-event cap
- profiles.ts
- Stop recomputing every player's history
- resolution
- Profile.tsx
- groups.test.ts
- Repository guidance
- roster-controls-browser.test.tsx
- visibility.test.ts
- ServerTests
- Guest mode never loads the workspace
- normalizeBaseline
- sharing-browser.test.tsx
- environment
- guard.ts
- ref_bun_test
- Props
- Props
- ui
- MyGroups.tsx
- worker/auth.ts
- items
- generate-image.ts
- Guest rating changes are discarded
- providerSettings
- template
- generate-import-files.ts
- pack-spritesheet.ts
- appOrigin
- variables
- bookmarks.test.ts
- Props
- settleExchange
- An elo edit announces a revision before the adjustment exists
- pixel-art-templates.json
- templates
- colorPalette
- godotSettings
- promptModifiers
- process-sprite.ts
- scenery_above_table
- exampleStyleGuide
- _confirm_score
- playerDrag.ts
- namingConventions
- limit.ts
- server.js
- variables
- consistency
- connectRealtime
- run
- walk
- worker/realtime.ts
- pairRules.ts
- Props
- Improvements — Teammaker — 2026-11-29

## God Nodes (most connected - your core abstractions)
1. `App()` - 103 edges
2. `createApp()` - 103 edges
3. `createApp()` - 56 edges
4. `Player` - 36 edges
5. `Roster()` - 35 edges
6. `Build()` - 30 edges
7. `solve()` - 29 edges
8. `react` - 28 edges
9. `Matches()` - 27 edges
10. `RivalsImport()` - 27 edges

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

## Communities (146 total, 14 thin omitted)

### Community 0 - "index.js"
Cohesion: 0.10
Nodes (34): appendEvent(), applyPlayerRequest(), call(), countOwnedGroups(), createApp(), createGroup(), ensureGroupForUser(), filePlayerRequest() (+26 more)

### Community 1 - "problem"
Cohesion: 0.12
Nodes (28): api(), GroupSettingsDialog(), remove(), save(), submitClaim(), submitCreate(), JoinPanel(), accept() (+20 more)

### Community 2 - "captures.py"
Cohesion: 0.08
Nodes (20): _actual_winner(), apply_transform(), Capture, _capture_names(), CaptureReport, _expected_team(), format_capture(), format_summary() (+12 more)

### Community 3 - "lab.ts"
Cohesion: 0.23
Nodes (11): baseName(), Capture, Counts, lines, log(), NAMES, record(), run() (+3 more)

### Community 4 - "app.ts"
Cohesion: 0.07
Nodes (68): normalizeTags(), cleanText(), appendEvent(), AppliedRequest, applyPlayerRequest(), BaseRow, Claim, ClaimDraft (+60 more)

### Community 5 - "live-sync-browser.test.tsx"
Cohesion: 0.11
Nodes (19): api(), asUser(), bodyText(), DomNode, env, Field, mount(), Mounted (+11 more)

### Community 6 - "Matches.tsx"
Cohesion: 0.11
Nodes (27): cloneTeams(), emptyTeams(), formatWhen(), MatchEntry, Matches(), addRandom(), addTracked(), applyK() (+19 more)

### Community 7 - "libsql.test.ts"
Cohesion: 0.06
Nodes (24): bunSqliteExecutor(), createBunSqliteDatabase(), databaseFromExecutor(), Executor, LibsqlClient, LibsqlDatabase, LibsqlStatement, Result (+16 more)

### Community 8 - "layout.ts"
Cohesion: 0.09
Nodes (37): analyze(), bandBox(), bands(), centreY(), classify(), cluster(), clusterCentre(), colorRuns() (+29 more)

### Community 9 - "rosterView.test.ts"
Cohesion: 0.16
Nodes (12): chooseSort(), EMPTY_FILTER, readAll(), readRosterView(), writeAll(), writeRosterSort(), writeRosterView(), context (+4 more)

### Community 10 - "pipeline.py"
Cohesion: 0.10
Nodes (15): crop(), damage_column(), ScoreRead, analyze_image(), _centre_y(), _issue(), _offset(), _read_score() (+7 more)

### Community 11 - "google.ts"
Cohesion: 0.10
Nodes (38): defaultGoogleDeps, ExchangeInput, GoogleDeps, Handshake, handshakeCookie(), JWKS, redirectUri(), registerGoogleRoutes() (+30 more)

### Community 12 - "App"
Cohesion: 0.12
Nodes (18): Approach, api(), App(), addTag(), createGroupAction(), deleteGroupAction(), deleteTag(), finishJoin() (+10 more)

### Community 13 - "elo.ts"
Cohesion: 0.06
Nodes (48): Approach, compare(), equal, formulas, mean(), occasionalGames, schedule(), varied (+40 more)

### Community 14 - "pipeline.ts"
Cohesion: 0.13
Nodes (25): cropBitmap(), upscaleBitmap(), Row, sameScoreBox(), scoreRegions(), TeamColor, toHsv(), analyzeImage() (+17 more)

### Community 15 - "test_pipeline.py"
Cohesion: 0.07
Nodes (14): read_score_number(), scan_image(), TextLine, build(), FakeReader, _font(), _frac(), DocumentTests (+6 more)

### Community 16 - "compilerOptions"
Cohesion: 0.08
Nodes (21): compilerOptions, types, extends, include, compilerOptions, jsx, lib, module (+13 more)

### Community 17 - "layout.py"
Cohesion: 0.10
Nodes (21): analyze(), _band_box(), _bands(), _classify(), _clean_number(), _cluster(), _color_runs(), _column_spans() (+13 more)

### Community 18 - "package.json"
Cohesion: 0.12
Nodes (17): dependencies, @freebuff/auth@0.1.0, hono@^4.13.0, @hono/node-server@^2.1.11, jose@^6.2.17, @libsql/client@^0.18.0, onnxruntime-web@^1.31.1, @paddleocr/paddleocr-js@^0.4.2 (+9 more)

### Community 19 - "profile.ts"
Cohesion: 0.17
Nodes (4): api(), row(), api(), row()

### Community 20 - "connections-browser.test.tsx"
Cohesion: 0.06
Nodes (43): A failed live reload is reported as an update and never retried, Changes, Desired behaviour, Evidence, Out of scope, Problem, Risks and rollback, Verification (+35 more)

### Community 21 - "TextLine"
Cohesion: 0.09
Nodes (9): _bbox(), _clamp(), EngineUnavailable, _from_ocr(), _from_predict(), PaddleTextReader, TextReader, create_server() (+1 more)

### Community 22 - "migrate-elo.ts"
Cohesion: 0.13
Nodes (24): convert(), Event, Group, groupsWithMatches(), migrateElo(), plan(), checkRow(), Player (+16 more)

### Community 23 - "app.test.ts"
Cohesion: 0.10
Nodes (24): FLAT_K_FORMULA, MatchRoster, RATING_FORMULA, app, Breakdown, call(), DATA_ROUTES, groupFor() (+16 more)

### Community 24 - "store.ts"
Cohesion: 0.12
Nodes (19): Changes, Changes, Changes, cleanTags(), createGuestStore(), createStore(), localKey(), localStore() (+11 more)

### Community 25 - "rivals-browser.test.tsx"
Cohesion: 0.14
Nodes (18): button(), cleanScan, click(), env, issueScan, OcrMode, openImport(), pasteScreenshot() (+10 more)

### Community 26 - "ocr.mjs"
Cohesion: 0.10
Nodes (13): child, OCR, probe, python, ROOT, TARGETS, VENV, clean() (+5 more)

### Community 27 - "db.ts"
Cohesion: 0.18
Nodes (15): asString(), backfill, backfillIdentities(), bootstrap(), ensureColumns(), ensureGroupColumns(), GROUP_COLUMNS, groupIndexes (+7 more)

### Community 28 - "rivals.ts"
Cohesion: 0.06
Nodes (63): percent(), RivalsImport(), acceptFile(), cancelScan(), chooseFile(), clearPreview(), reset(), runScan() (+55 more)

### Community 29 - "my-groups-browser.test.tsx"
Cohesion: 0.08
Nodes (27): api(), asUser(), bodyText(), ButtonLike, Clickable, DomNode, env, findBookmark() (+19 more)

### Community 30 - "image.ts"
Cohesion: 0.16
Nodes (15): Box, decodeScreenshot(), DEFAULT_MAX_BYTES, DEFAULT_MAX_DIMENSION, DEFAULT_MIN_DIMENSION, JPEG_MAGIC, PNG_MAGIC, ScanFailure (+7 more)

### Community 31 - "types.ts"
Cohesion: 0.06
Nodes (31): Assumptions worth checking before implementation, Decisions taken (user answers, 2026-11-30), Group visibility, gallery and user profiles — overview, Non-goals, Shared plumbing, The three levels, Desired behaviour, Problem (+23 more)

### Community 32 - "roles.ts"
Cohesion: 0.18
Nodes (13): byId, Role, ROLE_COUNT, RoleCoverage, roleCoverage(), roleGapScore(), roleLabel(), roleMask() (+5 more)

### Community 33 - "balance.ts"
Cohesion: 0.07
Nodes (30): bruteMinSpread(), walk(), cases, Player, Props, Arrangement, arrangementSpread(), Candidate (+22 more)

### Community 34 - "rateMatch"
Cohesion: 0.20
Nodes (12): estimateRandomElo(), expectationsFromStrengths(), isPlacement(), knownAverage(), median(), placementScores(), provisionalK(), rateConserved() (+4 more)

### Community 35 - ".fetch"
Cohesion: 0.19
Nodes (13): bucket(), digest(), encoder, fetch(), FreebuffRealtime, input(), json(), origin() (+5 more)

### Community 36 - "rivals-layout.test.ts"
Cohesion: 0.13
Nodes (12): cleanNumber(), DamageColumn, damageColumn(), digits(), handleTail(), Hsv, join(), parseRow() (+4 more)

### Community 37 - "reader.ts"
Cohesion: 0.18
Nodes (11): Bitmap, toImageData(), TextLine, TextReader, bbox(), BrowserTextReader, clamp(), DEFAULT_MODELS (+3 more)

### Community 38 - "Roster"
Cohesion: 0.11
Nodes (10): PersonIcon(), Roster(), applyElo(), commitDetails(), commitElo(), editorKeyDown(), toggleAddForm(), LEVELS (+2 more)

### Community 39 - "test_pipeline.py"
Cohesion: 0.18
Nodes (9): DamageColumn, _join(), parse_row(), RowText, Reading a failure, Real RIVALS captures, Running it, The sidecar (+1 more)

### Community 40 - "package.json"
Cohesion: 0.11
Nodes (22): devDependencies, @cloudflare/workers-types@^5.20261019.0, happy-dom@^21.0.4, miniflare@5.20261110.0-beta, @types/bun@^1.3.0, @types/react@^19.2.0, @types/react-dom@^19.2.0, typescript@^5.9.0 (+14 more)

### Community 41 - "localState.ts"
Cohesion: 0.21
Nodes (24): Approach, importLegacyRounds(), legacyTag(), readableRound(), readAddFormFolded(), readCollapsed(), readGroupMap(), readGuestTags() (+16 more)

### Community 42 - "Env"
Cohesion: 0.11
Nodes (17): miniflare, Env, app, runtime, app, call(), Card, createGroup() (+9 more)

### Community 43 - "Bound the match-log payload"
Cohesion: 0.17
Nodes (12): Approach, Bound the match-log payload, Desired behaviour, Evidence, Open questions, Out of scope, Phase 1 — stop refetching the whole log for one adjustment, Phase 2 — window the detail and move the aggregate to the server (+4 more)

### Community 44 - "balance.ts"
Cohesion: 0.09
Nodes (32): scope, WorkerRequest, WorkerResponse, ensureWorker(), optimizeInWorker(), pending, request(), solveInWorker() (+24 more)

### Community 45 - "normalizeBaseline"
Cohesion: 0.12
Nodes (16): API, Current limits, Data model, Deploying to Vercel, Guarantees and limits, Guest mode vs shared, How optimizing works, How the balancing works (+8 more)

### Community 46 - "rosterView.ts"
Cohesion: 0.28
Nodes (11): DEFAULT_VIEW, FIELD_LABELS, filterPlayers(), ROSTER_FIELDS, RosterDensity, RosterField, RosterSort, RosterView (+3 more)

### Community 47 - "scripts"
Cohesion: 0.15
Nodes (13): scripts, build, build:api, build:vercel, dev, ocr:captures, ocr:serve, ocr:test (+5 more)

### Community 48 - "refine_rows"
Cohesion: 0.22
Nodes (7): _cluster_centre(), _drop_clipped(), refine_rows(), Row, _row_pitch(), _text_clusters(), RowRefinementTests

### Community 49 - "ref_bun_test"
Cohesion: 0.33
Nodes (8): app, base(), call(), createGroup(), joinWithPlayer(), represented(), Row, runtime

### Community 50 - "types.ts"
Cohesion: 0.08
Nodes (35): react, AccountMenu(), nameOf(), JoinGroupDialog(), VISIBILITY_CHOICES, CaretDownIcon(), MatchIntelligence(), MePage() (+27 more)

### Community 51 - "Build.tsx"
Cohesion: 0.10
Nodes (26): Build(), generate(), optimizeTeams(), countRoles(), TeamColumn(), toleranceHint(), formatWhen(), History() (+18 more)

### Community 52 - "registerGoogleRoutes"
Cohesion: 0.11
Nodes (25): accountsCookie(), allowRequest(), authMode(), clearCookie(), clientKey(), cookie(), currentUser(), forgetAccount() (+17 more)

### Community 53 - "_confirm_score"
Cohesion: 0.13
Nodes (14): CPU speed, Docker, `GET /health`, Injecting a reader, Interface, Limitations, Pipeline, `POST /scan` (+6 more)

### Community 55 - "MatchIntelligence.tsx"
Cohesion: 0.07
Nodes (31): download(), PairTable(), percent(), Props, range(), rate(), RatingChart(), RatingDetails() (+23 more)

### Community 56 - "App.tsx"
Cohesion: 0.10
Nodes (22): initialJoinToken(), profilePath(), ProfileRoute, readExploreRoute(), readGroupsRoute(), readMeRoute(), readProfileRoute(), roleName() (+14 more)

### Community 58 - "profile.test.ts"
Cohesion: 0.18
Nodes (8): MatchPlayerResult, deriveProfile(), percent(), rank(), match(), profileOf(), Seat, seat()

### Community 59 - "groups.ts"
Cohesion: 0.09
Nodes (24): Approach, Changes, ROLE_IDS, GroupDetail, GroupRole, GroupSummary, base64url(), BookmarkRow (+16 more)

### Community 60 - "compactLog"
Cohesion: 0.24
Nodes (13): compactLog(), countEvents(), eventFormula(), getKFactor(), getLegacyK(), loadEvents(), makeRoom(), matchViews() (+5 more)

### Community 61 - "vercel.json"
Cohesion: 0.20
Nodes (9): maxDuration, buildCommand, functions, api/index.js, headers, installCommand, outputDirectory, rewrites (+1 more)

### Community 62 - "matchBatch.ts"
Cohesion: 0.13
Nodes (27): BatchMatch, csv(), fields(), folded(), indexBatchHistory(), indexResults(), remember(), MAX_BATCH_BYTES (+19 more)

### Community 63 - "Roster.tsx"
Cohesion: 0.20
Nodes (12): Evidence, Findings, ChevronsIcon(), GridIcon(), parseNames(), filterActive(), RosterFilter, RatingEventView (+4 more)

### Community 64 - "LibsqlStatement"
Cohesion: 0.14
Nodes (6): connectDatabase(), createLibsqlDatabase(), databaseFromExecutor(), LibsqlDatabase, LibsqlStatement, readEnv()

### Community 65 - "profile.ts"
Cohesion: 0.10
Nodes (21): RatingOutcome, accumulate(), Accumulated, copyBaseline(), emptyBaseline(), findPlayer(), PlayerProfile, PlayerProfileResponse (+13 more)

### Community 66 - "MatchWorkbench.tsx"
Cohesion: 0.12
Nodes (12): Props, Delivery, groupRevision(), GroupWrites, UncertainWrite, WriteConflict, request(), MAX_EVENTS (+4 more)

### Community 68 - "FullRoster"
Cohesion: 0.39
Nodes (6): FullRoster(), dropOn(), moveBy(), moveOnto(), orderPlayers(), reconcileOrder()

### Community 69 - "Improvements — Teammaker — 2026-11-29"
Cohesion: 0.29
Nodes (7): Carried over, still open, Checks run, Improvements — Teammaker — 2026-11-29, Limits of this pass, Plans written, What this project is, Where I would start

### Community 70 - "visibility-browser.test.tsx"
Cohesion: 0.08
Nodes (22): api(), asUser(), bodyText(), ButtonLike, Clickable, DomNode, env, Field (+14 more)

### Community 72 - "character"
Cohesion: 0.15
Nodes (17): prompt, variables, attack, description, hurt, idle, walk, prompt (+9 more)

### Community 73 - "loadTags"
Cohesion: 0.20
Nodes (10): accumulate(), deriveProfile(), emptyBaseline(), foldProfile(), foldProfileBaselines(), loadGroupDetail(), loadMemberPlayers(), loadPlayerProfile() (+2 more)

### Community 74 - "solve"
Cohesion: 0.15
Nodes (17): started, suite, tagged, time(), wall, byRoleFirst(), byTightness(), now() (+9 more)

### Community 75 - "vite.config.ts"
Cohesion: 0.39
Nodes (5): @cloudflare/vite-plugin@^1.64.0, @cloudflare/vite-plugin, vite, @vitejs/plugin-react, ocrAliases

### Community 76 - "animations"
Cohesion: 0.12
Nodes (17): attack, death, hurt, idle, fps, frames, loop, fps (+9 more)

### Community 77 - "auth.test.ts"
Cohesion: 0.13
Nodes (16): clean(), GoogleProfile, IdentityUser, linkableAccount(), NEW_ACCOUNT_PREFIX, resolveIdentity(), upsertUser(), ACCOUNTS_COOKIE (+8 more)

### Community 78 - "decode"
Cohesion: 0.16
Nodes (4): decode(), ImageError, sniff_type(), FailureTests

### Community 79 - "identity.ts"
Cohesion: 0.15
Nodes (12): Anti-goals, Approaches, Constraints, Decided by the user, Goals, My calls, Non-goals, Roster layout: roomy rows and a readable rename editor (+4 more)

### Community 80 - "remoteStore"
Cohesion: 0.25
Nodes (3): json(), remoteStore(), playerList()

### Community 82 - "MatchWorkbench"
Cohesion: 0.21
Nodes (10): count(), MatchWorkbench(), checkOlder(), commit(), editSeat(), preview(), refresh(), update() (+2 more)

### Community 83 - "bench.test.ts"
Cohesion: 0.31
Nodes (6): BenchCounts, matchSitOutCounts(), savedRoundSitOutCounts(), sitOutCounts(), adjustment, players

### Community 84 - "A squash can delete almost the whole match log"
Cohesion: 0.20
Nodes (10): A squash can delete almost the whole match log, Approach, Changes, Desired behaviour, Evidence, Open questions, Out of scope, Problem (+2 more)

### Community 85 - "teamColor"
Cohesion: 0.13
Nodes (10): TEAM_COLORS, teamColor(), DropDock(), Props, OptimizeGoals(), Props, SessionPlanner(), generate() (+2 more)

### Community 86 - "customTeams.ts"
Cohesion: 0.24
Nodes (12): assignPlayer(), BuilderMode, compareTeams(), CustomArrangement, customArrangement(), emptyTeams(), reconcileTeams(), resizeTeams() (+4 more)

### Community 87 - "client/realtime.ts"
Cohesion: 0.11
Nodes (15): connectionIdOf(), connectRealtime(), emitPresence(), open(), retire(), schedule(), Message, Options (+7 more)

### Community 88 - "Reconcile the README with the current tree"
Cohesion: 0.22
Nodes (9): Approach, Changes, Desired behaviour, Evidence, Out of scope, Problem, Reconcile the README with the current tree, Risks and rollback (+1 more)

### Community 89 - "Preserve places when editing a placement event"
Cohesion: 0.22
Nodes (9): Approach, Changes, Desired behaviour, Evidence, Out of scope, Preserve places when editing a placement event, Problem, Risks and rollback (+1 more)

### Community 90 - "Adjustments bypass the 1000-event cap"
Cohesion: 0.22
Nodes (9): Adjustments bypass the 1000-event cap, Approach, Changes, Desired behaviour, Evidence, Out of scope, Problem, Risks and rollback (+1 more)

### Community 91 - "profiles.ts"
Cohesion: 0.33
Nodes (9): foldProfile(), parseTags(), loadTags(), mapTag(), foldProfileBaselines(), loadPlayerProfile(), loadProfileBaseline(), ProfilePlayerRow (+1 more)

### Community 92 - "Stop recomputing every player's history"
Cohesion: 0.25
Nodes (8): Approach, Changes, Desired behaviour, Out of scope, Problem, Risks and rollback, Stop recomputing every player's history, Verification

### Community 93 - "resolution"
Cohesion: 0.13
Nodes (16): aspectRatio, resolution, type, typeOptions, backgrounds, characters, tiles, artStyle (+8 more)

### Community 94 - "Profile.tsx"
Cohesion: 0.21
Nodes (13): CHART, eloChart(), Link, percent(), PlayerLink(), PlayerProfile(), plural(), record() (+5 more)

### Community 95 - "groups.test.ts"
Cohesion: 0.31
Nodes (9): addTag(), app, base(), call(), createGroup(), Group, GroupTagView, invite() (+1 more)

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

### Community 102 - "sharing-browser.test.tsx"
Cohesion: 0.18
Nodes (8): currentUser, env, root, rootHost, runtime, text(), waitFor(), win

### Community 103 - "environment"
Cohesion: 0.13
Nodes (15): description, platform, prop, tile, prompt, variables, prompt, variables (+7 more)

### Community 104 - "guard.ts"
Cohesion: 0.16
Nodes (21): @freebuff/auth, hono, appOrigin(), ensureSchema(), bumpRev(), loadGroupAccess(), roleFor(), digest() (+13 more)

### Community 105 - "ref_bun_test"
Cohesion: 0.11
Nodes (11): lineupDraft(), snapshot(), claimOwnRevision(), SolverTeam, MAX_MATCH_TEAMS, RoundConfig, win, roster (+3 more)

### Community 108 - "ui"
Cohesion: 0.14
Nodes (14): prompt, variables, prompt, variables, prompt, variables, ui, button (+6 more)

### Community 109 - "MyGroups.tsx"
Cohesion: 0.17
Nodes (19): chipLabel(), day(), Gallery(), plural(), problem(), BookmarkIcon(), BookmarkButton(), day() (+11 more)

### Community 110 - "worker/auth.ts"
Cohesion: 0.14
Nodes (21): app, config, connectDatabase(), environment(), handler(), readEnv(), createLibsqlDatabase(), DEV_SECURITY_HEADERS (+13 more)

### Community 111 - "items"
Cohesion: 0.17
Nodes (13): prompt, variables, prompt, variables, collectible, consumable, description, weapon (+5 more)

### Community 112 - "generate-image.ts"
Cohesion: 0.24
Nodes (12): generateDalle(), generateFal(), generateImage(), generateReplicate(), GenerationOptions, GenerationResult, getDefaultModel(), main() (+4 more)

### Community 113 - "Guest rating changes are discarded"
Cohesion: 0.25
Nodes (8): Desired behaviour, Evidence, Guest rating changes are discarded, Out of scope, Problem, Risks and rollback, Verification, applyPatch()

### Community 114 - "providerSettings"
Cohesion: 0.17
Nodes (12): quality, size, style, model, dalle, fal, fallback, preferred (+4 more)

### Community 115 - "template"
Cohesion: 0.17
Nodes (12): characters, global, items, artists, games, moodBoard, palettes, template (+4 more)

### Community 116 - "generate-import-files.ts"
Cohesion: 0.27
Nodes (11): generateForDirectory(), generateImportContent(), generateImportFile(), generateUID(), IMPORT_PRESETS, ImportOptions, ImportResult, main() (+3 more)

### Community 117 - "pack-spritesheet.ts"
Cohesion: 0.26
Nodes (11): expandGlob(), FrameInfo, main(), nextPowerOfTwo(), PackOptions, PackResult, packSpritesheet(), parseArgs() (+3 more)

### Community 118 - "appOrigin"
Cohesion: 0.33
Nodes (7): appOrigin(), ensureSchema(), groupGuard(), loadGroupAccess(), preflight(), roleFor(), sessionGuard()

### Community 119 - "variables"
Cohesion: 0.24
Nodes (10): prompt, variables, prompt, variables, basic, boss, description, enemy (+2 more)

### Community 120 - "bookmarks.test.ts"
Cohesion: 0.27
Nodes (8): app, Bookmark, call(), createGroup(), Group, invite(), list(), runtime

### Community 123 - "An elo edit announces a revision before the adjustment exists"
Cohesion: 0.22
Nodes (9): An elo edit announces a revision before the adjustment exists, Approach, Changes, Desired behaviour, Evidence, Out of scope, Problem, Risks and rollback (+1 more)

### Community 124 - "pixel-art-templates.json"
Cohesion: 0.22
Nodes (8): baseModifiers, background, quality, style, description, negativePrompt, $schema, version

### Community 125 - "templates"
Cohesion: 0.22
Nodes (9): description, explosion, particle, prompt, prompt, variables, templates, effects (+1 more)

### Community 126 - "colorPalette"
Cohesion: 0.31
Nodes (9): accent, description, maxColors, primary, reference, skin, type, colorPalette (+1 more)

### Community 127 - "godotSettings"
Cohesion: 0.22
Nodes (9): compression, filterMode, fixAlphaBorder, mipmaps, projectSettings, defaultTextureFilter, stretchAspect, stretchMode (+1 more)

### Community 128 - "promptModifiers"
Cohesion: 0.29
Nodes (8): promptModifiers, characters, enemies, environment, global, items, ui, promptModifiers

### Community 129 - "process-sprite.ts"
Cohesion: 0.39
Nodes (7): main(), parseArgs(), printHelp(), ProcessOptions, ProcessResult, processSprite(), readPngDimensions()

### Community 131 - "exampleStyleGuide"
Cohesion: 0.29
Nodes (6): description, exampleStyleGuide, description, projectName, $schema, version

### Community 133 - "playerDrag.ts"
Cohesion: 0.39
Nodes (5): DragState, PressOptions, sameTarget(), targetAt(), usePlayerDrag()

### Community 134 - "namingConventions"
Cohesion: 0.33
Nodes (6): characters, examples, items, tiles, ui, namingConventions

### Community 135 - "limit.ts"
Cohesion: 0.39
Nodes (6): allowRequest(), Bucket, buckets, clientKey(), HostPlatform, hostPlatform()

### Community 136 - "server.js"
Cohesion: 0.70
Nodes (4): call(), createRealtimeTicket(), hub(), publishRealtime()

### Community 137 - "variables"
Cohesion: 0.50
Nodes (5): variables, effect_description, frame, total_frames, variables

### Community 138 - "consistency"
Cohesion: 0.40
Nodes (5): characterSheets, highlights, lighting, outlines, consistency

### Community 140 - "run"
Cohesion: 0.50
Nodes (4): run, fps, frames, loop

### Community 141 - "walk"
Cohesion: 0.50
Nodes (4): walk, fps, frames, loop

### Community 142 - "worker/realtime.ts"
Cohesion: 0.43
Nodes (6): call(), hub(), mintRealtimeTicket(), publishGroupRev(), realtimeRoom(), RealtimeTicket

### Community 143 - "pairRules.ts"
Cohesion: 0.47
Nodes (4): PairRuleSync, syncPairRules(), PairRule, rules

### Community 147 - "Improvements — Teammaker — 2026-11-29"
Cohesion: 0.20
Nodes (10): Backlog, Checks run, Considered and rejected, Findings, Improvements — Teammaker — 2026-11-27, Limits of this pass, Plans written, What this project is (+2 more)

## Knowledge Gaps
- **14 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `createApp()` connect `app.ts` to `live-sync-browser.test.tsx`, `libsql.test.ts`, `limit.ts`, `google.ts`, `elo.ts`, `worker/realtime.ts`, `connections-browser.test.tsx`, `migrate-elo.ts`, `app.test.ts`, `rivals-browser.test.tsx`, `ocr.mjs`, `db.ts`, `my-groups-browser.test.tsx`, `Env`, `ref_bun_test`, `groups.ts`, `Roster.tsx`, `visibility-browser.test.tsx`, `auth.test.ts`, `bench.test.ts`, `profiles.ts`, `groups.test.ts`, `visibility.test.ts`, `sharing-browser.test.tsx`, `guard.ts`, `worker/auth.ts`, `bookmarks.test.ts`?**
  _High betweenness centrality (0.039) - this node is a cross-community bridge._
- **Are the 24 inferred relationships involving `App()` (e.g. with `Approach` and `initialJoinToken()`) actually correct?**
  _`App()` has 24 INFERRED edges - model-reasoned connections that need verification._
- **Should `index.js` be split into smaller, more focused modules?**
  _Cohesion score 0.09851551956815115 - nodes in this community are weakly interconnected._
- **Why does `@freebuff/auth` connect `guard.ts` to `index.js`, `app.ts`, `package.json`, `google.ts`, `worker/auth.ts`, `package.json`?**
  _High betweenness centrality (0.031) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `createApp()` (e.g. with `.batch()` and `.prepare()`) actually correct?**
  _`createApp()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **Should `problem` be split into smaller, more focused modules?**
  _Cohesion score 0.11895161290322581 - nodes in this community are weakly interconnected._
- **Why does `client()` connect `libsql.test.ts` to `.fetch`, `app.ts`?**
  _High betweenness centrality (0.031) - this node is a cross-community bridge._