# Graph Report - teammaker  (2026-11-29)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 1426 nodes · 3246 edges · 72 communities (64 shown, 8 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 116 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `1a5a8078`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Community 0
- Community 1
- Community 2
- Community 3
- Community 4
- Community 5
- Community 6
- Community 7
- Community 8
- Community 9
- Community 10
- Community 11
- Community 12
- Community 13
- Community 14
- Community 15
- Community 16
- Community 17
- Community 18
- Community 19
- Community 20
- Community 21
- Community 22
- Community 23
- Community 24
- Community 25
- Community 26
- Community 27
- Community 28
- Community 29
- Community 30
- Community 31
- Community 32
- Community 33
- Community 34
- Community 35
- Community 36
- Community 37
- Community 38
- Community 39
- Community 40
- Community 41
- Community 42
- Community 43
- Community 44
- Community 45
- Community 46
- Community 47
- Community 48
- Community 49
- Community 50
- Community 51
- Community 52
- Community 53
- Community 54
- Community 55
- Community 56
- Community 57
- Community 58
- Community 59
- Community 60
- Community 61
- Community 62
- Community 63
- Community 64
- Community 65
- Community 66
- Community 67
- Community 68
- Community 69
- Community 70

## God Nodes (most connected - your core abstractions)
1. `createApp()` - 63 edges
2. `App()` - 58 edges
3. `createApp()` - 33 edges
4. `RivalsImport()` - 26 edges
5. `solve()` - 26 edges
6. `analyzeImage()` - 23 edges
7. `run()` - 23 edges
8. `Matches()` - 20 edges
9. `TextLine` - 19 edges
10. `analyze_image()` - 19 edges

## Surprising Connections (you probably didn't know these)
- `loadTags()` --indirect_call--> `mapTag()`  [INFERRED]
  api/index.js → src/worker/groups.ts
- `mount()` --indirect_call--> `App()`  [INFERRED]
  tests/connections-browser.test.tsx → src/client/App.tsx
- `seedLog()` --calls--> `replay()`  [EXTRACTED]
  tests/app.test.ts → src/shared/elo.ts
- `seeded()` --calls--> `createStore()`  [EXTRACTED]
  tests/store.test.ts → src/client/store.ts
- `seedLog()` --calls--> `skillFromElo()`  [EXTRACTED]
  tests/app.test.ts → src/shared/elo.ts

## Import Cycles
- None detected.

## Communities (72 total, 8 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.06
Nodes (68): accumulate(), applyPlayerRequest(), appOrigin(), compactLog(), connectDatabase(), countEvents(), countOwnedGroups(), createApp() (+60 more)

### Community 1 - "Community 1"
Cohesion: 0.06
Nodes (65): percent(), Props, RivalsImport(), acceptFile(), cancelScan(), chooseFile(), clearPreview(), reset() (+57 more)

### Community 2 - "Community 2"
Cohesion: 0.06
Nodes (24): api(), row(), api(), row(), _actual_winner(), apply_transform(), Capture, _capture_names() (+16 more)

### Community 3 - "Community 3"
Cohesion: 0.07
Nodes (43): ROLE_IDS, AppliedRequest, BaseRow, Claim, ClaimDraft, Draft, EmailRow, EventRow (+35 more)

### Community 4 - "Community 4"
Cohesion: 0.07
Nodes (16): bunSqliteExecutor(), createBunSqliteDatabase(), databaseFromExecutor(), Executor, LibsqlClient, LibsqlDatabase, LibsqlStatement, Result (+8 more)

### Community 5 - "Community 5"
Cohesion: 0.08
Nodes (19): Props, RolePicker(), parseNames(), Props, Roster(), addBulk(), commitDetails(), commitElo() (+11 more)

### Community 6 - "Community 6"
Cohesion: 0.10
Nodes (30): app, env, server, app, config, connectDatabase(), environment(), handler() (+22 more)

### Community 7 - "Community 7"
Cohesion: 0.09
Nodes (33): AdjustEventView, AdjustInput, AdjustOutcome, ELO_MAX, ELO_MIN, ELO_PER_SKILL, EloRosterPlayer, estimateRandomElo() (+25 more)

### Community 8 - "Community 8"
Cohesion: 0.10
Nodes (34): analyze(), bandBox(), bands(), centreY(), classify(), clusterCentre(), colorRuns(), columnSpans() (+26 more)

