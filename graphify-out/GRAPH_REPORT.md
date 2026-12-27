# Graph Report - teammaker  (2026-12-27)

## Corpus Check
- 199 files · ~306,897 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 11 file(s) not represented in the graph (top: (none) 5, .jsonc 3, .tar 2)

## Summary
- 2815 nodes · 6189 edges · 153 communities (136 shown, 17 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 221 edges (avg confidence: 0.88)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `de7b7630`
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
- session.ts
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
- createApp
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
- balance.ts
- rateMatch
- .fetch
- rivals-layout.test.ts
- reader.ts
- Roster
- test_pipeline.py
- package.json
- localState.ts
- ref_bun_test
- bench.test.ts
- balance.ts
- normalizeBaseline
- rosterView.ts
- scripts
- refine_rows
- logExplorer.ts
- types.ts
- Build.tsx
- registerGoogleRoutes
- _confirm_score
- Handler
- MatchIntelligence.tsx
- Matches.tsx
- Props
- profile.test.ts
- rivals.ts
- compactLog
- vercel.json
- matchBatch.ts
- Roster.tsx
- LibsqlStatement
- profile.ts
- PlayerArchive.tsx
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
- RivalsImport
- Statement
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
- customTeams-browser.test.tsx
- Props
- Props
- ui
- MyGroups.tsx
- worker/auth.ts
- items
- generate-image.ts
- build
- providerSettings
- template
- generate-import-files.ts
- pack-spritesheet.ts
- appOrigin
- variables
- bookmarks.test.ts
- Props
- GroupSettingsDialog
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
- google.ts
- server.js
- variables
- consistency
- connectRealtime
- run
- walk
- worker/realtime.ts
- rivals.test.ts
- Props
- package.json
- realtime.test.ts
- Improvements — Teammaker — 2026-11-29
- Props
- Props
- RolePicker.tsx
- SkillPicker.tsx
- Props

## God Nodes (most connected - your core abstractions)
1. `App()` - 106 edges
2. `createApp()` - 102 edges
3. `createApp()` - 57 edges
4. `Player` - 40 edges
5. `Roster()` - 35 edges
6. `Matches()` - 33 edges
7. `react` - 31 edges
8. `Build()` - 30 edges
9. `solve()` - 29 edges
10. `registerGoogleRoutes()` - 27 edges

## Surprising Connections (you probably didn't know these)
- `Approach` --references--> `loadWorkspace()`  [INFERRED]
  docs/improvements/2026-11-29/plans/02-live-reload-retry.md → src/client/App.tsx
- `Evidence` --references--> `loadWorkspace()`  [INFERRED]
  docs/improvements/2026-11-29/plans/02-live-reload-retry.md → src/client/App.tsx
- `Guest mode vs shared` --references--> `Store`  [INFERRED]
  README.md → src/client/store.ts
- `Considered and rejected` --references--> `scanRivals()`  [INFERRED]
  docs/improvements/2026-11-27/findings.md → src/client/store.ts
- `Phase 1 — stop refetching the whole log for one adjustment` --references--> `RatingEventView`  [INFERRED]
  docs/improvements/2026-11-27/plans/03-match-log-payload.md → src/shared/elo.ts

## Import Cycles
- None detected.

## Communities (153 total, 17 thin omitted)

### Community 0 - "index.js"
Cohesion: 0.10
Nodes (35): allowRequest(), appendEvent(), applyPlayerRequest(), call(), clientKey(), countOwnedGroups(), createApp(), createGroup() (+27 more)

### Community 1 - "problem"
Cohesion: 0.19
Nodes (21): api(), remove(), save(), JoinGroupDialog(), submitClaim(), submitCreate(), JoinPanel(), accept() (+13 more)

### Community 2 - "captures.py"
Cohesion: 0.08
Nodes (20): _actual_winner(), apply_transform(), Capture, _capture_names(), CaptureReport, _expected_team(), format_capture(), format_summary() (+12 more)

### Community 3 - "lab.ts"
Cohesion: 0.23
Nodes (11): baseName(), Capture, Counts, lines, log(), NAMES, record(), run() (+3 more)

### Community 4 - "app.ts"
Cohesion: 0.06
Nodes (63): Approach, Changes, normalizeTags(), ROLE_IDS, cleanText(), GroupDetail, GroupRole, GroupSummary (+55 more)

### Community 5 - "live-sync-browser.test.tsx"
Cohesion: 0.11
Nodes (19): api(), asUser(), bodyText(), DomNode, env, Field, mount(), Mounted (+11 more)

### Community 6 - "Matches.tsx"
Cohesion: 0.13
Nodes (22): cloneTeams(), emptyTeams(), formatWhen(), Matches(), addRandom(), addTracked(), applyK(), applyPreview() (+14 more)

### Community 7 - "libsql.test.ts"
Cohesion: 0.07
Nodes (34): bunSqliteExecutor(), createBunSqliteDatabase(), convert(), Event, Group, groupsWithMatches(), migrateElo(), plan() (+26 more)

### Community 8 - "layout.ts"
Cohesion: 0.09
Nodes (37): analyze(), bandBox(), bands(), centreY(), classify(), cluster(), clusterCentre(), colorRuns() (+29 more)

### Community 9 - "rosterView.test.ts"
Cohesion: 0.22
Nodes (6): EMPTY_FILTER, context, ranks, roster, tagged, tags

### Community 10 - "pipeline.py"
Cohesion: 0.09
Nodes (16): crop(), damage_column(), ScoreRead, analyze_image(), _centre_y(), _issue(), _offset(), _read_score() (+8 more)

### Community 11 - "session.ts"
Cohesion: 0.14
Nodes (21): AccountsClaims, base64url(), CookieOptions, decoder, encoder, fromBase64url(), hmacKey(), issueSession() (+13 more)

### Community 12 - "App"
Cohesion: 0.08
Nodes (36): api(), App(), addTag(), createGroupAction(), deleteGroupAction(), deleteTag(), finishJoin(), importRoster() (+28 more)

### Community 13 - "elo.ts"
Cohesion: 0.05
Nodes (47): compare(), equal, formulas, mean(), occasionalGames, schedule(), varied, args (+39 more)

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
Nodes (15): dependencies, @freebuff/auth@0.1.0, hono@^4.13.0, @hono/node-server@^2.1.11, @libsql/client@^0.18.0, onnxruntime-web@^1.31.1, @paddleocr/paddleocr-js@^0.4.2, react@^19.2.0 (+7 more)

### Community 19 - "profile.ts"
Cohesion: 0.17
Nodes (4): api(), row(), api(), row()

### Community 20 - "connections-browser.test.tsx"
Cohesion: 0.06
Nodes (44): A failed live reload is reported as an update and never retried, Approach, Changes, Desired behaviour, Evidence, Out of scope, Problem, Risks and rollback (+36 more)

### Community 21 - "TextLine"
Cohesion: 0.09
Nodes (9): _bbox(), _clamp(), EngineUnavailable, _from_ocr(), _from_predict(), PaddleTextReader, TextReader, create_server() (+1 more)

### Community 22 - "createApp"
Cohesion: 0.11
Nodes (39): matchSitOutCounts(), isPlacement(), priorMatchCounts(), usesProvisionalK(), viewsFromOutcomes(), appendEvent(), applyPlayerRequest(), compactLog() (+31 more)

### Community 23 - "app.test.ts"
Cohesion: 0.10
Nodes (23): MatchRoster, RATING_FORMULA, app, Breakdown, call(), DATA_ROUTES, groupFor(), groupIds (+15 more)

### Community 24 - "store.ts"
Cohesion: 0.10
Nodes (25): Changes, Desired behaviour, Evidence, Guest rating changes are discarded, Out of scope, Problem, Risks and rollback, Verification (+17 more)

### Community 25 - "rivals-browser.test.tsx"
Cohesion: 0.14
Nodes (18): button(), cleanScan, click(), env, issueScan, OcrMode, openImport(), pasteScreenshot() (+10 more)

### Community 26 - "ocr.mjs"
Cohesion: 0.10
Nodes (13): child, OCR, probe, python, ROOT, TARGETS, VENV, clean() (+5 more)

### Community 27 - "db.ts"
Cohesion: 0.14
Nodes (21): Approach, clampElo(), eloFromSkill(), ratingFromPatch(), skillFromElo(), asString(), backfill, backfillIdentities() (+13 more)

### Community 28 - "RivalsImport.tsx"
Cohesion: 0.15
Nodes (21): Stage, STATUS_LABEL, STATUS_TONE, choosePlayer(), draftFromScan(), edit(), ImportChoice, ImportDraft (+13 more)

### Community 29 - "my-groups-browser.test.tsx"
Cohesion: 0.08
Nodes (27): api(), asUser(), bodyText(), ButtonLike, Clickable, DomNode, env, findBookmark() (+19 more)

### Community 30 - "image.ts"
Cohesion: 0.16
Nodes (15): Box, decodeScreenshot(), DEFAULT_MAX_BYTES, DEFAULT_MAX_DIMENSION, DEFAULT_MIN_DIMENSION, JPEG_MAGIC, PNG_MAGIC, ScanFailure (+7 more)

### Community 31 - "types.ts"
Cohesion: 0.06
Nodes (30): Assumptions worth checking before implementation, Decisions taken (user answers, 2026-11-30), Group visibility, gallery and user profiles — overview, Non-goals, Shared plumbing, The three levels, Desired behaviour, Problem (+22 more)

### Community 32 - "roles.ts"
Cohesion: 0.21
Nodes (11): byId, Role, ROLE_COUNT, RoleCoverage, roleCoverage(), roleGapScore(), roleLabel(), roleMask() (+3 more)

### Community 33 - "balance.ts"
Cohesion: 0.09
Nodes (19): bruteMinSpread(), walk(), cases, Player, Props, SessionPlanner(), generate(), arrangementSpread() (+11 more)

### Community 34 - "rateMatch"
Cohesion: 0.22
Nodes (11): estimateRandomElo(), expectationsFromStrengths(), knownAverage(), median(), placementScores(), provisionalK(), rateConserved(), rateMatch() (+3 more)

### Community 35 - ".fetch"
Cohesion: 0.18
Nodes (14): bucket(), digest(), encoder, fetch(), FreebuffRealtime, input(), json(), origin() (+6 more)

### Community 36 - "rivals-layout.test.ts"
Cohesion: 0.13
Nodes (12): cleanNumber(), DamageColumn, damageColumn(), digits(), handleTail(), Hsv, join(), parseRow() (+4 more)

### Community 37 - "reader.ts"
Cohesion: 0.18
Nodes (11): Bitmap, toImageData(), TextLine, TextReader, bbox(), BrowserTextReader, clamp(), DEFAULT_MODELS (+3 more)

### Community 38 - "Roster"
Cohesion: 0.14
Nodes (9): parseNames(), Roster(), applyElo(), commitDetails(), commitElo(), editorKeyDown(), toggleAddForm(), filterPlayers() (+1 more)

### Community 39 - "test_pipeline.py"
Cohesion: 0.13
Nodes (14): _clean_number(), DamageColumn, _digits(), _join(), parse_row(), read_score_number(), RowText, TextLine (+6 more)

### Community 40 - "package.json"
Cohesion: 0.14
Nodes (14): devDependencies, happy-dom@^21.0.4, miniflare@5.20261110.0-beta, @types/react@^19.2.0, @types/react-dom@^19.2.0, typescript@^5.9.0, vite@^8.3.0, @vitejs/plugin-react@^6.1.0 (+6 more)

### Community 41 - "localState.ts"
Cohesion: 0.19
Nodes (26): Approach, importLegacyRounds(), legacyTag(), readableRound(), readActiveGroupId(), readAddFormFolded(), readCollapsed(), readGroupMap() (+18 more)

### Community 42 - "ref_bun_test"
Cohesion: 0.12
Nodes (19): miniflare, claimOwnRevision(), Env, app, runtime, app, call(), Card (+11 more)

### Community 43 - "bench.test.ts"
Cohesion: 0.10
Nodes (21): Changes, Approach, Bound the match-log payload, Changes, Desired behaviour, Evidence, Open questions, Out of scope (+13 more)

### Community 44 - "balance.ts"
Cohesion: 0.09
Nodes (31): scope, WorkerRequest, WorkerResponse, ensureWorker(), pending, request(), WorkerRequest, WorkerResponse (+23 more)

### Community 45 - "normalizeBaseline"
Cohesion: 0.12
Nodes (16): API, Current limits, Data model, Deploying to Vercel, Guarantees and limits, Guest mode vs shared, How optimizing works, How the balancing works (+8 more)

### Community 46 - "rosterView.ts"
Cohesion: 0.23
Nodes (15): chooseSort(), DEFAULT_VIEW, FIELD_LABELS, readAll(), readRosterView(), ROSTER_FIELDS, RosterDensity, RosterField (+7 more)

### Community 47 - "scripts"
Cohesion: 0.15
Nodes (13): scripts, build, build:api, build:vercel, dev, ocr:captures, ocr:serve, ocr:test (+5 more)

### Community 48 - "refine_rows"
Cohesion: 0.22
Nodes (7): _cluster_centre(), _drop_clipped(), refine_rows(), Row, _row_pitch(), _text_clusters(), RowRefinementTests

### Community 49 - "logExplorer.ts"
Cohesion: 0.11
Nodes (23): count(), date, ExportReview(), LogExplorer(), Result(), signed(), emptyFilters, filterLog() (+15 more)

### Community 50 - "types.ts"
Cohesion: 0.10
Nodes (33): Approach, react, AccountMenu(), nameOf(), VISIBILITY_CHOICES, CaretDownIcon(), MePage(), visibilityLabel() (+25 more)

### Community 51 - "Build.tsx"
Cohesion: 0.13
Nodes (21): Build(), generate(), optimizeTeams(), toleranceHint(), Props, ResultStatus(), PairRuleSync, syncPairRules() (+13 more)

### Community 52 - "registerGoogleRoutes"
Cohesion: 0.13
Nodes (22): accountsCookie(), authMode(), clearCookie(), cookie(), currentUser(), freebuffSignOut(), getAuth(), googleCredentials() (+14 more)

### Community 53 - "_confirm_score"
Cohesion: 0.13
Nodes (14): CPU speed, Docker, `GET /health`, Injecting a reader, Interface, Limitations, Pipeline, `POST /scan` (+6 more)

### Community 55 - "MatchIntelligence.tsx"
Cohesion: 0.07
Nodes (33): MatchIntelligence(), download(), PairTable(), percent(), Props, range(), rate(), RatingChart() (+25 more)

### Community 56 - "Matches.tsx"
Cohesion: 0.12
Nodes (20): MatchEntry, Proposal, RatingImpact(), lineupDraft(), snapshot(), RematchDraft, rematchDraft(), RematchPlayer (+12 more)

### Community 58 - "profile.test.ts"
Cohesion: 0.18
Nodes (8): MatchPlayerResult, deriveProfile(), percent(), rank(), match(), profileOf(), Seat, seat()

### Community 59 - "rivals.ts"
Cohesion: 0.13
Nodes (20): draftStatuses(), rowCandidates(), candidateOf(), foldConfusables(), levenshtein(), matchRoster(), normalizeUsername(), RIVALS_DEFAULT_LABEL (+12 more)

### Community 60 - "compactLog"
Cohesion: 0.20
Nodes (15): compactLog(), countEvents(), eventFormula(), getKFactor(), getLegacyK(), isPlacement(), loadEvents(), makeRoom() (+7 more)

### Community 61 - "vercel.json"
Cohesion: 0.20
Nodes (9): maxDuration, buildCommand, functions, api/index.js, headers, installCommand, outputDirectory, rewrites (+1 more)

### Community 62 - "matchBatch.ts"
Cohesion: 0.09
Nodes (36): count(), MatchWorkbench(), checkOlder(), commit(), editSeat(), preview(), refresh(), update() (+28 more)

### Community 63 - "Roster.tsx"
Cohesion: 0.24
Nodes (10): ChevronsIcon(), GridIcon(), PersonIcon(), filterActive(), RosterFilter, RatingEventView, playerHistory(), PlayerHistoryEntry (+2 more)

### Community 64 - "LibsqlStatement"
Cohesion: 0.14
Nodes (6): connectDatabase(), createLibsqlDatabase(), databaseFromExecutor(), LibsqlDatabase, LibsqlStatement, readEnv()

### Community 65 - "profile.ts"
Cohesion: 0.10
Nodes (21): RatingOutcome, accumulate(), Accumulated, copyBaseline(), emptyBaseline(), findPlayer(), PlayerProfile, PlayerProfileResponse (+13 more)

### Community 66 - "PlayerArchive.tsx"
Cohesion: 0.09
Nodes (17): ArchivedPlayer, fold(), handle(), Identity(), Page, PlayerArchive(), Props, Selection (+9 more)

### Community 68 - "FullRoster"
Cohesion: 0.39
Nodes (6): FullRoster(), dropOn(), moveBy(), moveOnto(), orderPlayers(), reconcileOrder()

### Community 69 - "Improvements — Teammaker — 2026-11-29"
Cohesion: 0.25
Nodes (8): Carried over, still open, Checks run, Findings, Improvements — Teammaker — 2026-11-29, Limits of this pass, Plans written, What this project is, Where I would start

### Community 70 - "visibility-browser.test.tsx"
Cohesion: 0.08
Nodes (22): api(), asUser(), bodyText(), ButtonLike, Clickable, DomNode, env, Field (+14 more)

### Community 72 - "character"
Cohesion: 0.15
Nodes (17): prompt, variables, attack, description, hurt, idle, walk, prompt (+9 more)

### Community 73 - "loadTags"
Cohesion: 0.15
Nodes (13): accumulate(), deriveProfile(), emptyBaseline(), foldProfile(), foldProfileBaselines(), loadEmailMap(), loadGroupDetail(), loadMemberPlayers() (+5 more)

### Community 74 - "solve"
Cohesion: 0.08
Nodes (27): started, suite, tagged, time(), wall, Arrangement, byRoleFirst(), byTightness() (+19 more)

### Community 75 - "vite.config.ts"
Cohesion: 0.39
Nodes (5): @cloudflare/vite-plugin@^1.64.0, @cloudflare/vite-plugin, vite, @vitejs/plugin-react, ocrAliases

### Community 76 - "animations"
Cohesion: 0.12
Nodes (17): attack, death, hurt, idle, fps, frames, loop, fps (+9 more)

### Community 77 - "auth.test.ts"
Cohesion: 0.13
Nodes (16): AuthMode, clean(), GoogleProfile, IdentityUser, linkableAccount(), NEW_ACCOUNT_PREFIX, resolveIdentity(), upsertUser() (+8 more)

### Community 78 - "decode"
Cohesion: 0.16
Nodes (4): decode(), ImageError, sniff_type(), FailureTests

### Community 79 - "identity.ts"
Cohesion: 0.15
Nodes (12): Anti-goals, Approaches, Constraints, Decided by the user, Goals, My calls, Non-goals, Roster layout: roomy rows and a readable rename editor (+4 more)

### Community 80 - "remoteStore"
Cohesion: 0.23
Nodes (4): createGuestStore(), json(), remoteStore(), playerList()

### Community 82 - "RivalsImport"
Cohesion: 0.21
Nodes (11): percent(), RivalsImport(), acceptFile(), cancelScan(), chooseFile(), clearPreview(), reset(), runScan() (+3 more)

### Community 83 - "Statement"
Cohesion: 0.18
Nodes (3): LibsqlStatement, toRecord(), Statement

### Community 84 - "A squash can delete almost the whole match log"
Cohesion: 0.20
Nodes (10): A squash can delete almost the whole match log, Approach, Changes, Desired behaviour, Evidence, Open questions, Out of scope, Problem (+2 more)

### Community 85 - "teamColor"
Cohesion: 0.13
Nodes (16): TEAM_COLORS, teamColor(), countRoles(), TeamColumn(), DropDock(), Props, formatWhen(), History() (+8 more)

### Community 86 - "customTeams.ts"
Cohesion: 0.23
Nodes (13): assignPlayer(), BuilderMode, compareTeams(), CustomArrangement, customArrangement(), emptyTeams(), reconcileTeams(), resizeTeams() (+5 more)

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
Cohesion: 0.22
Nodes (9): Approach, Changes, Desired behaviour, Evidence, Out of scope, Problem, Risks and rollback, Stop recomputing every player's history (+1 more)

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
Cohesion: 0.17
Nodes (9): RivalsScan, currentUser, env, root, rootHost, runtime, text(), waitFor() (+1 more)

### Community 103 - "environment"
Cohesion: 0.13
Nodes (15): description, platform, prop, tile, prompt, variables, prompt, variables (+7 more)

### Community 104 - "guard.ts"
Cohesion: 0.16
Nodes (21): hono, appOrigin(), ensureSchema(), bumpRev(), GroupAccess, loadGroupAccess(), roleFor(), digest() (+13 more)

### Community 105 - "customTeams-browser.test.tsx"
Cohesion: 0.12
Nodes (7): LineupActions(), LineupHandlers, Props, lineupText(), RoundConfig, win, win

### Community 108 - "ui"
Cohesion: 0.14
Nodes (14): prompt, variables, prompt, variables, prompt, variables, ui, button (+6 more)

### Community 109 - "MyGroups.tsx"
Cohesion: 0.17
Nodes (19): chipLabel(), day(), Gallery(), plural(), problem(), BookmarkIcon(), BookmarkButton(), day() (+11 more)

### Community 110 - "worker/auth.ts"
Cohesion: 0.15
Nodes (20): app, config, connectDatabase(), environment(), handler(), readEnv(), createLibsqlDatabase(), DEV_SECURITY_HEADERS (+12 more)

### Community 111 - "items"
Cohesion: 0.17
Nodes (13): prompt, variables, prompt, variables, collectible, consumable, description, weapon (+5 more)

### Community 112 - "generate-image.ts"
Cohesion: 0.24
Nodes (12): generateDalle(), generateFal(), generateImage(), generateReplicate(), GenerationOptions, GenerationResult, getDefaultModel(), main() (+4 more)

### Community 113 - "build"
Cohesion: 0.21
Nodes (3): build(), _font(), _frac()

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

### Community 122 - "GroupSettingsDialog"
Cohesion: 0.23
Nodes (9): GroupSettingsDialog(), TagsDialog(), discard(), draftFor(), run(), saveAndClose(), update(), useGroupDialog() (+1 more)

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
Cohesion: 0.33
Nodes (6): DragState, DropTarget, PressOptions, sameTarget(), targetAt(), usePlayerDrag()

### Community 134 - "namingConventions"
Cohesion: 0.33
Nodes (6): characters, examples, items, tiles, ui, namingConventions

### Community 135 - "google.ts"
Cohesion: 0.12
Nodes (25): @freebuff/auth, GoogleCredentials, defaultGoogleDeps, ExchangeInput, GoogleDeps, Handshake, handshakeCookie(), JWKS (+17 more)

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

### Community 143 - "rivals.test.ts"
Cohesion: 0.21
Nodes (10): buildImportInput(), swapTeams(), buildRivalsMatchInput(), readDraftName(), RivalsDraft, players, row(), scan() (+2 more)

### Community 145 - "package.json"
Cohesion: 0.18
Nodes (10): jose@^6.2.17, @cloudflare/workers-types@^5.20261019.0, @types/bun@^1.3.0, name, private, type, version, @cloudflare/workers-types (+2 more)

### Community 146 - "realtime.test.ts"
Cohesion: 0.22
Nodes (7): app, call(), groupFor(), published, realtime, runtime, tickets

### Community 147 - "Improvements — Teammaker — 2026-11-29"
Cohesion: 0.20
Nodes (10): Backlog, Checks run, Considered and rejected, Findings, Improvements — Teammaker — 2026-11-27, Limits of this pass, Plans written, What this project is (+2 more)

### Community 151 - "SkillPicker.tsx"
Cohesion: 0.40
Nodes (3): LEVELS, Props, SkillPicker()

## Knowledge Gaps
- **17 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `createApp()` connect `createApp` to `app.ts`, `live-sync-browser.test.tsx`, `libsql.test.ts`, `google.ts`, `session.ts`, `worker/realtime.ts`, `realtime.test.ts`, `connections-browser.test.tsx`, `app.test.ts`, `rivals-browser.test.tsx`, `ocr.mjs`, `db.ts`, `my-groups-browser.test.tsx`, `.fetch`, `ref_bun_test`, `Roster.tsx`, `visibility-browser.test.tsx`, `auth.test.ts`, `profiles.ts`, `groups.test.ts`, `visibility.test.ts`, `sharing-browser.test.tsx`, `guard.ts`, `worker/auth.ts`, `bookmarks.test.ts`?**
  _High betweenness centrality (0.035) - this node is a cross-community bridge._
- **Are the 24 inferred relationships involving `App()` (e.g. with `Approach` and `initialJoinToken()`) actually correct?**
  _`App()` has 24 INFERRED edges - model-reasoned connections that need verification._
- **Should `index.js` be split into smaller, more focused modules?**
  _Cohesion score 0.09615384615384616 - nodes in this community are weakly interconnected._
- **Why does `@freebuff/auth` connect `google.ts` to `index.js`, `app.ts`, `guard.ts`, `worker/auth.ts`, `package.json`, `package.json`?**
  _High betweenness centrality (0.027) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `createApp()` (e.g. with `.batch()` and `.prepare()`) actually correct?**
  _`createApp()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **Should `captures.py` be split into smaller, more focused modules?**
  _Cohesion score 0.07764705882352942 - nodes in this community are weakly interconnected._
- **Why does `App()` connect `App` to `problem`, `playerDrag.ts`, `Matches.tsx`, `live-sync-browser.test.tsx`, `connections-browser.test.tsx`, `store.ts`, `rivals-browser.test.tsx`, `my-groups-browser.test.tsx`, `balance.ts`, `Roster`, `localState.ts`, `bench.test.ts`, `types.ts`, `Build.tsx`, `Matches.tsx`, `PlayerArchive.tsx`, `FullRoster`, `visibility-browser.test.tsx`, `remoteStore`, `teamColor`, `customTeams.ts`, `client/realtime.ts`, `Profile.tsx`, `sharing-browser.test.tsx`, `MyGroups.tsx`, `GroupSettingsDialog`?**
  _High betweenness centrality (0.022) - this node is a cross-community bridge._