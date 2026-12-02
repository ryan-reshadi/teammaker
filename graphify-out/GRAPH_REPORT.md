# Graph Report - teammaker  (2026-12-02)

## Corpus Check
- 168 files · ~253,931 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 11 file(s) not represented in the graph (top: (none) 5, .jsonc 3, .tar 2)

## Summary
- 2501 nodes · 5339 edges · 140 communities (125 shown, 15 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 203 edges (avg confidence: 0.88)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `3359117b`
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
- elo.ts
- layout.ts
- rosterView.ts
- pipeline.py
- session.ts
- App.tsx
- Roster.tsx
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
- signInHref
- test_pipeline.py
- package.json
- localState.ts
- Improvements — Teammaker — 2026-11-27
- Player
- balance.ts
- normalizeBaseline
- guard.ts
- scripts
- refine_rows
- ref_bun_test
- types.ts
- presentation.test.ts
- registerGoogleRoutes
- _confirm_score
- Handler
- decode
- rosterView.test.ts
- Props
- profile.test.ts
- libsql.test.ts
- compactLog
- vercel.json
- FullRoster
- libsql.ts
- LibsqlStatement
- profile.ts
- Statement
- Props
- serve-node.ts
- scenery_above_table
- visibility-browser.test.tsx
- character
- loadTags
- remoteStore
- vite.config.ts
- animations
- sharing-browser.test.tsx
- A failed live reload is reported as an update and never retried
- identity.ts
- Build.tsx
- gallery.test.ts
- solver_truth.ts
- A squash can delete almost the whole match log
- react
- customTeams.ts
- client/realtime.ts
- Reconcile the README with the current tree
- Preserve places when editing a placement event
- Adjustments bypass the 1000-event cap
- balance.ts
- Stop recomputing every player's history
- resolution
- Profile.tsx
- TagsDialog
- Repository guidance
- roster-controls-browser.test.tsx
- visibility.test.ts
- ServerTests
- Guest mode never loads the workspace
- normalizeBaseline
- Improvements — Teammaker — 2026-11-29
- environment
- worker/auth.ts
- SkillPicker.tsx
- Props
- Props
- ui
- MyGroups.tsx
- DomNode
- items
- generate-image.ts
- Props
- providerSettings
- template
- generate-import-files.ts
- pack-spritesheet.ts
- appOrigin
- variables
- bookmarks.test.ts
- groups.test.ts
- realtime.test.ts
- An elo edit announces a revision before the adjustment exists
- pixel-art-templates.json
- templates
- colorPalette
- godotSettings
- promptModifiers
- process-sprite.ts
- Clickable
- exampleStyleGuide
- _confirm_score
- namingConventions
- server.js
- variables
- consistency
- connectRealtime
- run
- walk

## God Nodes (most connected - your core abstractions)
1. `createApp()` - 97 edges
2. `App()` - 96 edges
3. `createApp()` - 52 edges
4. `Roster()` - 33 edges
5. `solve()` - 28 edges
6. `RivalsImport()` - 27 edges
7. `registerGoogleRoutes()` - 27 edges
8. `Player` - 26 edges
9. `Build()` - 24 edges
10. `run()` - 23 edges

## Surprising Connections (you probably didn't know these)
- `Approach` --references--> `loadWorkspace()`  [INFERRED]
  docs/improvements/2026-11-29/plans/02-live-reload-retry.md → src/client/App.tsx
- `Evidence` --references--> `loadWorkspace()`  [INFERRED]
  docs/improvements/2026-11-29/plans/02-live-reload-retry.md → src/client/App.tsx
- `Guest mode vs shared` --references--> `Store`  [INFERRED]
  README.md → src/client/store.ts
- `Considered and rejected` --references--> `scanRivals()`  [INFERRED]
  docs/improvements/2026-11-27/findings.md → src/client/store.ts
- `Findings` --references--> `playerHistory()`  [INFERRED]
  docs/improvements/2026-11-27/findings.md → src/shared/history.ts

## Import Cycles
- None detected.

## Communities (140 total, 15 thin omitted)

### Community 0 - "index.js"
Cohesion: 0.11
Nodes (33): applyPlayerRequest(), call(), countOwnedGroups(), createApp(), createGroup(), ensureGroupForUser(), filePlayerRequest(), findEvent() (+25 more)

### Community 1 - "problem"
Cohesion: 0.19
Nodes (21): api(), GroupSettingsDialog(), remove(), save(), JoinGroupDialog(), submitClaim(), submitCreate(), JoinPanel() (+13 more)

### Community 2 - "captures.py"
Cohesion: 0.08
Nodes (20): _actual_winner(), apply_transform(), Capture, _capture_names(), CaptureReport, _expected_team(), format_capture(), format_summary() (+12 more)

### Community 3 - "lab.ts"
Cohesion: 0.23
Nodes (11): baseName(), Capture, Counts, lines, log(), NAMES, record(), run() (+3 more)

### Community 4 - "app.ts"
Cohesion: 0.06
Nodes (67): normalizeTags(), ROLE_IDS, cleanText(), AppliedRequest, BaseRow, Claim, ClaimDraft, countEvents() (+59 more)

### Community 5 - "live-sync-browser.test.tsx"
Cohesion: 0.11
Nodes (19): api(), asUser(), bodyText(), DomNode, env, Field, mount(), Mounted (+11 more)

### Community 6 - "Matches.tsx"
Cohesion: 0.09
Nodes (25): cloneTeams(), emptyTeams(), formatWhen(), Matches(), addRandom(), addTracked(), remove(), reset() (+17 more)

### Community 7 - "elo.ts"
Cohesion: 0.07
Nodes (40): args, db, proposedK, AdjustEventView, AdjustInput, AdjustOutcome, clampElo(), DEFAULT_K_FACTOR (+32 more)

### Community 8 - "layout.ts"
Cohesion: 0.09
Nodes (37): analyze(), bandBox(), bands(), centreY(), classify(), cluster(), clusterCentre(), colorRuns() (+29 more)

### Community 9 - "rosterView.ts"
Cohesion: 0.22
Nodes (16): chooseSort(), DEFAULT_VIEW, FIELD_LABELS, filterPlayers(), readAll(), readRosterView(), ROSTER_FIELDS, RosterDensity (+8 more)

### Community 10 - "pipeline.py"
Cohesion: 0.10
Nodes (15): crop(), damage_column(), ScoreRead, analyze_image(), _centre_y(), _issue(), _offset(), _read_score() (+7 more)

### Community 11 - "session.ts"
Cohesion: 0.07
Nodes (54): googleCredentials(), ExchangeInput, freebuffSignOut(), GoogleDeps, Handshake, handshakeCookie(), JWKS, redirectUri() (+46 more)

### Community 12 - "App.tsx"
Cohesion: 0.07
Nodes (36): api(), App(), addTag(), createGroupAction(), deleteGroupAction(), deleteTag(), finishJoin(), renameTag() (+28 more)

### Community 13 - "Roster.tsx"
Cohesion: 0.11
Nodes (18): ChevronsIcon(), GridIcon(), PersonIcon(), parseNames(), Roster(), addBulk(), commitDetails(), commitElo() (+10 more)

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
Nodes (21): dependencies, @freebuff/auth@0.1.0, hono@^4.13.0, @hono/node-server@^2.1.11, jose@^6.2.17, @libsql/client@^0.18.0, onnxruntime-web@^1.31.1, @paddleocr/paddleocr-js@^0.4.2 (+13 more)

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
Cohesion: 0.13
Nodes (38): eventFormula(), isKFactor(), replay(), skillFromElo(), foldProfile(), viewsFromOutcomes(), applyPlayerRequest(), compactLog() (+30 more)

### Community 23 - "app.test.ts"
Cohesion: 0.10
Nodes (23): MatchRoster, RATING_FORMULA, app, Breakdown, call(), DATA_ROUTES, groupFor(), groupIds (+15 more)

### Community 24 - "store.ts"
Cohesion: 0.13
Nodes (20): Approach, Changes, Desired behaviour, Evidence, Guest rating changes are discarded, Out of scope, Problem, Risks and rollback (+12 more)

### Community 25 - "rivals-browser.test.tsx"
Cohesion: 0.14
Nodes (18): button(), cleanScan, click(), env, issueScan, OcrMode, openImport(), pasteScreenshot() (+10 more)

### Community 26 - "ocr.mjs"
Cohesion: 0.12
Nodes (10): child, OCR, probe, python, ROOT, TARGETS, VENV, clean() (+2 more)

### Community 27 - "db.ts"
Cohesion: 0.12
Nodes (23): asString(), backfill, backfillIdentities(), bootstrap(), Database, ensureColumns(), ensureGroupColumns(), GROUP_COLUMNS (+15 more)

### Community 28 - "rivals.ts"
Cohesion: 0.06
Nodes (64): percent(), Props, RivalsImport(), acceptFile(), cancelScan(), chooseFile(), clearPreview(), reset() (+56 more)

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
Cohesion: 0.12
Nodes (18): started, suite, tagged, time(), wall, byTightness(), now(), solve() (+10 more)

### Community 34 - "rateMatch"
Cohesion: 0.20
Nodes (10): estimateRandomElo(), expectationsFromStrengths(), isPlacement(), knownAverage(), median(), placementScores(), provisionalK(), rateMatch() (+2 more)

### Community 35 - ".fetch"
Cohesion: 0.19
Nodes (13): bucket(), digest(), encoder, fetch(), FreebuffRealtime, input(), json(), origin() (+5 more)

### Community 36 - "rivals-layout.test.ts"
Cohesion: 0.13
Nodes (12): cleanNumber(), DamageColumn, damageColumn(), digits(), handleTail(), Hsv, join(), parseRow() (+4 more)

### Community 37 - "reader.ts"
Cohesion: 0.18
Nodes (11): Bitmap, toImageData(), TextLine, TextReader, bbox(), BrowserTextReader, clamp(), DEFAULT_MODELS (+3 more)

### Community 38 - "signInHref"
Cohesion: 0.36
Nodes (8): AccountMenu(), nameOf(), MePage(), visibilityLabel(), signInHref(), signOutHref(), RepresentedPlayer, Session

### Community 39 - "test_pipeline.py"
Cohesion: 0.18
Nodes (9): DamageColumn, _join(), parse_row(), RowText, Reading a failure, Real RIVALS captures, Running it, The sidecar (+1 more)

### Community 40 - "package.json"
Cohesion: 0.13
Nodes (15): devDependencies, @cloudflare/workers-types@^5.20261019.0, @types/bun@^1.3.0, @types/react@^19.2.0, @types/react-dom@^19.2.0, typescript@^5.9.0, vite@^8.3.0, @vitejs/plugin-react@^6.1.0 (+7 more)

### Community 41 - "localState.ts"
Cohesion: 0.23
Nodes (19): Approach, importLegacyRounds(), legacyTag(), read(), readAddFormFolded(), readCollapsed(), readGuestTags(), readLocalRounds() (+11 more)

### Community 42 - "Improvements — Teammaker — 2026-11-27"
Cohesion: 0.20
Nodes (10): Backlog, Checks run, Considered and rejected, Findings, Improvements — Teammaker — 2026-11-27, Limits of this pass, Plans written, What this project is (+2 more)

### Community 43 - "Player"
Cohesion: 0.12
Nodes (20): Approach, Bound the match-log payload, Desired behaviour, Evidence, Open questions, Out of scope, Phase 1 — stop refetching the whole log for one adjustment, Phase 2 — window the detail and move the aggregate to the server (+12 more)

### Community 44 - "balance.ts"
Cohesion: 0.13
Nodes (22): scope, WorkerRequest, WorkerResponse, indexPairRules(), SolverRequest, byScore(), Candidate, movedPlayers() (+14 more)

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

### Community 49 - "ref_bun_test"
Cohesion: 0.19
Nodes (12): miniflare@5.20261110.0-beta, miniflare, app, runtime, app, base(), call(), createGroup() (+4 more)

### Community 50 - "types.ts"
Cohesion: 0.08
Nodes (32): Approach, NewGroupDialog(), submit(), VISIBILITY_CHOICES, CaretDownIcon(), Claim, ClaimPayload, ConnectDialog() (+24 more)

### Community 51 - "presentation.test.ts"
Cohesion: 0.29
Nodes (7): Props, ResultStatus(), coverageText(), describeSolveResult(), SolvePresentation, SolveResult, renderResult()

### Community 52 - "registerGoogleRoutes"
Cohesion: 0.13
Nodes (22): accountsCookie(), allowRequest(), clearCookie(), clientKey(), cookie(), currentUser(), forgetAccount(), freebuffSignOut() (+14 more)

### Community 53 - "_confirm_score"
Cohesion: 0.13
Nodes (14): CPU speed, Docker, `GET /health`, Injecting a reader, Interface, Limitations, Pipeline, `POST /scan` (+6 more)

### Community 55 - "decode"
Cohesion: 0.16
Nodes (4): decode(), ImageError, sniff_type(), FailureTests

### Community 56 - "rosterView.test.ts"
Cohesion: 0.22
Nodes (6): EMPTY_FILTER, context, ranks, roster, tagged, tags

### Community 58 - "profile.test.ts"
Cohesion: 0.18
Nodes (8): MatchPlayerResult, deriveProfile(), percent(), rank(), match(), profileOf(), Seat, seat()

### Community 59 - "libsql.test.ts"
Cohesion: 0.22
Nodes (6): app, call(), DATA_ROUTES, groupByEnv, groupFor(), groupPath()

### Community 60 - "compactLog"
Cohesion: 0.27
Nodes (12): compactLog(), countEvents(), eventFormula(), getKFactor(), getLegacyK(), loadEvents(), makeRoom(), matchViews() (+4 more)

### Community 61 - "vercel.json"
Cohesion: 0.20
Nodes (9): maxDuration, buildCommand, functions, api/index.js, headers, installCommand, outputDirectory, rewrites (+1 more)

### Community 62 - "FullRoster"
Cohesion: 0.39
Nodes (6): FullRoster(), dropOn(), moveBy(), moveOnto(), orderPlayers(), reconcileOrder()

### Community 64 - "LibsqlStatement"
Cohesion: 0.14
Nodes (6): connectDatabase(), createLibsqlDatabase(), databaseFromExecutor(), LibsqlDatabase, LibsqlStatement, readEnv()

### Community 65 - "profile.ts"
Cohesion: 0.10
Nodes (21): RatingOutcome, accumulate(), Accumulated, copyBaseline(), emptyBaseline(), findPlayer(), PlayerProfile, PlayerProfileResponse (+13 more)

### Community 66 - "Statement"
Cohesion: 0.13
Nodes (5): Executor, LibsqlDatabase, LibsqlStatement, toRecord(), Statement

### Community 68 - "serve-node.ts"
Cohesion: 0.24
Nodes (6): bunSqliteExecutor(), createBunSqliteDatabase(), app, env, server, databaseFromExecutor()

### Community 70 - "visibility-browser.test.tsx"
Cohesion: 0.11
Nodes (20): api(), asUser(), bodyText(), ButtonLike, env, Field, findButton(), mount() (+12 more)

### Community 72 - "character"
Cohesion: 0.15
Nodes (17): prompt, variables, attack, description, hurt, idle, walk, prompt (+9 more)

### Community 73 - "loadTags"
Cohesion: 0.20
Nodes (10): accumulate(), deriveProfile(), emptyBaseline(), foldProfile(), foldProfileBaselines(), loadGroupDetail(), loadMemberPlayers(), loadPlayerProfile() (+2 more)

### Community 74 - "remoteStore"
Cohesion: 0.27
Nodes (4): json(), remoteStore(), playerList(), request()

### Community 75 - "vite.config.ts"
Cohesion: 0.39
Nodes (5): @cloudflare/vite-plugin@^1.64.0, @cloudflare/vite-plugin, vite, @vitejs/plugin-react, ocrAliases

### Community 76 - "animations"
Cohesion: 0.12
Nodes (17): attack, death, hurt, idle, fps, frames, loop, fps (+9 more)

### Community 77 - "sharing-browser.test.tsx"
Cohesion: 0.12
Nodes (11): happy-dom@^21.0.4, happy-dom, win, currentUser, env, root, rootHost, runtime (+3 more)

### Community 78 - "A failed live reload is reported as an update and never retried"
Cohesion: 0.22
Nodes (8): A failed live reload is reported as an update and never retried, Approach, Desired behaviour, Evidence, Out of scope, Problem, Risks and rollback, Verification

### Community 79 - "identity.ts"
Cohesion: 0.15
Nodes (12): Anti-goals, Approaches, Constraints, Decided by the user, Goals, My calls, Non-goals, Roster layout: roomy rows and a readable rename editor (+4 more)

### Community 80 - "Build.tsx"
Cohesion: 0.13
Nodes (19): Build(), generate(), optimizeTeams(), countRoles(), TeamColumn(), toleranceHint(), OptimizeGoals(), ensureWorker() (+11 more)

### Community 82 - "gallery.test.ts"
Cohesion: 0.38
Nodes (6): app, call(), Card, createGroup(), gallery(), runtime

### Community 83 - "solver_truth.ts"
Cohesion: 0.40
Nodes (5): bruteMinSpread(), walk(), cases, Player, teamSizes()

### Community 84 - "A squash can delete almost the whole match log"
Cohesion: 0.20
Nodes (10): A squash can delete almost the whole match log, Approach, Changes, Desired behaviour, Evidence, Open questions, Out of scope, Problem (+2 more)

### Community 85 - "react"
Cohesion: 0.09
Nodes (19): react, TEAM_COLORS, teamColor(), DropDock(), Props, formatWhen(), History(), Props (+11 more)

### Community 86 - "customTeams.ts"
Cohesion: 0.22
Nodes (15): assignPlayer(), BuilderMode, CustomArrangement, customArrangement(), emptyTeams(), reconcileTeams(), resizeTeams(), teamOfPlayer() (+7 more)

### Community 87 - "client/realtime.ts"
Cohesion: 0.15
Nodes (11): connectRealtime(), open(), retire(), schedule(), Message, named(), Options, PresenceMember (+3 more)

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
Cohesion: 0.12
Nodes (15): PairRuleSync, syncPairRules(), Arrangement, byRoleFirst(), Candidate, IndexedPair, movedPlayers(), PairRule (+7 more)

### Community 92 - "Stop recomputing every player's history"
Cohesion: 0.22
Nodes (9): Approach, Changes, Desired behaviour, Evidence, Out of scope, Problem, Risks and rollback, Stop recomputing every player's history (+1 more)

### Community 93 - "resolution"
Cohesion: 0.13
Nodes (16): aspectRatio, resolution, type, typeOptions, backgrounds, characters, tiles, artStyle (+8 more)

### Community 94 - "Profile.tsx"
Cohesion: 0.21
Nodes (13): CHART, eloChart(), Link, percent(), PlayerLink(), PlayerProfile(), plural(), record() (+5 more)

### Community 95 - "TagsDialog"
Cohesion: 0.53
Nodes (5): TagsDialog(), draftFor(), run(), saveAndClose(), update()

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
Cohesion: 0.15
Nodes (12): Approach, Changes, Desired behaviour, Evidence, Guest mode never loads the workspace, Open questions, Out of scope, Problem (+4 more)

### Community 101 - "normalizeBaseline"
Cohesion: 0.39
Nodes (8): normalizeBaseline(), count(), finite(), normalizeBaseline(), readMark(), readRival(), readTallies(), readTeammate()

### Community 102 - "Improvements — Teammaker — 2026-11-29"
Cohesion: 0.25
Nodes (8): Carried over, still open, Checks run, Findings, Improvements — Teammaker — 2026-11-29, Limits of this pass, Plans written, What this project is, Where I would start

### Community 103 - "environment"
Cohesion: 0.13
Nodes (15): description, platform, prop, tile, prompt, variables, prompt, variables (+7 more)

### Community 104 - "worker/auth.ts"
Cohesion: 0.14
Nodes (20): @freebuff/auth, app, config, connectDatabase(), environment(), handler(), readEnv(), createLibsqlDatabase() (+12 more)

### Community 105 - "SkillPicker.tsx"
Cohesion: 0.40
Nodes (3): LEVELS, Props, SkillPicker()

### Community 108 - "ui"
Cohesion: 0.14
Nodes (14): prompt, variables, prompt, variables, prompt, variables, ui, button (+6 more)

### Community 109 - "MyGroups.tsx"
Cohesion: 0.19
Nodes (18): chipLabel(), day(), Gallery(), plural(), problem(), BookmarkIcon(), BookmarkButton(), day() (+10 more)

### Community 111 - "items"
Cohesion: 0.17
Nodes (13): prompt, variables, prompt, variables, collectible, consumable, description, weapon (+5 more)

### Community 112 - "generate-image.ts"
Cohesion: 0.24
Nodes (12): generateDalle(), generateFal(), generateImage(), generateReplicate(), GenerationOptions, GenerationResult, getDefaultModel(), main() (+4 more)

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
Cohesion: 0.22
Nodes (10): appOrigin(), authMode(), ensureSchema(), googleCredentials(), groupGuard(), isLocalPreview(), loadGroupAccess(), preflight() (+2 more)

### Community 119 - "variables"
Cohesion: 0.24
Nodes (10): prompt, variables, prompt, variables, basic, boss, description, enemy (+2 more)

### Community 120 - "bookmarks.test.ts"
Cohesion: 0.27
Nodes (8): app, Bookmark, call(), createGroup(), Group, invite(), list(), runtime

### Community 121 - "groups.test.ts"
Cohesion: 0.16
Nodes (16): Env, call(), hub(), mintRealtimeTicket(), publishGroupRev(), realtimeRoom(), RealtimeTicket, addTag() (+8 more)

### Community 122 - "realtime.test.ts"
Cohesion: 0.22
Nodes (7): app, call(), groupFor(), published, realtime, runtime, tickets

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

### Community 134 - "namingConventions"
Cohesion: 0.33
Nodes (6): characters, examples, items, tiles, ui, namingConventions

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

## Knowledge Gaps
- **15 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@freebuff/auth` connect `worker/auth.ts` to `index.js`, `app.ts`, `session.ts`, `guard.ts`, `package.json`?**
  _High betweenness centrality (0.039) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `createApp()` (e.g. with `.batch()` and `.prepare()`) actually correct?**
  _`createApp()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `index.js` be split into smaller, more focused modules?**
  _Cohesion score 0.10510510510510511 - nodes in this community are weakly interconnected._
- **Why does `App()` connect `App.tsx` to `problem`, `live-sync-browser.test.tsx`, `Matches.tsx`, `Roster.tsx`, `connections-browser.test.tsx`, `store.ts`, `rivals-browser.test.tsx`, `my-groups-browser.test.tsx`, `signInHref`, `localState.ts`, `Player`, `types.ts`, `FullRoster`, `visibility-browser.test.tsx`, `sharing-browser.test.tsx`, `Build.tsx`, `react`, `customTeams.ts`, `client/realtime.ts`, `balance.ts`, `Profile.tsx`, `TagsDialog`, `MyGroups.tsx`?**
  _High betweenness centrality (0.033) - this node is a cross-community bridge._
- **Are the 24 inferred relationships involving `App()` (e.g. with `Approach` and `initialJoinToken()`) actually correct?**
  _`App()` has 24 INFERRED edges - model-reasoned connections that need verification._
- **Should `captures.py` be split into smaller, more focused modules?**
  _Cohesion score 0.07764705882352942 - nodes in this community are weakly interconnected._
- **Why does `hono` connect `guard.ts` to `index.js`, `package.json`, `session.ts`, `app.ts`?**
  _High betweenness centrality (0.032) - this node is a cross-community bridge._