### Community 9 - "Community 9"
Cohesion: 0.13
Nodes (18): analyze(), _band_box(), _bands(), _classify(), _clean_number(), _cluster(), _color_runs(), _column_spans() (+10 more)

### Community 10 - "Community 10"
Cohesion: 0.15
Nodes (32): eventFormula(), isKFactor(), replay(), applyPlayerRequest(), compactLog(), countEvents(), createApp(), filePlayerRequest() (+24 more)

### Community 11 - "Community 11"
Cohesion: 0.12
Nodes (8): _bbox(), _clamp(), EngineUnavailable, _from_ocr(), _from_predict(), PaddleTextReader, TextReader, run()

### Community 12 - "Community 12"
Cohesion: 0.15
Nodes (14): api(), App(), addTag(), createGroupAction(), deleteGroupAction(), deleteTag(), finishJoin(), renameTag() (+6 more)

### Community 13 - "Community 13"
Cohesion: 0.14
Nodes (8): read_score_number(), scan_image(), TextLine, build(), FakeReader, _font(), _frac(), ScoreNumeralTests

### Community 14 - "Community 14"
Cohesion: 0.14
Nodes (23): cropBitmap(), upscaleBitmap(), Row, TeamColor, toHsv(), analyzeImage(), centreY(), confirmScore() (+15 more)

### Community 15 - "Community 15"
Cohesion: 0.13
Nodes (6): DocumentTests, ExtractionTests, MultiPlayerTests, row_by_name(), run(), ScoreTests

### Community 16 - "Community 16"
Cohesion: 0.08
Nodes (21): compilerOptions, types, extends, include, compilerOptions, jsx, lib, module (+13 more)

### Community 17 - "Community 17"
Cohesion: 0.15
Nodes (11): ScoreRead, analyze_image(), _centre_y(), _confirm_score(), _issue(), _offset(), _read_score(), _read_score_crop() (+3 more)

### Community 18 - "Community 18"
Cohesion: 0.12
Nodes (22): dependencies, @freebuff/auth@0.1.0, hono@^4.13.0, @hono/node-server@^2.1.11, @libsql/client@^0.18.0, onnxruntime-web@^1.31.1, @paddleocr/paddleocr-js@^0.4.2, react@^19.2.0 (+14 more)

### Community 19 - "Community 19"
Cohesion: 0.10
Nodes (21): RatingOutcome, accumulate(), Accumulated, copyBaseline(), emptyBaseline(), findPlayer(), PlayerProfile, PlayerProfileResponse (+13 more)

### Community 20 - "Community 20"
Cohesion: 0.11
Nodes (18): api(), apiJoin(), asUser(), ButtonLike, calls, choose(), env, Field (+10 more)

### Community 22 - "Community 22"
Cohesion: 0.19
Nodes (20): api(), GroupSettingsDialog(), remove(), save(), JoinPanel(), accept(), json(), NewGroupDialog() (+12 more)

### Community 23 - "Community 23"
Cohesion: 0.10
Nodes (21): MatchRoster, RATING_FORMULA, app, Breakdown, call(), DATA_ROUTES, groupFor(), groupIds (+13 more)

### Community 24 - "Community 24"
Cohesion: 0.22
Nodes (14): cleanTags(), createStore(), localKey(), localStore(), readLocal(), readLocalPlayers(), scanRivals(), withElo() (+6 more)

### Community 25 - "Community 25"
Cohesion: 0.14
Nodes (18): button(), cleanScan, click(), env, issueScan, OcrMode, openImport(), pasteScreenshot() (+10 more)

### Community 26 - "Community 26"
Cohesion: 0.12
Nodes (10): child, OCR, probe, python, ROOT, TARGETS, VENV, clean() (+2 more)

### Community 27 - "Community 27"
Cohesion: 0.15
Nodes (17): normalizeTags(), RoundConfig, readTags(), asString(), bootstrap(), ensureColumns(), ensureGroupColumns(), GROUP_COLUMNS (+9 more)

### Community 28 - "Community 28"
Cohesion: 0.18
Nodes (6): crop(), damage_column(), _fixture_image(), _header_box(), _hsv(), PaddleEngineTests

