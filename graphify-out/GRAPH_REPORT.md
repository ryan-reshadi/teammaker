# Graph Report - teammaker  (2026-12-27)

## Corpus Check
- 175 files · ~272,313 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 11 file(s) not represented in the graph (top: (none) 5, .jsonc 3, .tar 2)

## Summary
- 2580 nodes · 5588 edges · 142 communities (128 shown, 14 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 209 edges (avg confidence: 0.88)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `2ed1bbf7`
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
- Roster.tsx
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
- RivalsImport.tsx
- my-groups-browser.test.tsx
- image.ts
- types.ts
- roles.ts
- solve
- rateMatch
- .fetch
- rivals-layout.test.ts
- reader.ts
- Roster.tsx
- test_pipeline.py
- package.json
- localState.ts
- Env
- Bound the match-log payload
- balance.ts
- normalizeBaseline
- App.tsx
- scripts
- refine_rows
- ref_bun_test
- types.ts
- Build.tsx
- registerGoogleRoutes
- _confirm_score
- Handler
- rivals.ts
- lineup.ts
- Props
- profile.test.ts
- solver_truth.ts
- compactLog
- vercel.json
- Matches.tsx
- RatingEventView
- LibsqlStatement
- profile.ts
- Statement
- Props
- decode
- RivalsImport
- visibility-browser.test.tsx
- character
- loadTags
- remoteStore
- vite.config.ts
- animations
- rivals.test.ts
- compare-elo.ts
- identity.ts
- playerDrag.ts
- A failed live reload is reported as an update and never retried
- scenery_above_table
- A squash can delete almost the whole match log
- History.tsx
- customTeams.ts
- client/realtime.ts
- Reconcile the README with the current tree
- Preserve places when editing a placement event
- Adjustments bypass the 1000-event cap
- pairRules.ts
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
- guard.ts
- preview-replay.ts
- Props
- Props
- ui
- MyGroups.tsx
- worker/index.ts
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
- Props
- settleExchange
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
- namingConventions
- server.js
- variables
- consistency
- connectRealtime
- run
- walk
- Improvements — Teammaker — 2026-11-29
- Select

## God Nodes (most connected - your core abstractions)
1. `App()` - 99 edges
2. `createApp()` - 99 edges
3. `createApp()` - 54 edges
4. `Roster()` - 34 edges
5. `Build()` - 30 edges
6. `solve()` - 29 edges
7. `Player` - 28 edges
8. `registerGoogleRoutes()` - 27 edges
9. `RivalsImport()` - 27 edges
10. `skillFromElo()` - 25 edges

## Surprising Connections (you probably didn't know these)
- `Approach` --references--> `loadWorkspace()`  [INFERRED]
  docs/improvements/2026-11-29/plans/02-live-reload-retry.md → src/client/App.tsx
- `Evidence` --references--> `loadWorkspace()`  [INFERRED]
  docs/improvements/2026-11-29/plans/02-live-reload-retry.md → src/client/App.tsx
- `Guest mode vs shared` --references--> `Store`  [INFERRED]
  README.md → src/client/store.ts
- `Phase 1 — stop refetching the whole log for one adjustment` --references--> `RatingEventView`  [INFERRED]
  docs/improvements/2026-11-27/plans/03-match-log-payload.md → src/shared/elo.ts
- `Shared plumbing` --references--> `GroupDetail`  [INFERRED]
  docs/improvements/2026-11-30/plans/00-overview.md → src/shared/types.ts

## Import Cycles
- None detected.

## Communities (142 total, 14 thin omitted)

### Community 0 - "index.js"
Cohesion: 0.11
Nodes (33): applyPlayerRequest(), call(), countEvents(), countOwnedGroups(), createApp(), createGroup(), ensureGroupForUser(), filePlayerRequest() (+25 more)

### Community 1 - "problem"
Cohesion: 0.22
Nodes (19): api(), remove(), save(), JoinGroupDialog(), submitClaim(), submitCreate(), JoinPanel(), accept() (+11 more)

### Community 2 - "captures.py"
Cohesion: 0.08
Nodes (20): _actual_winner(), apply_transform(), Capture, _capture_names(), CaptureReport, _expected_team(), format_capture(), format_summary() (+12 more)

### Community 3 - "lab.ts"
Cohesion: 0.23
Nodes (11): baseName(), Capture, Counts, lines, log(), NAMES, record(), run() (+3 more)

### Community 4 - "app.ts"
Cohesion: 0.06
Nodes (84): isPlacement(), normalizeTags(), ROLE_IDS, cleanText(), AppliedRequest, applyPlayerRequest(), BaseRow, Claim (+76 more)

### Community 5 - "live-sync-browser.test.tsx"
Cohesion: 0.11
Nodes (19): api(), asUser(), bodyText(), DomNode, env, Field, mount(), Mounted (+11 more)

### Community 6 - "Matches.tsx"
Cohesion: 0.15
Nodes (16): cloneTeams(), emptyTeams(), formatWhen(), Matches(), addRandom(), addTracked(), canReplace(), focusEntry() (+8 more)

### Community 7 - "libsql.test.ts"
Cohesion: 0.09
Nodes (21): bunSqliteExecutor(), createBunSqliteDatabase(), app, config, connectDatabase(), environment(), handler(), readEnv() (+13 more)

### Community 8 - "layout.ts"
Cohesion: 0.09
Nodes (37): analyze(), bandBox(), bands(), centreY(), classify(), cluster(), clusterCentre(), colorRuns() (+29 more)

### Community 9 - "Roster.tsx"
Cohesion: 0.12
Nodes (28): FullRoster(), dropOn(), moveBy(), moveOnto(), chooseSort(), DEFAULT_VIEW, EMPTY_FILTER, FIELD_LABELS (+20 more)

### Community 10 - "pipeline.py"
Cohesion: 0.10
Nodes (15): crop(), damage_column(), ScoreRead, analyze_image(), _centre_y(), _issue(), _offset(), _read_score() (+7 more)

### Community 11 - "google.ts"
Cohesion: 0.06
Nodes (62): @freebuff/auth, AuthMode, authMode(), currentUser(), getAuth(), GoogleCredentials, googleCredentials(), isLocalPreview() (+54 more)

### Community 12 - "App"
Cohesion: 0.12
Nodes (18): api(), App(), addTag(), createGroupAction(), deleteGroupAction(), deleteTag(), finishJoin(), importRoster() (+10 more)

### Community 13 - "elo.ts"
Cohesion: 0.08
Nodes (33): AdjustEventView, AdjustInput, AdjustOutcome, ELO_MAX, ELO_MIN, ELO_PER_SKILL, EloRosterPlayer, estimateRandomElo() (+25 more)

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

### Community 22 - "migrate-elo.ts"
Cohesion: 0.11
Nodes (38): convert(), Event, Group, groupsWithMatches(), migrateElo(), plan(), checkRow(), Player (+30 more)

### Community 23 - "app.test.ts"
Cohesion: 0.10
Nodes (22): MatchRoster, RATING_FORMULA, app, Breakdown, call(), DATA_ROUTES, groupFor(), groupIds (+14 more)

### Community 24 - "store.ts"
Cohesion: 0.12
Nodes (22): Approach, Changes, Desired behaviour, Evidence, Guest rating changes are discarded, Out of scope, Problem, Risks and rollback (+14 more)

### Community 25 - "rivals-browser.test.tsx"
Cohesion: 0.14
Nodes (18): button(), cleanScan, click(), env, issueScan, OcrMode, openImport(), pasteScreenshot() (+10 more)

### Community 26 - "ocr.mjs"
Cohesion: 0.10
Nodes (13): child, OCR, probe, python, ROOT, TARGETS, VENV, clean() (+5 more)

### Community 27 - "db.ts"
Cohesion: 0.18
Nodes (15): asString(), backfill, backfillIdentities(), bootstrap(), ensureColumns(), ensureGroupColumns(), GROUP_COLUMNS, groupIndexes (+7 more)

### Community 28 - "RivalsImport.tsx"
Cohesion: 0.13
Nodes (24): Stage, STATUS_LABEL, STATUS_TONE, choosePlayer(), draftFromScan(), edit(), ImportChoice, ImportDraft (+16 more)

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
Cohesion: 0.13
Nodes (16): OptimizeGoals(), Props, OptimizeTeamGoal, byId, Role, ROLE_COUNT, RoleCoverage, roleCoverage() (+8 more)

### Community 33 - "solve"
Cohesion: 0.15
Nodes (17): started, suite, tagged, time(), wall, byRoleFirst(), byTightness(), now() (+9 more)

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

### Community 38 - "Roster.tsx"
Cohesion: 0.09
Nodes (17): CaretDownIcon(), ChevronsIcon(), GridIcon(), PersonIcon(), RolePicker(), parseNames(), Roster(), commitDetails() (+9 more)

### Community 39 - "test_pipeline.py"
Cohesion: 0.18
Nodes (9): DamageColumn, _join(), parse_row(), RowText, Reading a failure, Real RIVALS captures, Running it, The sidecar (+1 more)

### Community 40 - "package.json"
Cohesion: 0.12
Nodes (16): devDependencies, @cloudflare/workers-types@^5.20261019.0, miniflare@5.20261110.0-beta, @types/bun@^1.3.0, @types/react@^19.2.0, @types/react-dom@^19.2.0, typescript@^5.9.0, vite@^8.3.0 (+8 more)

### Community 41 - "localState.ts"
Cohesion: 0.19
Nodes (25): Approach, importLegacyRounds(), legacyTag(), readableRound(), readAddFormFolded(), readCollapsed(), readGroupMap(), readGuestTags() (+17 more)

### Community 42 - "Env"
Cohesion: 0.07
Nodes (32): miniflare, Env, call(), hub(), mintRealtimeTicket(), publishGroupRev(), realtimeRoom(), RealtimeTicket (+24 more)

### Community 43 - "Bound the match-log payload"
Cohesion: 0.17
Nodes (12): Approach, Bound the match-log payload, Desired behaviour, Evidence, Open questions, Out of scope, Phase 1 — stop refetching the whole log for one adjustment, Phase 2 — window the detail and move the aggregate to the server (+4 more)

### Community 44 - "balance.ts"
Cohesion: 0.10
Nodes (30): optimizeTeams(), scope, WorkerRequest, WorkerResponse, ensureWorker(), optimizeInWorker(), pending, request() (+22 more)

### Community 45 - "normalizeBaseline"
Cohesion: 0.12
Nodes (16): API, Current limits, Data model, Deploying to Vercel, Guarantees and limits, Guest mode vs shared, How optimizing works, How the balancing works (+8 more)

### Community 46 - "App.tsx"
Cohesion: 0.10
Nodes (20): initialJoinToken(), ProfileRoute, readGroupsRoute(), readMeRoute(), readProfileRoute(), roleName(), ArrowLeftIcon(), base (+12 more)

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
Cohesion: 0.11
Nodes (25): AccountMenu(), nameOf(), GroupSettingsDialog(), NewGroupDialog(), submit(), VISIBILITY_CHOICES, visibilityLabel(), MePage() (+17 more)

### Community 51 - "Build.tsx"
Cohesion: 0.11
Nodes (19): react, Build(), generate(), toleranceHint(), Props, ResultStatus(), coverageText(), describeSolveResult() (+11 more)

### Community 52 - "registerGoogleRoutes"
Cohesion: 0.13
Nodes (22): accountsCookie(), allowRequest(), clearCookie(), clientKey(), cookie(), currentUser(), forgetAccount(), freebuffSignOut() (+14 more)

### Community 53 - "_confirm_score"
Cohesion: 0.13
Nodes (14): CPU speed, Docker, `GET /health`, Injecting a reader, Interface, Limitations, Pipeline, `POST /scan` (+6 more)

### Community 55 - "rivals.ts"
Cohesion: 0.14
Nodes (19): draftStatuses(), rowCandidates(), MAX_DAMAGE, MAX_MATCH_PLAYERS, candidateOf(), foldConfusables(), levenshtein(), matchRoster() (+11 more)

### Community 56 - "lineup.ts"
Cohesion: 0.15
Nodes (10): LineupActions(), LineupHandlers, Props, lineupDraft(), lineupText(), snapshot(), SolverTeam, roster (+2 more)

### Community 58 - "profile.test.ts"
Cohesion: 0.18
Nodes (8): MatchPlayerResult, deriveProfile(), percent(), rank(), match(), profileOf(), Seat, seat()

### Community 59 - "solver_truth.ts"
Cohesion: 0.40
Nodes (4): bruteMinSpread(), walk(), cases, Player

### Community 60 - "compactLog"
Cohesion: 0.27
Nodes (12): compactLog(), eventFormula(), getKFactor(), getLegacyK(), loadEmailMap(), loadEvents(), loadPlayers(), matchViews() (+4 more)

### Community 61 - "vercel.json"
Cohesion: 0.20
Nodes (9): maxDuration, buildCommand, functions, api/index.js, headers, installCommand, outputDirectory, rewrites (+1 more)

### Community 62 - "Matches.tsx"
Cohesion: 0.19
Nodes (12): MatchEntry, RematchDraft, rematchDraft(), RematchPlayer, RematchTeam, MatchEventView, MAX_K_FACTOR, MAX_MATCH_TEAMS (+4 more)

### Community 63 - "RatingEventView"
Cohesion: 0.16
Nodes (13): Checks run, Considered and rejected, Findings, Improvements — Teammaker — 2026-11-27, Limits of this pass, Plans written, What this project is, scanRivals() (+5 more)

### Community 64 - "LibsqlStatement"
Cohesion: 0.14
Nodes (6): connectDatabase(), createLibsqlDatabase(), databaseFromExecutor(), LibsqlDatabase, LibsqlStatement, readEnv()

### Community 65 - "profile.ts"
Cohesion: 0.10
Nodes (21): RatingOutcome, accumulate(), Accumulated, copyBaseline(), emptyBaseline(), findPlayer(), PlayerProfile, PlayerProfileResponse (+13 more)

### Community 66 - "Statement"
Cohesion: 0.12
Nodes (10): LibsqlStatement, toRecord(), Statement, clean(), GoogleProfile, IdentityUser, linkableAccount(), NEW_ACCOUNT_PREFIX (+2 more)

### Community 68 - "decode"
Cohesion: 0.16
Nodes (4): decode(), ImageError, sniff_type(), FailureTests

### Community 69 - "RivalsImport"
Cohesion: 0.21
Nodes (11): percent(), RivalsImport(), acceptFile(), cancelScan(), chooseFile(), clearPreview(), reset(), runScan() (+3 more)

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

### Community 77 - "rivals.test.ts"
Cohesion: 0.21
Nodes (10): buildImportInput(), swapTeams(), buildRivalsMatchInput(), readDraftName(), RivalsDraft, players, row(), scan() (+2 more)

### Community 78 - "compare-elo.ts"
Cohesion: 0.24
Nodes (8): compare(), equal, formulas, mean(), occasionalGames, schedule(), varied, STRENGTH_FORMULA

### Community 79 - "identity.ts"
Cohesion: 0.15
Nodes (12): Anti-goals, Approaches, Constraints, Decided by the user, Goals, My calls, Non-goals, Roster layout: roomy rows and a readable rename editor (+4 more)

### Community 80 - "playerDrag.ts"
Cohesion: 0.33
Nodes (6): DragState, DropTarget, PressOptions, sameTarget(), targetAt(), usePlayerDrag()

### Community 82 - "A failed live reload is reported as an update and never retried"
Cohesion: 0.25
Nodes (8): A failed live reload is reported as an update and never retried, Approach, Desired behaviour, Evidence, Out of scope, Problem, Risks and rollback, Verification

### Community 84 - "A squash can delete almost the whole match log"
Cohesion: 0.20
Nodes (10): A squash can delete almost the whole match log, Approach, Changes, Desired behaviour, Evidence, Open questions, Out of scope, Problem (+2 more)

### Community 85 - "History.tsx"
Cohesion: 0.18
Nodes (11): TEAM_COLORS, teamColor(), countRoles(), TeamColumn(), DropDock(), Props, formatWhen(), History() (+3 more)

### Community 86 - "customTeams.ts"
Cohesion: 0.09
Nodes (30): assignPlayer(), BuilderMode, compareTeams(), CustomArrangement, customArrangement(), emptyTeams(), reconcileTeams(), resizeTeams() (+22 more)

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

### Community 91 - "pairRules.ts"
Cohesion: 0.47
Nodes (4): PairRuleSync, syncPairRules(), PairRule, rules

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
Cohesion: 0.14
Nodes (9): happy-dom@^21.0.4, happy-dom, chooseSort(), mountRoster(), players, setNativeValue(), tags, typeInto() (+1 more)

### Community 98 - "visibility.test.ts"
Cohesion: 0.27
Nodes (9): addPlayers(), app, base(), call(), createGroup(), Detail, JoinBody, runtime (+1 more)

### Community 100 - "Guest mode never loads the workspace"
Cohesion: 0.15
Nodes (12): Approach, Changes, Desired behaviour, Evidence, Guest mode never loads the workspace, Open questions, Out of scope, Problem (+4 more)

### Community 101 - "normalizeBaseline"
Cohesion: 0.39
Nodes (8): normalizeBaseline(), count(), finite(), normalizeBaseline(), readMark(), readRival(), readTallies(), readTeammate()

### Community 102 - "sharing-browser.test.tsx"
Cohesion: 0.17
Nodes (9): RivalsScan, currentUser, env, root, rootHost, runtime, text(), waitFor() (+1 more)

### Community 103 - "environment"
Cohesion: 0.13
Nodes (15): description, platform, prop, tile, prompt, variables, prompt, variables (+7 more)

### Community 104 - "guard.ts"
Cohesion: 0.20
Nodes (15): Approach, hono, GroupRole, GroupSummary, appOrigin(), ensureSchema(), loadGroupAccess(), roleFor() (+7 more)

### Community 105 - "preview-replay.ts"
Cohesion: 0.25
Nodes (5): args, db, proposedK, MatchInput, RatingEvent

### Community 108 - "ui"
Cohesion: 0.14
Nodes (14): prompt, variables, prompt, variables, prompt, variables, ui, button (+6 more)

### Community 109 - "MyGroups.tsx"
Cohesion: 0.19
Nodes (18): chipLabel(), day(), Gallery(), plural(), problem(), BookmarkIcon(), BookmarkButton(), day() (+10 more)

### Community 110 - "worker/index.ts"
Cohesion: 0.43
Nodes (5): DEV_SECURITY_HEADERS, SECURITY_HEADERS, app, fetch(), hardened()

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

### Community 147 - "Improvements — Teammaker — 2026-11-29"
Cohesion: 0.18
Nodes (11): Backlog, Carried over, still open, Checks run, Considered and rejected, Findings, Improvements — Teammaker — 2026-11-29, Limits of this pass, Plans written (+3 more)

### Community 151 - "Select"
Cohesion: 0.16
Nodes (13): Approach, Claim, ClaimPayload, ConnectDialog(), submit(), JoinSource(), PlayerClaimForm(), problem() (+5 more)

## Knowledge Gaps
- **14 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@freebuff/auth` connect `google.ts` to `index.js`, `package.json`, `app.ts`, `guard.ts`?**
  _High betweenness centrality (0.029) - this node is a cross-community bridge._
- **Are the 24 inferred relationships involving `App()` (e.g. with `Approach` and `initialJoinToken()`) actually correct?**
  _`App()` has 24 INFERRED edges - model-reasoned connections that need verification._
- **Should `index.js` be split into smaller, more focused modules?**
  _Cohesion score 0.10510510510510511 - nodes in this community are weakly interconnected._
- **Why does `App()` connect `App` to `problem`, `bench.test.ts`, `live-sync-browser.test.tsx`, `Matches.tsx`, `Roster.tsx`, `connections-browser.test.tsx`, `Select`, `store.ts`, `rivals-browser.test.tsx`, `my-groups-browser.test.tsx`, `Roster.tsx`, `localState.ts`, `App.tsx`, `types.ts`, `Build.tsx`, `lineup.ts`, `visibility-browser.test.tsx`, `playerDrag.ts`, `History.tsx`, `customTeams.ts`, `client/realtime.ts`, `Profile.tsx`, `TagsDialog`, `sharing-browser.test.tsx`, `MyGroups.tsx`?**
  _High betweenness centrality (0.028) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `createApp()` (e.g. with `.batch()` and `.prepare()`) actually correct?**
  _`createApp()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `captures.py` be split into smaller, more focused modules?**
  _Cohesion score 0.07764705882352942 - nodes in this community are weakly interconnected._
- **Why does `hono` connect `guard.ts` to `index.js`, `package.json`, `google.ts`, `app.ts`?**
  _High betweenness centrality (0.025) - this node is a cross-community bridge._