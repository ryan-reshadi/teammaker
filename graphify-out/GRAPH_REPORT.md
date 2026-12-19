# Graph Report - teammaker  (2026-12-19)

## Corpus Check
- 171 files · ~259,325 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 11 file(s) not represented in the graph (top: (none) 5, .jsonc 3, .tar 2)

## Summary
- 2533 nodes · 5434 edges · 154 communities (136 shown, 18 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 207 edges (avg confidence: 0.88)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `014954de`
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
- RivalsImport.tsx
- test_pipeline.py
- package.json
- localState.ts
- Improvements — Teammaker — 2026-11-27
- Bound the match-log payload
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
- google.ts
- Props
- profile.test.ts
- libsql.test.ts
- compactLog
- vercel.json
- groups.ts
- LibsqlClient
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
- customTeams-browser.test.tsx
- A failed live reload is reported as an update and never retried
- identity.ts
- Build
- auth.test.ts
- build
- A squash can delete almost the whole match log
- Build.tsx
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
- sharing-browser.test.tsx
- environment
- worker/auth.ts
- Roster.tsx
- Props
- Props
- ui
- MyGroups.tsx
- rivals.test.ts
- items
- generate-image.ts
- Props
- providerSettings
- template
- generate-import-files.ts
- pack-spritesheet.ts
- appOrigin
- variables
- Env
- groups.test.ts
- realtime.test.ts
- An elo edit announces a revision before the adjustment exists
- pixel-art-templates.json
- templates
- colorPalette
- godotSettings
- promptModifiers
- process-sprite.ts
- bench.test.ts
- exampleStyleGuide
- _confirm_score
- react
- namingConventions
- package.json
- server.js
- variables
- consistency
- connectRealtime
- run
- walk
- serve-node.ts
- worker/realtime.ts
- pairRules.ts
- DomNode
- rosterView.test.ts
- Improvements — Teammaker — 2026-11-29
- FullRoster
- Executor
- RolePicker.tsx
- Select
- Props
- Clickable

## God Nodes (most connected - your core abstractions)
1. `createApp()` - 98 edges
2. `App()` - 96 edges
3. `createApp()` - 53 edges
4. `Roster()` - 33 edges
5. `solve()` - 28 edges
6. `registerGoogleRoutes()` - 27 edges
7. `RivalsImport()` - 27 edges
8. `Player` - 26 edges
9. `Database` - 24 edges
10. `skillFromElo()` - 24 edges

## Surprising Connections (you probably didn't know these)
- `Phase 1 — stop refetching the whole log for one adjustment` --references--> `RatingEventView`  [INFERRED]
  docs/improvements/2026-11-27/plans/03-match-log-payload.md → src/shared/elo.ts
- `Guest mode vs shared` --references--> `Store`  [INFERRED]
  README.md → src/client/store.ts
- `Limits of this pass` --references--> `Database`  [INFERRED]
  docs/improvements/2026-11-29/findings.md → src/worker/db.ts
- `Changes` --references--> `Database`  [INFERRED]
  docs/improvements/2026-11-29/plans/03-adjustment-rev.md → src/worker/db.ts
- `Evidence` --references--> `Database`  [INFERRED]
  docs/improvements/2026-11-29/plans/03-adjustment-rev.md → src/worker/db.ts

## Import Cycles
- None detected.

## Communities (154 total, 18 thin omitted)

### Community 0 - "index.js"
Cohesion: 0.11
Nodes (33): applyPlayerRequest(), call(), countEvents(), countOwnedGroups(), createApp(), createGroup(), ensureGroupForUser(), filePlayerRequest() (+25 more)

### Community 1 - "problem"
Cohesion: 0.18
Nodes (22): api(), GroupSettingsDialog(), remove(), save(), JoinGroupDialog(), submitClaim(), submitCreate(), JoinPanel() (+14 more)

### Community 2 - "captures.py"
Cohesion: 0.08
Nodes (20): _actual_winner(), apply_transform(), Capture, _capture_names(), CaptureReport, _expected_team(), format_capture(), format_summary() (+12 more)

### Community 3 - "lab.ts"
Cohesion: 0.23
Nodes (11): baseName(), Capture, Counts, lines, log(), NAMES, record(), run() (+3 more)

### Community 4 - "app.ts"
Cohesion: 0.07
Nodes (44): AdjustInput, MatchPlayerInput, MatchTeamInput, MAX_EVENTS, ReplayResult, viewsFromOutcomes(), normalizeTags(), cleanText() (+36 more)

### Community 5 - "live-sync-browser.test.tsx"
Cohesion: 0.11
Nodes (19): api(), asUser(), bodyText(), DomNode, env, Field, mount(), Mounted (+11 more)

### Community 6 - "Matches.tsx"
Cohesion: 0.09
Nodes (25): cloneTeams(), emptyTeams(), formatWhen(), Matches(), addRandom(), addTracked(), remove(), reset() (+17 more)

### Community 7 - "elo.ts"
Cohesion: 0.06
Nodes (59): compare(), equal, formulas, mean(), occasionalGames, schedule(), varied, convert() (+51 more)

### Community 8 - "layout.ts"
Cohesion: 0.09
Nodes (37): analyze(), bandBox(), bands(), centreY(), classify(), cluster(), clusterCentre(), colorRuns() (+29 more)

### Community 9 - "rosterView.ts"
Cohesion: 0.20
Nodes (17): chooseSort(), DEFAULT_VIEW, FIELD_LABELS, filterPlayers(), readAll(), readRosterView(), ROSTER_FIELDS, RosterDensity (+9 more)

### Community 10 - "pipeline.py"
Cohesion: 0.09
Nodes (16): crop(), damage_column(), ScoreRead, analyze_image(), _centre_y(), _issue(), _offset(), _read_score() (+8 more)

### Community 11 - "session.ts"
Cohesion: 0.12
Nodes (26): AccountsClaims, accountsCookie(), base64url(), CookieOptions, decoder, encoder, fromBase64url(), hmacKey() (+18 more)

### Community 12 - "App.tsx"
Cohesion: 0.07
Nodes (35): api(), App(), addTag(), createGroupAction(), deleteGroupAction(), deleteTag(), finishJoin(), renameTag() (+27 more)

### Community 13 - "Roster.tsx"
Cohesion: 0.12
Nodes (11): ChevronsIcon(), GridIcon(), PersonIcon(), parseNames(), Roster(), addBulk(), commitDetails(), editorKeyDown() (+3 more)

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
Nodes (16): dependencies, @freebuff/auth@0.1.0, hono@^4.13.0, @hono/node-server@^2.1.11, @libsql/client@^0.18.0, onnxruntime-web@^1.31.1, @paddleocr/paddleocr-js@^0.4.2, react@^19.2.0 (+8 more)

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
Cohesion: 0.12
Nodes (37): skillFromElo(), foldProfile(), applyPlayerRequest(), createApp(), resolveGuest(), filePlayerRequest(), findEvent(), getKFactor() (+29 more)

### Community 23 - "app.test.ts"
Cohesion: 0.10
Nodes (24): FLAT_K_FORMULA, MatchRoster, RATING_FORMULA, app, Breakdown, call(), DATA_ROUTES, groupFor() (+16 more)

### Community 24 - "store.ts"
Cohesion: 0.10
Nodes (29): Changes, Approach, Changes, Desired behaviour, Evidence, Guest rating changes are discarded, Out of scope, Problem (+21 more)

### Community 25 - "rivals-browser.test.tsx"
Cohesion: 0.14
Nodes (18): button(), cleanScan, click(), env, issueScan, OcrMode, openImport(), pasteScreenshot() (+10 more)

### Community 26 - "ocr.mjs"
Cohesion: 0.15
Nodes (8): child, OCR, probe, python, ROOT, TARGETS, VENV, clean()

### Community 27 - "db.ts"
Cohesion: 0.17
Nodes (16): asString(), backfill, backfillIdentities(), bootstrap(), Database, ensureColumns(), ensureGroupColumns(), GROUP_COLUMNS (+8 more)

### Community 28 - "rivals.ts"
Cohesion: 0.10
Nodes (31): buildImportInput(), draftFromScan(), draftStatuses(), ImportChoice, ImportRow, issueText(), rowCandidates(), buildRivalsMatchInput() (+23 more)

### Community 29 - "my-groups-browser.test.tsx"
Cohesion: 0.11
Nodes (25): api(), asUser(), bodyText(), ButtonLike, env, findBookmark(), findButton(), findTab() (+17 more)

### Community 30 - "image.ts"
Cohesion: 0.16
Nodes (15): Box, decodeScreenshot(), DEFAULT_MAX_BYTES, DEFAULT_MAX_DIMENSION, DEFAULT_MIN_DIMENSION, JPEG_MAGIC, PNG_MAGIC, ScanFailure (+7 more)

### Community 31 - "types.ts"
Cohesion: 0.06
Nodes (31): Assumptions worth checking before implementation, Decisions taken (user answers, 2026-11-30), Group visibility, gallery and user profiles — overview, Non-goals, Shared plumbing, The three levels, Desired behaviour, Problem (+23 more)

### Community 32 - "roles.ts"
Cohesion: 0.19
Nodes (12): byId, Role, ROLE_COUNT, RoleCoverage, roleCoverage(), roleGapScore(), roleLabel(), roleMask() (+4 more)

### Community 33 - "balance.ts"
Cohesion: 0.11
Nodes (22): started, suite, tagged, time(), wall, bruteMinSpread(), walk(), cases (+14 more)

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

### Community 38 - "RivalsImport.tsx"
Cohesion: 0.12
Nodes (21): percent(), RivalsImport(), acceptFile(), cancelScan(), chooseFile(), clearPreview(), reset(), runScan() (+13 more)

### Community 39 - "test_pipeline.py"
Cohesion: 0.13
Nodes (14): _clean_number(), DamageColumn, _digits(), _join(), parse_row(), read_score_number(), RowText, TextLine (+6 more)

### Community 40 - "package.json"
Cohesion: 0.14
Nodes (14): devDependencies, miniflare@5.20261110.0-beta, @types/bun@^1.3.0, @types/react@^19.2.0, @types/react-dom@^19.2.0, typescript@^5.9.0, vite@^8.3.0, @vitejs/plugin-react@^6.1.0 (+6 more)

### Community 41 - "localState.ts"
Cohesion: 0.25
Nodes (18): Approach, importLegacyRounds(), legacyTag(), read(), readCollapsed(), readGuestTags(), readLocalRounds(), readSitOuts() (+10 more)

### Community 42 - "Improvements — Teammaker — 2026-11-27"
Cohesion: 0.20
Nodes (10): Backlog, Checks run, Considered and rejected, Findings, Improvements — Teammaker — 2026-11-27, Limits of this pass, Plans written, What this project is (+2 more)

### Community 43 - "Bound the match-log payload"
Cohesion: 0.17
Nodes (12): Approach, Bound the match-log payload, Desired behaviour, Evidence, Open questions, Out of scope, Phase 1 — stop refetching the whole log for one adjustment, Phase 2 — window the detail and move the aggregate to the server (+4 more)

### Community 44 - "balance.ts"
Cohesion: 0.09
Nodes (28): scope, WorkerRequest, WorkerResponse, pending, WorkerRequest, WorkerResponse, indexPairRules(), SolverOptions (+20 more)

### Community 45 - "normalizeBaseline"
Cohesion: 0.12
Nodes (16): API, Current limits, Data model, Deploying to Vercel, Guarantees and limits, Guest mode vs shared, How optimizing works, How the balancing works (+8 more)

### Community 46 - "guard.ts"
Cohesion: 0.26
Nodes (12): hono, appOrigin(), ensureSchema(), GroupAccess, roleFor(), AppContext, Authenticate, groupGuard() (+4 more)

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
Cohesion: 0.10
Nodes (30): AccountMenu(), nameOf(), VISIBILITY_CHOICES, visibilityLabel(), MePage(), visibilityLabel(), Claim, ClaimPayload (+22 more)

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

### Community 56 - "google.ts"
Cohesion: 0.15
Nodes (20): defaultGoogleDeps, ExchangeInput, freebuffSignOut(), GoogleDeps, Handshake, handshakeCookie(), JWKS, redirectUri() (+12 more)

### Community 58 - "profile.test.ts"
Cohesion: 0.18
Nodes (8): MatchPlayerResult, deriveProfile(), percent(), rank(), match(), profileOf(), Seat, seat()

### Community 59 - "libsql.test.ts"
Cohesion: 0.22
Nodes (6): app, call(), DATA_ROUTES, groupByEnv, groupFor(), groupPath()

### Community 60 - "compactLog"
Cohesion: 0.27
Nodes (12): compactLog(), eventFormula(), getKFactor(), getLegacyK(), loadEmailMap(), loadEvents(), loadPlayers(), matchViews() (+4 more)

### Community 61 - "vercel.json"
Cohesion: 0.20
Nodes (9): maxDuration, buildCommand, functions, api/index.js, headers, installCommand, outputDirectory, rewrites (+1 more)

### Community 62 - "groups.ts"
Cohesion: 0.09
Nodes (28): Approach, Changes, ROLE_IDS, GroupDetail, GroupRole, GroupSummary, base64url(), BookmarkRow (+20 more)

### Community 64 - "LibsqlStatement"
Cohesion: 0.14
Nodes (6): connectDatabase(), createLibsqlDatabase(), databaseFromExecutor(), LibsqlDatabase, LibsqlStatement, readEnv()

### Community 65 - "profile.ts"
Cohesion: 0.10
Nodes (21): RatingOutcome, accumulate(), Accumulated, copyBaseline(), emptyBaseline(), findPlayer(), PlayerProfile, PlayerProfileResponse (+13 more)

### Community 66 - "Statement"
Cohesion: 0.19
Nodes (3): LibsqlDatabase, LibsqlStatement, Statement

### Community 68 - "serve-node.ts"
Cohesion: 0.31
Nodes (5): bunSqliteExecutor(), createBunSqliteDatabase(), createLibsqlDatabase(), databaseFromExecutor(), Result

### Community 70 - "visibility-browser.test.tsx"
Cohesion: 0.08
Nodes (22): api(), asUser(), bodyText(), ButtonLike, Clickable, DomNode, env, Field (+14 more)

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

### Community 77 - "customTeams-browser.test.tsx"
Cohesion: 0.19
Nodes (5): happy-dom@^21.0.4, happy-dom, RoundConfig, win, win

### Community 78 - "A failed live reload is reported as an update and never retried"
Cohesion: 0.22
Nodes (8): A failed live reload is reported as an update and never retried, Approach, Desired behaviour, Evidence, Out of scope, Problem, Risks and rollback, Verification

### Community 79 - "identity.ts"
Cohesion: 0.15
Nodes (12): Anti-goals, Approaches, Constraints, Decided by the user, Goals, My calls, Non-goals, Roster layout: roomy rows and a readable rename editor (+4 more)

### Community 80 - "Build"
Cohesion: 0.21
Nodes (8): Build(), generate(), optimizeTeams(), toleranceHint(), ensureWorker(), optimizeInWorker(), request(), solveInWorker()

### Community 82 - "auth.test.ts"
Cohesion: 0.14
Nodes (15): clean(), GoogleProfile, IdentityUser, linkableAccount(), NEW_ACCOUNT_PREFIX, resolveIdentity(), upsertUser(), ACCOUNTS_COOKIE (+7 more)

### Community 83 - "build"
Cohesion: 0.21
Nodes (3): build(), _font(), _frac()

### Community 84 - "A squash can delete almost the whole match log"
Cohesion: 0.20
Nodes (10): A squash can delete almost the whole match log, Approach, Changes, Desired behaviour, Evidence, Open questions, Out of scope, Problem (+2 more)

### Community 85 - "Build.tsx"
Cohesion: 0.17
Nodes (12): TEAM_COLORS, teamColor(), countRoles(), TeamColumn(), DropDock(), Props, OptimizeGoals(), Props (+4 more)

### Community 86 - "customTeams.ts"
Cohesion: 0.16
Nodes (17): assignPlayer(), BuilderMode, CustomArrangement, customArrangement(), emptyTeams(), reconcileTeams(), resizeTeams(), teamOfPlayer() (+9 more)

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
Nodes (16): formatWhen(), History(), Props, Arrangement, Candidate, IndexedPair, movedPlayers(), selectDiverse() (+8 more)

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
Cohesion: 0.20
Nodes (9): Approach, Desired behaviour, Evidence, Guest mode never loads the workspace, Open questions, Out of scope, Problem, Risks and rollback (+1 more)

### Community 101 - "normalizeBaseline"
Cohesion: 0.39
Nodes (8): normalizeBaseline(), count(), finite(), normalizeBaseline(), readMark(), readRival(), readTallies(), readTeammate()

### Community 102 - "sharing-browser.test.tsx"
Cohesion: 0.17
Nodes (9): RivalsScan, currentUser, env, root, rootHost, runtime, text(), waitFor() (+1 more)

### Community 103 - "environment"
Cohesion: 0.13
Nodes (15): description, platform, prop, tile, prompt, variables, prompt, variables (+7 more)

### Community 104 - "worker/auth.ts"
Cohesion: 0.14
Nodes (20): @freebuff/auth, app, config, connectDatabase(), environment(), handler(), readEnv(), DEV_SECURITY_HEADERS (+12 more)

### Community 105 - "Roster.tsx"
Cohesion: 0.23
Nodes (9): LEVELS, Props, SkillPicker(), RosterFilter, RatingEventView, playerHistory(), PlayerHistoryEntry, sparklinePoints() (+1 more)

### Community 108 - "ui"
Cohesion: 0.14
Nodes (14): prompt, variables, prompt, variables, prompt, variables, ui, button (+6 more)

### Community 109 - "MyGroups.tsx"
Cohesion: 0.17
Nodes (19): chipLabel(), day(), Gallery(), plural(), problem(), BookmarkIcon(), BookmarkButton(), day() (+11 more)

### Community 110 - "rivals.test.ts"
Cohesion: 0.24
Nodes (10): choosePlayer(), edit(), markRandom(), setDamage(), setUsername(), players, row(), scan() (+2 more)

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

### Community 120 - "Env"
Cohesion: 0.12
Nodes (18): miniflare, Env, app, runtime, app, Bookmark, call(), createGroup() (+10 more)

### Community 121 - "groups.test.ts"
Cohesion: 0.31
Nodes (9): addTag(), app, base(), call(), createGroup(), Group, GroupTagView, invite() (+1 more)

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

### Community 130 - "bench.test.ts"
Cohesion: 0.31
Nodes (6): BenchCounts, matchSitOutCounts(), savedRoundSitOutCounts(), sitOutCounts(), adjustment, players

### Community 131 - "exampleStyleGuide"
Cohesion: 0.29
Nodes (6): description, exampleStyleGuide, description, projectName, $schema, version

### Community 133 - "react"
Cohesion: 0.39
Nodes (5): DragState, PressOptions, sameTarget(), targetAt(), usePlayerDrag()

### Community 134 - "namingConventions"
Cohesion: 0.33
Nodes (6): characters, examples, items, tiles, ui, namingConventions

### Community 135 - "package.json"
Cohesion: 0.22
Nodes (8): jose@^6.2.17, @cloudflare/workers-types@^5.20261019.0, name, private, type, version, @cloudflare/workers-types, jose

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

### Community 142 - "serve-node.ts"
Cohesion: 0.22
Nodes (5): port, server, app, env, server

### Community 143 - "worker/realtime.ts"
Cohesion: 0.43
Nodes (6): call(), hub(), mintRealtimeTicket(), publishGroupRev(), realtimeRoom(), RealtimeTicket

### Community 144 - "pairRules.ts"
Cohesion: 0.47
Nodes (4): PairRuleSync, syncPairRules(), PairRule, rules

### Community 146 - "rosterView.test.ts"
Cohesion: 0.22
Nodes (6): EMPTY_FILTER, context, ranks, roster, tagged, tags

### Community 147 - "Improvements — Teammaker — 2026-11-29"
Cohesion: 0.25
Nodes (8): Carried over, still open, Checks run, Findings, Improvements — Teammaker — 2026-11-29, Limits of this pass, Plans written, What this project is, Where I would start

### Community 148 - "FullRoster"
Cohesion: 0.39
Nodes (6): FullRoster(), dropOn(), moveBy(), moveOnto(), orderPlayers(), reconcileOrder()

### Community 151 - "Select"
Cohesion: 0.67
Nodes (3): CaretDownIcon(), Select(), SelectSize

## Knowledge Gaps
- **18 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@freebuff/auth` connect `worker/auth.ts` to `index.js`, `app.ts`, `package.json`, `guard.ts`, `package.json`, `google.ts`?**
  _High betweenness centrality (0.031) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `createApp()` (e.g. with `.batch()` and `.prepare()`) actually correct?**
  _`createApp()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `index.js` be split into smaller, more focused modules?**
  _Cohesion score 0.10510510510510511 - nodes in this community are weakly interconnected._
- **Why does `playerHistory()` connect `Roster.tsx` to `app.ts`, `Improvements — Teammaker — 2026-11-27`, `Roster.tsx`, `Improvements — Teammaker — 2026-11-29`, `createApp`, `Stop recomputing every player's history`?**
  _High betweenness centrality (0.029) - this node is a cross-community bridge._
- **Are the 24 inferred relationships involving `App()` (e.g. with `Approach` and `initialJoinToken()`) actually correct?**
  _`App()` has 24 INFERRED edges - model-reasoned connections that need verification._
- **Should `captures.py` be split into smaller, more focused modules?**
  _Cohesion score 0.07764705882352942 - nodes in this community are weakly interconnected._
- **Why does `createApp()` connect `createApp` to `bench.test.ts`, `app.ts`, `live-sync-browser.test.tsx`, `elo.ts`, `session.ts`, `serve-node.ts`, `worker/realtime.ts`, `connections-browser.test.tsx`, `app.test.ts`, `rivals-browser.test.tsx`, `db.ts`, `my-groups-browser.test.tsx`, `guard.ts`, `ref_bun_test`, `google.ts`, `libsql.test.ts`, `groups.ts`, `visibility-browser.test.tsx`, `auth.test.ts`, `visibility.test.ts`, `sharing-browser.test.tsx`, `worker/auth.ts`, `Roster.tsx`, `Env`, `groups.test.ts`, `realtime.test.ts`?**
  _High betweenness centrality (0.027) - this node is a cross-community bridge._