### Community 29 - "Community 29"
Cohesion: 0.16
Nodes (13): startRematch(), RematchDraft, rematchDraft(), RematchPlayer, RematchTeam, MatchEventView, MAX_DAMAGE, MAX_K_FACTOR (+5 more)

### Community 30 - "Community 30"
Cohesion: 0.16
Nodes (15): Box, decodeScreenshot(), DEFAULT_MAX_BYTES, DEFAULT_MAX_DIMENSION, DEFAULT_MIN_DIMENSION, JPEG_MAGIC, PNG_MAGIC, ScanFailure (+7 more)

### Community 31 - "Community 31"
Cohesion: 0.16
Nodes (13): BenchCounts, matchSitOutCounts(), savedRoundSitOutCounts(), sitOutCounts(), GroupInvite, GroupMember, GroupSummary, Round (+5 more)

### Community 32 - "Community 32"
Cohesion: 0.18
Nodes (14): byId, Role, ROLE_COUNT, RoleCoverage, roleCoverage(), roleGapScore(), roleLabel(), roleMask() (+6 more)

### Community 33 - "Community 33"
Cohesion: 0.17
Nodes (15): started, suite, tagged, time(), wall, byRoleFirst(), byTightness(), now() (+7 more)

### Community 34 - "Community 34"
Cohesion: 0.15
Nodes (12): cloneTeams(), emptyTeams(), formatWhen(), Matches(), addRandom(), addTracked(), remove(), reset() (+4 more)

### Community 35 - "Community 35"
Cohesion: 0.21
Nodes (13): CHART, eloChart(), Link, percent(), PlayerLink(), PlayerProfile(), plural(), record() (+5 more)

### Community 36 - "Community 36"
Cohesion: 0.13
Nodes (13): cleanNumber(), cluster(), DamageColumn, damageColumn(), digits(), handleTail(), Hsv, join() (+5 more)

### Community 37 - "Community 37"
Cohesion: 0.13
Nodes (10): happy-dom@^21.0.4, happy-dom, currentUser, env, root, rootHost, runtime, text() (+2 more)

### Community 38 - "Community 38"
Cohesion: 0.23
Nodes (12): TEAM_COLORS, teamColor(), countRoles(), TeamColumn(), formatWhen(), History(), Props, SolverTeam (+4 more)

### Community 39 - "Community 39"
Cohesion: 0.16
Nodes (4): decode(), ImageError, sniff_type(), FailureTests

### Community 40 - "Community 40"
Cohesion: 0.13
Nodes (15): devDependencies, @cloudflare/workers-types@^5.20261019.0, @types/bun@^1.3.0, @types/react@^19.2.0, @types/react-dom@^19.2.0, typescript@^5.9.0, vite@^8.3.0, @vitejs/plugin-react@^6.1.0 (+7 more)

### Community 41 - "Community 41"
Cohesion: 0.36
Nodes (12): importLegacyRounds(), legacyTag(), read(), readGuestTags(), readLocalRounds(), readSitOuts(), removeLocalRound(), saveLocalRound() (+4 more)

### Community 42 - "Community 42"
Cohesion: 0.22
Nodes (9): Bitmap, toImageData(), TextLine, TextReader, bbox(), BrowserTextReader, clamp(), Engine (+1 more)

### Community 43 - "Community 43"
Cohesion: 0.22
Nodes (7): _cluster_centre(), _drop_clipped(), refine_rows(), Row, _row_pitch(), _text_clusters(), RowRefinementTests

### Community 44 - "Community 44"
Cohesion: 0.22
Nodes (11): scope, pending, Candidate, IndexedPair, indexPairRules(), movedPlayers(), selectDiverse(), SolveResult (+3 more)

### Community 45 - "Community 45"
Cohesion: 0.29
Nodes (4): json(), remoteStore(), playerList(), request()

### Community 46 - "Community 46"
Cohesion: 0.16
Nodes (9): MatchPlayerResult, deriveProfile(), percent(), rank(), viewsFromOutcomes(), match(), profileOf(), Seat (+1 more)

### Community 47 - "Community 47"
Cohesion: 0.15
Nodes (13): scripts, build, build:api, build:vercel, dev, ocr:captures, ocr:serve, ocr:test (+5 more)

### Community 48 - "Community 48"
Cohesion: 0.18
Nodes (6): Arrangement, arrangementSpread(), suggestSitOuts(), tightestReachable(), teamSizeFactor(), teamStrength()

### Community 49 - "Community 49"
Cohesion: 0.24
Nodes (11): miniflare@5.20261110.0-beta, miniflare, addTag(), app, base(), call(), createGroup(), Group (+3 more)

### Community 50 - "Community 50"
Cohesion: 0.21
Nodes (10): Claim, ClaimPayload, ConnectDialog(), submit(), PlayerClaimForm(), problem(), RequestsDialog(), run() (+2 more)

### Community 51 - "Community 51"
Cohesion: 0.27
Nodes (7): Props, ResultStatus(), coverageText(), describeSolveResult(), SolvePresentation, SolverPlayer, renderResult()

### Community 52 - "Community 52"
Cohesion: 0.23
Nodes (11): baseName(), Capture, Counts, lines, log(), NAMES, record(), run() (+3 more)

### Community 53 - "Community 53"
Cohesion: 0.24
Nodes (12): approveRequest(), bodyText(), click(), findButton(), mount(), norm(), openGroup(), qa() (+4 more)

### Community 55 - "Community 55"
Cohesion: 0.18
Nodes (8): applyPatch(), initialJoinToken(), profilePath(), ProfileRoute, readProfileRoute(), roleName(), readActiveGroupId(), DEFAULT_K_FACTOR

### Community 56 - "Community 56"
Cohesion: 0.31
Nodes (5): DamageColumn, _join(), parse_row(), RowText, DisplayNameTests

### Community 58 - "Community 58"
Cohesion: 0.22
Nodes (6): Build(), generate(), toleranceHint(), ensureWorker(), solveInWorker(), expectationsFromStrengths()

### Community 59 - "Community 59"
Cohesion: 0.33
Nodes (9): foldProfile(), parseTags(), loadTags(), mapTag(), foldProfileBaselines(), loadPlayerProfile(), loadProfileBaseline(), ProfilePlayerRow (+1 more)

### Community 60 - "Community 60"
Cohesion: 0.39
Nodes (8): normalizeBaseline(), count(), finite(), normalizeBaseline(), readMark(), readRival(), readTallies(), readTeammate()

### Community 61 - "Community 61"
Cohesion: 0.22
Nodes (8): maxDuration, buildCommand, functions, api/index.js, installCommand, outputDirectory, rewrites, $schema

### Community 62 - "Community 62"
Cohesion: 0.39
Nodes (5): @cloudflare/vite-plugin@^1.64.0, @cloudflare/vite-plugin, vite, @vitejs/plugin-react, ocrAliases

### Community 63 - "Community 63"
Cohesion: 0.29
Nodes (5): args, db, proposedK, MatchInput, RatingEvent

### Community 65 - "Community 65"
Cohesion: 0.40
Nodes (5): bruteMinSpread(), walk(), cases, Player, teamSizes()

### Community 66 - "Community 66"
Cohesion: 0.47
Nodes (4): PairRuleSync, syncPairRules(), PairRule, rules

### Community 68 - "Community 68"
Cohesion: 0.67
Nodes (4): TagsDialog(), draftFor(), run(), update()

## Knowledge Gaps
- **8 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `hono` connect `Community 18` to `Community 0`, `Community 3`, `Community 6`?**
  _High betweenness centrality (0.040) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `createApp()` (e.g. with `.batch()` and `.prepare()`) actually correct?**
  _`createApp()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.056049213943950786 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Community 18` to `Community 1`, `Community 35`, `Community 5`, `Community 38`, `Community 50`, `Community 51`, `Community 22`, `Community 55`, `Community 29`?**
  _High betweenness centrality (0.025) - this node is a cross-community bridge._
- **Are the 16 inferred relationships involving `App()` (e.g. with `initialJoinToken()` and `readProfileRoute()`) actually correct?**
  _`App()` has 16 INFERRED edges - model-reasoned connections that need verification._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.05639097744360902 - nodes in this community are weakly interconnected._
- **Why does `createApp()` connect `Community 10` to `Community 3`, `Community 4`, `Community 37`, `Community 6`, `Community 59`, `Community 49`, `Community 20`, `Community 23`, `Community 24`, `Community 25`, `Community 27`?**
  _High betweenness centrality (0.015) - this node is a cross-community bridge._