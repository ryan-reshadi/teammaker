# Teammaker

Balanced teams from an elo-rated roster — now a shared team tracker. Each
**group** is one roster with its own elo history and its own skill tags: make
one per game or friend circle, invite people with a link, or list it in the
public gallery, and choose who can edit. Editors record matches and change
ratings; viewers read everything and build teams on their own device. Who is unavailable, the teams you generate and
the custom teams you build never leave your browser.

A single-page React app served by a Hono Worker on Freebuff Sites, with a D1
database for shared groups and a device-local fallback that works without an
account.

## Run it

```sh
bun install
bun run dev        # http://127.0.0.1:5173
bun run typecheck  # client and Worker TypeScript
bun test           # solver, API, libSQL and browser suites
bun run build      # dist/client assets and the dist/teammaker Worker
```

The dev server runs the real Worker against a local D1 database, so groups,
sharing and ratings work without provisioning anything. With no auth
configuration on a loopback origin the server reports a clearly labelled
`Local preview` identity; that fallback never applies on a hosted origin or to
incomplete sign-in configuration.

## What it does

On smaller screens, **Menu** opens the group and account controls. Escape
closes it. Use the section shortcuts to jump directly between Roster, Build,
Rounds and Matches. Generation controls stay with the builder.

- **Groups** — the header switches between your groups and creates new ones.
  Each group has its own players, elos, match log, K and tags. Groups you own
  and groups shared with you appear in one list; the chip beside the switcher
  says whether you are the owner, can edit, or are view-only.
- **Visibility** — the owner sets who can see a group. **Public** groups are
  listed in Explore and anyone can join them; **Open to view** groups are
  listed, readable and usable for building, but joining needs an invite; the
  two owner switches decide whether visitors may ask for a new player, an
  existing one, or neither (invite links only). **Private** groups are
  reachable only through an invite link. Existing groups stay private, and an
  owner can change the level at any time in **Group settings**.
- **Gallery** — **Explore** lists every public and open group, newest activity
  first, with the owner, player and member counts and tag labels. The search
  box matches group names, owner names, tag labels and player names. No account
  is needed to browse or to open a listed group: the roster, profiles, balanced
  and custom builders and profiles all work read-only, and every edit stays
  refused. A public group offers **Join group**; an open one offers a player
  request when its owner allows it.
- **My groups and bookmarks** — **My groups** (in the header, the account menu
  and at `/groups`) lists your groups in three sections: **Owned**, **Shared
  with you** (a group an invite link or an approved request let you into) and
  **Bookmarked**. The bookmark control appears on Explore cards, in the header
  while a group is open, and on each card in My groups. A bookmark is a
  shortcut, not a permission. If access ends — you are removed, the group turns
  private or it is archived — the app says so once, in a notice that opens the
  bookmarked list, and the group stays under **No longer available** with the
  reason and a **Remove** action instead of disappearing; it reopens on its own
  if access comes back. Bookmarks belong to the account, so device-only mode
  has none.
- **Sharing** — the owner opens **Share** and creates a viewer or editor invite
  link. Anyone signed in who opens the link joins with that role; a visitor
  without an account can **Continue as guest** instead, which opens the group
  read-only in that browser from the link alone. Every active
  link stays in the panel with its own **Copy**, so one link goes out to as many
  people as needed instead of minting a new one each time; a link made before
  copying was supported says so and can only be revoked. The same panel lists
  everyone with access, including which link brought them in: change a role or
  remove somebody at any time. Links can be revoked and stop working
  immediately, and only the owner is sent their addresses. There is no email
  lookup or delivery, by design.
- **Player connections** — joining needs no player: **Join group** grants the
  role at once, and guests never pick one. Connecting is a separate, optional
  step: the visitor picks the roster player they are (“I'm already on the
  roster”) or proposes a new one with a display name and username — never an
  elo. Either choice is sent as a request
  with their account email (an account without one is asked for an address on
  the form) and an optional note; joining happens immediately, and any editor
  approves or dismisses the claim from **Requests**, which names the invite link
  each request arrived through — a revoked link shows only its role and date, so
  nobody is handed a dead link. A member who joined without
  connecting is prompted in the group and can file the same request from there;
  once approved, the connection follows the account to any device. An approved
  new player starts at 0 elo with no tags and the proposer's email. Players can
  carry several emails (alternate accounts) and one email can sit on several
  players;
  editors connect or disconnect emails from a player's details.
- **Shared edits** — a stale match edit keeps your work open. Refresh the
  group, compare the saved winner and damage, then choose whether to keep
  your draft. If a reply goes missing, check the log. **Retry unchanged**
  uses the original request ID. In group settings, **Keep my changes**
  carries over just the fields you edited. Review the others before saving.
  See [shared writes and recovery](docs/improvements/2026-12-27/shared-writes.md)
  for the supported routes, retention window and rollback procedure.
- **Roster** — add a player with a name and a rating. The ten-tick control shows
  the elo band and seeds a new player at rating × 100; the badge beside it shows
  the exact elo and opens an advanced field that edits it directly. A player's
  name opens their profile, and the row's **Edit** action renames them, sets
  their username and manages their connected emails. "Add several at once"
  pastes up to 50 names separated by newlines or commas (everyone joins at
  5 / 500). When importing a device roster into an empty shared group, the
  app keeps exact Elo and imports up to 50 players per request. Keep the
  same group open until the import finishes. A retry skips confirmed batches
  in this visit. The original roster stays on the device. The
  add-player form and that bulk link fold away under **Add a player** with its
  own chevron, remembered per group on this device. The header tracks player
  count, total elo, average and how many are unavailable on this device. Each placard folds to two compact lines: the name and elo on the
  first, so the name always reads in full, with username, connected emails, team
  and availability beneath it. Its own chevron on the first line folds that one
  placard, while **Collapse all / Uncollapse all** in the panel head folds the
  whole roster; the choice is remembered per group on this device. Folding eases
  the placard's height and settles its contents in, so the list slides rather
  than jumping (and holds still under reduced motion). The list has its own
  scroll rail on desktop and a capped scroll area on narrow screens, so the
  builder stays in view.
- **[Player archive](docs/improvements/2026-12-27/player-archive.md)** in the
  shared roster lets editors restore a removed player with the original
  history and current Elo. Account links stay disconnected. Check any
  matches with active names or usernames before restoring.
- **Sort and filter the sidebar roster** — the find field matches every word of
  a query against names, usernames, connected emails and tag labels, while the
  tag chips and an **Unavailable** chip narrow the list in one tap. **Sort**
  offers rank, elo, name or the custom order the full roster arranges, so both
  views describe the roster the same way per group on this device. A narrowed
  list says how many players are left and offers **Clear filters**; ranks stay
  the whole roster's, so nobody is renumbered. Sorting and filtering ease each
  row to its new place and settle revealed rows in, and hold still under
  reduced motion. Filters are session-only: a reload shows everyone again.
- **Full roster** — **View full roster** opens a full-screen grid of everyone in
  the group. Choose which details each card shows (username, emails, elo, rank,
  tags, team, availability), switch between compact and comfortable density, and sort
  by rank, elo, name or a custom order. In custom order, cards can be dragged
  into place or moved with arrow buttons; the field, density and ordering
  choices are remembered per group on this device. A player's name opens their
  profile in the same small dialog as the roster rows, over the full-roster
  view.
- **Skill tags** — each group defines its own tags (up to 16) in the **Tags**
  dialog. Any player can carry any number of them. Tags are used to give each
  team a working composition, not just equal totals, and editors can rename,
  reorder or delete them; deleting a tag removes it from its players.
- **Build** — pick 2–8 teams and an elo tolerance from 0 to 2000, then generate.
  Each result is colour-coded team columns with per-team elo sums, a balance bar
  that draws each team's share of the elo-only win odds, and a spread chip,
  paged through up to 12 arrangements. The odds are read from that bar rather
  than a printed percentage, and a custom column with no odds to show keeps the
  bar on its size-weighted strength. When the available players do not divide evenly, size
  counts: a team's total is scaled by 5% per player above an even share (and
  5% less per player below it), so the bigger team is weighted higher and the
  spread, tolerance and win odds all measure that effective strength.
  Generated teams normally stay within one player of an even share, but a
  lopsided shape such as 2 v 5 is generated too when it is the only split that
  fits the tolerance, and it always appears after the even-sized splits.
  **Pair rules** keep chosen players together or apart as
  hard constraints, and **Tag preference** can trade up to 50 or 100 extra spread
  for fuller tag coverage. In all builders and bench tie-breaks a new player's
  zero placeholder counts as 500 Elo, matching the first rated game. Building
  a team leaves the roster and rating log alone.
- **Custom teams** — switch the builder's function menu from **Balanced** to
  **Custom** to build a split by hand. There a placard is a placement card: tap
  it once to pick the player up, then tap a team (or Bench) to put them there,
  or drag from anywhere on the card — its grip included — onto a team. A small
  person button beside the name opens the player's profile, and the rating, tag
  and remove controls step aside until you leave Custom. While a player is picked
  up, the pinned bar offers every team, the bench and a cancel, so a narrow
  screen still reaches the columns below the roster; Escape or a second tap on
  the card cancels. Teams also have a remove button, and dragging back onto the
  roster unassigns. Custom columns show the
  same live elo sum, size weighting, odds bar, spread and role coverage as a
  generated split, and can be saved as a round. Empty columns are not teams, so
  they do not change the even share or inflate the spread, and everyone left
  off a team is saved on the bench. **Undo Custom change** restores the last
  draft after a move, clearing teams, removing a filled column or generating
  balanced teams. Undo respects the current roster and availability. Reloading
  or switching groups clears the draft and its undo history.
- **Optimize** — the third item in the builder's function menu builds teams to a
  plan instead of to an even spread. Give each team its own size and the tags it
  should cover, add the same **Pair rules** the balancer takes, and set a **Tag
  allowance**: the search always places the strongest roster it can, then
  prefers the lineups that meet the most per-team tag goals, giving up at most
  that much placed elo to do it. A roster larger than the slots is trimmed to its
  strongest players and the rest are benched; a smaller one fills what it can.
  Results show each team's missing goals as chips, the covered goal count, the
  best placed elo found against the ceiling the sizes allow, and can be saved as
  a round. Initial sizes distribute odd players across the teams up to the
  ten-player default limit. The preview names any bench players. Win odds
  and saved spread use the same size weighting as Custom, ignoring empty slots.
- **Mark Unavailable** — a per-player toggle. It is stored in this browser only, separately
  for each group, and never written to the shared roster. When the available
  players do not divide evenly, the helper names who should be unavailable (fewest logged
  matches sat, then lowest skill) and can apply it in one click. Logged matches
  are the source; saved rounds on this device are the fallback.
- **[Plan session](docs/improvements/2026-12-27/session.md)** below Build rotates
  the bench across 2–12 rounds. Set attendance, reserve spots and preview
  repeat teammates, opponents and Elo gaps. Save to this device and enter
  results from Saved rounds only after play.
- **Matches** — log a played match with two to eight teams: pick roster players
  or add unnamed randoms, enter each player's damage, add or remove teams, and
  pick the winning team. Every match is kept in an editable, reorderable log;
  editing or deleting one replays the ratings that follow it. The group K applies
  to every new match. **Rematch** refills the form with the same line-ups and
  blank damage and no winner selected. Choose a winner explicitly for each
  new match. If the save succeeds but the log fails to reload, **Refresh match
  log** retries the read alone. The elo badge opens a per-player sparkline and before/after
  history. **Import from RIVALS Screenshot** reads a Tab scoreboard into the same
  form for review.
- **[Preview ratings](docs/improvements/2026-12-27/rating-preview.md)** when
  editing a result shows how the correction would change current Elo, including
  later matches and archived players. Earlier, Later and Delete open this
  review before applying. Cancel keeps the draft. A group change requires
  a fresh review.
- **[Search log](docs/improvements/2026-12-27/log-explorer.md)** in Matches
  finds entries by label, player, outcome, date or adjustment reason. Jump to
  the original entry or, as an editor, review a filtered JSON export for the
  import workbench. Labels are optional and placement matches are skipped.
- **[Import matches](docs/improvements/2026-12-27/workbench.md)** in Matches
  opens the batch workbench for editors. Review local CSV or JSON, map
  players, resolve possible duplicates and undo draft changes before
  explicitly appending results. Confirmed matches are scored in file order.
- **[Match intelligence](docs/improvements/2026-12-27/intelligence.md)** in Matches
  shows a player's form, Elo path, damage share and results with and against
  others. Filter by recent appearances or minimum games. Download numeric
  totals only when you choose.
- **Profiles** — every roster player has a profile: record and win rate, current
  and longest streaks, last-10 form, peak and lowest elo, their average share of
  their team's damage, an elo chart, recent matches, the most and least common
  teammates, the best duo, and the biggest 1v1 rival with the head-to-head and
  two-team duel record. Any member opens anyone's profile by clicking their
  name in the roster, and teammate and rival names — each followed by that
  player's username — link to theirs. The player your approved claim holds is
  marked **You**, and the account menu opens its profile, even when the claim
  carried a typed address rather than your account's own. Everything is
  derived from the match log; a squash folds a running summary forward first,
  so lifetime totals and rivalries survive the log being trimmed. A profile
  also opens full screen at a shareable `/player/<group>/<player>` address,
  where **Copy link** copies that address and **Back to roster**, Escape and
  the browser's back button return to the group. A link opened signed out
  asks you to sign in and then reopens it.
- **Your players** — **Your profile** in the account menu opens `/me`, which
  lists every public or open group where an approved claim still connects your
  account to a live player, naming that player and their username, elo and
  tags. Each row opens its group. Private groups, pending claims and a
  disconnected email stay off the page; groups you own or edit without holding
  a player are not listed. It is private to your account and separate from the
  roster player profile. Opened signed out, it asks you to sign in and then
  returns to the page.
- **Use a lineup** — **Copy teams** gives you a plain text list of team
  members without ratings, contact details or bench names. **Edit in Custom**
  starts from a generated lineup or saved round with current ratings. Review
  any missing or unavailable players before replacing a draft. Shared group
  editors can use **Enter result** to fill the match form from the same teams.
  Add damage, select the winner and log the match to update ratings.
- **Saved rounds** — saving a round keeps a snapshot of the teams, tolerance,
  spread and bench in this browser, for this group. It is never synced, and each
  card shows the spread under the current size weighting, so an older snapshot
  saved with raw sums still reads like the builder would rate it. The whole
  panel can be collapsed from its header. Existing account rounds are offered
  once for import into the browser. **Undo delete** restores the most recently
  deleted snapshot in date order until you save, leave the group or reload.
  If storage is full or blocked, a warning explains why the change failed.
- **Live updates** — while a group is open, its members join that group's
  realtime room and a **Live** chip lists who is online. Another member's edit
  arrives as a revision signal and the tab reloads the authoritative data from
  D1; this tab's own writes never announce themselves as a teammate's. The
  revision poll stays as the guarantee: every 15 s while the room is healthy,
  every 2.5 s otherwise, and at once when the tab regains focus. Open forms keep
  their draft; the new data lands behind them. A refresh that fails is retried
  on the next poll and says the tab is behind until it lands. If the owner
  removes you from the group, the socket closes and the poll drops its shared
  data, telling you access was removed instead of leaving a stale roster on
  screen. Realtime is a Sites feature: the deployed site binds it, and without
  the binding (the Vercel build, ordinary `bun run dev`) the chip reads
  **Polling for updates** and every other behaviour is unchanged. Guests and
  visitors get no ticket, because who is looking is membership data.
  To exercise the room locally, run both Workers under Wrangler — helper first,
  then the app with `wrangler.realtime.jsonc` (that file's header has the two
  commands). `bun run dev` stays the everyday server and simply reports
  offline.

### Permissions

| Capability | Owner | Editor | Viewer |
|---|---|---|---|
| Read roster, tags, elo, match log | yes | yes | yes |
| Open any player's profile (record, teammates, rivals) | yes | yes | yes |
| Add/rename/remove players, edit elo, tags, log/edit matches | yes | yes | — |
| Connect/disconnect player emails, approve or dismiss player requests, assign a member to a player from the share menu | yes | yes | — |
| File or cancel your own player-link request | yes | yes | yes |
| Rename group, change K | yes | yes | — |
| Invite links, member roles, remove members, delete group | yes | — | — |
| Availability, generated and custom teams, saved rounds (this device) | yes | yes | yes |

Public joining is a viewer seat: a signed-in visitor joins a public group with
one click and may add their own player (at the rounded average of the live
roster, 500 when it is empty) with no approval, because it is a new record. A
claim on an *existing* player is still a request an owner or editor applies, so
nobody can take over someone else's history. A visitor to an open group files
a request only when the owner left that kind of request on; filing it grants
the viewer seat at once. A non-member never receives the member list or account
emails, and every write answers 403.

Which invite link a member or a request came through is share-menu information:
the owner is handed the link again, an editor sees which role and when, and a viewer never does. The share menu also names the player each person holds and lets an owner or editor assign another; that writes the same approved claim and email link an approval leaves, so the represented-player page and "You" pick it up. Editors assign other members, and connecting their own account — like approving their own claim — is the owner's call. Invite links and roles stay owner-only. The server is the authority. Every `/api/groups/:id/*` route resolves membership
from `group_members`; non-members get 404 (no existence leak) and viewers get 403
on any mutation. Client role state is display only. A bookmark is a per-account
shortcut and never a permission: saving one needs the same access as reading
the group, and opening it still goes through the guard, so a bookmark to a
group whose access ended reports that instead of granting anything. All
mutations are same-origin checked, and responses are `Cache-Control: private, no-store`. Every
response also carries a CSP with `frame-ancestors 'none'`, nosniff, a
same-origin referrer policy and a permissions policy. Sources are
same-origin by default, with these exceptions: `script-src` adds
`'unsafe-eval'` and `'wasm-unsafe-eval'`; `style-src` adds `'unsafe-inline'`;
`worker-src` and `img-src` add `blob:`; and `img-src` and `connect-src` add
`data:`. The OCR stack drives most of them: PaddleOCR's SDK builds named error
constructors with `new Function` at import, ONNX Runtime needs wasm compilation,
and it fetches its bundled wasm through a data URL. `'unsafe-eval'` is a
document-wide permission for every script, not a scoped allowance for the OCR
code; CSP cannot limit eval to one library. `style-src 'unsafe-inline'` covers
React's inline style attributes, and the remaining image and worker allowances
cover the screenshot preview and client-side workers. No third-party origin is
allowed. Connected player emails
are editorial data: owners and editors see them on the roster, a viewer gets
the players without the addresses. The unauthenticated health and invite
reads, and the log-replaying profile and match reads, are rate-limited per
instance.

## How the balancing works

Everything lives in `src/shared/balance.ts`: pure, deterministic, no React, no
DOM, no network, so the same code runs in a Web Worker, in tests and on the
server.

1. **Even team sizes first.** With `P` available players and `N` teams,
   `base = floor(P/N)` and exactly `P % N` teams hold one extra player. The
   search also covers shapes whose teams sit up to two players away from an even
   share — a 7-player, two-team round can come out 2 v 5 — so a tolerance the
   even sizes cannot meet still yields teams. The even sizes keep most of the
   time budget, and every lopsided shape is ranked behind every even split.
2. **A global bound.** For total elo `S` and tolerance `t`, any valid split must
   keep every team sum inside `(S - (N-1)t)/N <= sum <= (S + (N-1)t)/N`.
   Bounds are rounded to integers, and the search prunes the moment a partial
   team sum passes the upper bound, or a full team falls short of the lower
   bound.
3. **Canonical enumeration.** Players are visited strongest first, teams open in
   order, and a final canonical key guards against twins, so each partition is
   produced exactly once.
4. **Caps.** The search stops after 300 ms, 500,000 nodes or 200 valid results.
   `exhaustive: true` means the whole tree was visited; otherwise the count is a
   lower bound and the interface says so.
5. **Variety.** Candidates are sorted by how far their team sizes stray from an
   even share, then spread, then tag gaps, then squared deviation from the mean,
   then greedily thinned so each new arrangement is the one furthest from
   everything already chosen. Up to 12 are shown, so the lopsided shapes sit at
   the end of the page.
6. **Fallback.** When no valid split fits, a greedy assignment refined by
   best-swap hill climbing returns a **best effort** split, labelled as such and
   never presented as the true closest.

Tag coverage means: for every tag held by at least `N` players (enough for one
per team), count the teams with none of it. Lower is better. A tag held by fewer
players than there are teams is a specialist, never a "gap". The solver indexes
coverage against the group's own tag ids, so custom tags work exactly like the
original roles.

### Guarantees and limits

- Every arrangement uses each available player exactly once, with teams as
  even as possible. A lopsided shape is only ever a complete split that fits the
  tolerance, and it is listed after the even-sized ones.
- With `exhaustive: true`, the count covers every valid split at that tolerance
  (and pair rules, when set). When false, it is a lower bound.
- Win odds come from the same `expectationsFromStrengths` helper as the rating
  engine. They are elo-only: tags and damage are not part of the estimate, and
  the team column's bar is each team's share of them.
- Team sums are the primary balance; tags break ties or trade within the chosen
  allowance. There is still no notion of individual matchups.
- The search is bounded, not exhaustive by construction. Large rosters with a
  loose tolerance can hit the result or time cap; the caption then reports a
  lower bound rather than claiming completeness.
- Pair rules and tag preference are session-only. Saved rounds record the teams
  and bench they produced, not the builder controls that found them.

## How optimizing works

`src/shared/optimize.ts` is the second pure search, built on the balancer's
shape: same pair-rule handling, same bounded depth-first walk, same worker.

1. **A plan, not a target.** The caller supplies one goal per team: a maximum
   size and the tag ids that team should cover. Sizes may differ, so a night can
   run 4 v 3 v 3 with a different composition goal for each team.
2. **Strongest roster first.** The walk visits players strongest first and
   branches to every team with a free slot, plus the bench when the roster
   outnumbers the slots. A bound on the strongest players still unplaced and the
   slots that remain prunes a branch as soon as it cannot come within the
   allowance of the best lineup found.
3. **Tags break the elo tie.** A greedy lineup seeds the search so a short
   budget still returns something. Candidates are then ranked by team goals
   covered, then by placed total elo, then by a canonical key, so the same plan
   and roster always produce the same lineup.
4. **Allowance.** `eloAllowance` is how far below the strongest lineup a split
   may sit before it stops being eligible. At 0 the strongest lineup wins and
   tags only break exact ties; a wider allowance lets a tag-covering player
trade in for a slightly higher-rated one.
5. **Pair rules stay hard.** Together and apart rules prune the walk and also
   keep a pair from being split between a team and the bench; an unsatisfiable
   plan reports `constraintFailure` rather than showing a lineup that breaks
   them.
6. **Caps and fallback.** 400 ms in the builder, 500,000 nodes, and the 200
   best candidates; the seed is the best-effort answer when the search is cut
   short, and `exhaustive: false` says a stronger lineup may exist. Up to 12
   lineups are returned, thinned so each is the furthest from those already
   chosen.

Max placed elo is the sum of the strongest `slots` players, ignoring pair rules;
the result reports it beside the best lineup actually found, so a plan that
cannot reach its ceiling shows the gap instead of hiding it.

## How the ratings work

`src/shared/elo.ts` is pure and deterministic, like the solver.

- **Scale.** 100–1000, where 100 points is one point on the 1–10 control. Creating
  a player at 1–10 sets their elo to rating × 100; the control mirrors the current
  band, and changing it snaps the elo to the new band's anchor.
- **New matches use formula 7.** The roster players who played exchange whole
  points. Their gains and losses sum to exactly zero, including on uneven
  teams and at the rating limits. A benched player keeps their rating. A
  match with only one roster player still counts toward their record but
  leaves Elo unchanged. No inactivity adjustment or attendance bonus applies.
- **Result.** The builder's size-weighted team strengths determine the
  expected win shares. For each roster player, take 1 for a win or 0 for a
  loss and subtract the team's expected share. Subtract the average of those
  differences over the roster players in the match. This accounts for teams
  that have different numbers of tracked players.
- **Performance.** Compare every pair of roster players, including teammates.
  Divide each player's damage by their number of enemies. For each pair,
  subtract the player's share of their combined Elo from their share of
  combined damage per enemy. Two zeroes contribute zero. The other player
  receives the opposite term. Average each player's terms across the other
  roster players and multiply by 0.6. A player with twice a peer's rating
  meets expectations by dealing twice their damage per enemy. Consistently
  exceeding expectations earns credit even on a losing team.
- **Limits and rounding.** Multiply the sum of the two terms by K. Cap each
  change at the available room on the 100–1000 scale. If gains exceed losses,
  scale down gains proportionally, and vice versa. Both sides distribute
  the same rounded total, giving leftover points to the largest fractional
  remainders. The match details show a balance correction when this changes
  an individually rounded delta. If nobody has room to give or receive
  points, ratings stay put.
- **Newcomers and randoms.** A newly approved player at 0 is unrated until
  their first rated match. Formula 7 seeds them at 500 before exchanging
  points. Untracked players occupy a full slot at the pre-match average of
  the tracked players. Their damage is recorded but does not set the odds
  or earn or cost the roster points.
- **History.** The one-time [Elo migration](#recalculating-match-history)
  applies formula 7 to earlier matches. Unconverted logs continue to use
  their stored rules until the migration runs.
  Adding a player, seeding an unrated player or manually adjusting Elo can
  change a group's total. A group's ratings measure relative skill, and a
  player who rarely plays has fewer opportunities to correct a poor seed.
- **K.** A per-group setting from 8 to 64, default 32, applying to new matches
  only. Changing it freezes the K that produced existing ratings and never
  replays the log.
- **Replay.** Ratings start at each player's creation elo (`base_elo`) and are
  recomputed from the ordered event log. Editing, reordering or deleting an event
  restores exactly the ratings history would have produced. At 1000 events the
  oldest 500 are folded into each anchor and deleted; ratings never move, but that
  history is gone. The cut moves past an older-formula match only when replaying
  it from the new window start would change its K, and a full log with no safe
  cut refuses the write instead.
- **Reading the log.** Only the requested page loads result rows and
  reconstructs Elo breakdowns. Bench counts and historical provisional K
  still account for earlier appearances. Profiles and player histories read
  the stored outcomes without recalculating the matches.
- **Deleting players.** Removing a player archives them (`players.deleted_at`)
  rather than erasing the row, so every replay seeds them as before and nobody
  else's elo moves.

Run `bun scripts/compare-elo.ts` to compare v6 and v7 on the same seeded
3v3 seasons. The simulation varies attendance, skill, initial ratings and
damage noise. Its skill model assumes proportional damage. The results
measure drift and learning under that assumption, not real-world accuracy.

### Recalculating match history

Deploy the formula 7 app first. Run the migration while nobody is editing
the roster or match log. It covers every group with matches, including
archived players. It needs the current database schema and group assignments.
Use a SQLite file path in place of `--turso` for a local database. The Turso
option reads `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` from the environment.

```sh
bun scripts/migrate-elo.ts --turso          # Read-only preview
bun scripts/migrate-elo.ts --turso --apply  # Back up, write and verify
bun scripts/migrate-elo.ts --turso          # Confirm no differences remain
```

The script replays the retained log from each player's `base_elo`, using the
original match K or the group's historical K for unversioned matches. It
preserves lineups, winners, damage, event order and manual rating targets.
An absolute adjustment can now have a different delta because its starting
rating changed. This explains why the roster change can differ from the
points created by old matches. A nonzero `removed` count means an earlier
compaction deleted events. Only the surviving log can be recalculated.

One transaction saves the previous ratings, event payloads and result values
in `elo_v7_backup` by group and revision, updates the affected rows and
increments each changed group's revision once. A revision conflict or missing
result slot stops the migration. Treat the backup as private match history.
The script reads the stored data back and replays it again. A successful
rerun reports zero for `converted`, `changedResults`, `changedPlayers` and
`oldMatchNet`. Normal builds and application startup do not run this script.

## Migrating an existing workspace

On the first `GET /api/groups`, an account that still has pre-groups rows gets a
deterministic group (`g:<sub>`) named **My roster**. Its K comes from the old
account setting, the roles the roster actually used become that group's tags
(keeping their ids), and players, events, results and legacy rounds are attached
in one batch. Running it twice cannot create a second group. A brand-new account
starts with no groups and a **Create your first group** panel.

Legacy saved rounds are readable once through `GET .../rounds`; the owner's
browser imports them into localStorage one time and marks the group as checked,
so later loads never duplicate them. Nothing writes saved rounds to the server
any more.

## Data model

```sql
groups(id TEXT PRIMARY KEY, owner_sub TEXT, owner_name TEXT, owner_email TEXT,
       name TEXT,
       k_factor INTEGER, visibility TEXT, allow_create_requests INTEGER,
       allow_represent_requests INTEGER,
       rev INTEGER, created_at INTEGER, updated_at INTEGER, deleted_at INTEGER)

group_members(group_id TEXT, user_sub TEXT, role TEXT, display_name TEXT,
              email TEXT, invite_id TEXT, created_at INTEGER, updated_at INTEGER,
              PRIMARY KEY (group_id, user_sub))

group_invites(id TEXT PRIMARY KEY, group_id TEXT, role TEXT,
              token_hash TEXT UNIQUE, token TEXT, created_by_sub TEXT,
              created_at INTEGER, revoked_at INTEGER, expires_at INTEGER)

group_player_emails(group_id TEXT, player_id TEXT, email TEXT,
                    added_by_sub TEXT, created_at INTEGER,
                    PRIMARY KEY (group_id, player_id, email))

group_player_requests(id TEXT PRIMARY KEY, group_id TEXT, requester_sub TEXT,
                      requester_name TEXT, email TEXT, kind TEXT,
                      player_id TEXT, name TEXT, username TEXT, note TEXT,
                      invite_id TEXT, status TEXT, decided_by_sub TEXT,
                      decided_at INTEGER, created_at INTEGER,
                      updated_at INTEGER)

group_bookmarks(user_sub TEXT, group_id TEXT, created_at INTEGER,
                lost_at INTEGER, noticed_at INTEGER,
                PRIMARY KEY (user_sub, group_id))

group_tags(group_id TEXT, id TEXT, label TEXT, short TEXT, sort INTEGER,
           created_at INTEGER, updated_at INTEGER,
           PRIMARY KEY (group_id, id))

players(id TEXT PRIMARY KEY, owner_sub TEXT, group_id TEXT, name TEXT,
        username TEXT, skill INTEGER, elo INTEGER, base_elo INTEGER,
        tags TEXT, sitting_out INTEGER, deleted_at INTEGER,
        created_at INTEGER, updated_at INTEGER)

rating_events(id TEXT PRIMARY KEY, owner_sub TEXT, group_id TEXT,
              position INTEGER, kind TEXT, payload TEXT,
              created_at INTEGER, updated_at INTEGER)

rating_results(event_id TEXT, owner_sub TEXT, group_id TEXT, slot TEXT,
               player_id TEXT, name TEXT, elo_before INTEGER,
               elo_after INTEGER, delta INTEGER,
               PRIMARY KEY (event_id, slot))

group_rating_meta(group_id TEXT PRIMARY KEY, legacy_k INTEGER, created_at INTEGER)
group_squashes(group_id TEXT PRIMARY KEY, removed INTEGER, squashed_at INTEGER)

-- Migration-only backup of the rows the Elo v7 script replaced. Private match
-- history; only scripts/migrate-elo.ts reads or writes it.
elo_v7_backup(group_id TEXT PRIMARY KEY, rev INTEGER NOT NULL,
              saved_at INTEGER NOT NULL, players TEXT NOT NULL,
              events TEXT NOT NULL, results TEXT NOT NULL)

-- One JSON summary per player of what a squash removed, so a profile can keep
-- lifetime numbers after the log is trimmed.
group_player_profiles(group_id TEXT, player_id TEXT, stats TEXT,
                      updated_at INTEGER,
                      PRIMARY KEY (group_id, player_id))

rounds(id TEXT PRIMARY KEY, owner_sub TEXT, group_id TEXT, config TEXT,
       created_at INTEGER)

users(user_sub TEXT PRIMARY KEY, name TEXT, email TEXT, email_verified INTEGER,
      created_at INTEGER, updated_at INTEGER, last_login_at INTEGER)

user_identities(provider TEXT, provider_sub TEXT, user_sub TEXT, email TEXT,
                email_verified INTEGER, created_at INTEGER, last_seen_at INTEGER,
                PRIMARY KEY (provider, provider_sub))
```

`users` is one row per account, keyed by the same `user_sub` every other table
uses, so changing sign-in provider never moves a group, a player or a rating.
`user_identities` maps a provider's subject to that account and records the
email it last saw; the sign-in fallback uses it to recognise an account across
providers. `groups.owner_email` mirrors the owner's account email for the share
list (the member list uses `group_members.email`).

`players.tags` is a JSON array of that group's tag ids. `elo` is the live
rating, `base_elo` is the replay anchor, and `skill` is a derived mirror kept for
older readers and saved rounds. `sitting_out` remains on the table for old rows
but is no longer read or written; the API rejects it. `owner_sub` is the
creator/audit column; every route scopes by `group_id` after checking
membership. The old `settings`, `rating_meta` and `log_squashes` tables are read
only during migration.

`elo_v7_backup` exists only after `scripts/migrate-elo.ts --apply` runs. It
holds one row per migrated group: the pre-migration ratings, event payloads and
result values at that revision. No runtime route reads it; treat it as private
match history and delete it once the migration is confirmed.

`group_player_emails` is many-to-many on purpose: one player may be held by
several emails (alternate accounts) and one email may sit on several players.
Emails are labels, not identities — every route still authorizes on the account
`sub`, and no membership or role is ever granted by email. `group_player_requests`
holds pending claims (one per member per group) and keeps approved rows as the
account's own record of the connection; only an editor's approval touches the
roster, and an approved new player is inserted at 0 elo with no tags and the
requester's email attached.

`group_invites.token` is the raw token kept beside its hash so the owner can copy
an active link again; only the owner's share-view response carries it, and a link
created before the column existed keeps `''`, which is why it can be revoked but
not re-copied. `group_members.invite_id` and `group_player_requests.invite_id`
record which link someone came through — attribution for the share menu, never
an authorization key.

`group_player_profiles` holds one JSON summary per player of the matches a
squash removed: rated totals, the best and worst rating swing, the run it ended
on, and each teammate and rival tally. A profile adds that summary to the kept
log, so trimming never rewrites a lifetime number, and the panel says how much
was folded. A cut made before profiles existed cannot be reconstructed; the
panel reports it as missing rather than guessing.

## Guest mode vs shared

`src/client/store.ts` exposes one `Store` interface scoped to a group, with two
implementations — plus a read-only guest store that reaches the server through
the invite cookie and refuses every write.

| | Local (guest) | Shared (signed in) |
|---|---|---|
| Storage | `localStorage`: one device-local group | D1 through the group API |
| Header chip | "This device only" | "Synced" |
| Sharing | — | invite links with owner/editor/viewer |
| Survives reload | yes, on this browser | yes, on any device |

A **listed group** is a fourth way in: a public or open group answers its read
routes for any signed-in account or signed-out visitor, with the same read-only
contract as a guest seat. Opening one from Explore never writes the device's
active group, and a group that stops being listed returns the tab to Explore.

**Continue as guest** on an invite is a third mode: no account, no membership,
no player chosen. The invite token rides in an HttpOnly, `SameSite=Lax` cookie
and the group's read routes answer exactly as they would for a viewer — the
roster, the match log, profiles and the live poll — while every write answers
403. The seat lasts for the visit, is scoped to the one group its link names,
and dies when the owner revokes the link. Signing in later starts an ordinary
join, and a signed-in visitor never sees the guest seat at all.

When a signed-in account has an empty group and this device holds a guest
roster, an import prompt copies the players in, creating any missing tags by
label first. The guest workspace keeps its own tags in localStorage; a device
that already had role tags starts with exactly those, and a fresh one starts
with none.

Availability, generated teams and saved rounds are always device-local. The active
group is remembered per device too.

## Accounts

One account is active at a time, and **Sign in** always asks the provider which
one to use, so a signed-out visitor chooses instead of being dropped back into
the last account. The account menu keeps up to five accounts this device has
signed in on, sealed in an HttpOnly `teammaker_accounts` cookie with the same
`SESSION_SECRET` as the session. **Switch account** re-issues a session for one
of them; **Forget** removes one. Signing out clears the app session, the
handshake and the legacy Freebuff cookie, and drops only the current account
from the switcher — the others stay. Without `SESSION_SECRET` there is no
remembered list and only the active account exists.

The remembered list is a device credential: anyone using that browser profile
can switch into those accounts without the provider, so sign out and forget on
a shared machine. Rotating `SESSION_SECRET` clears every session and every
remembered account.

The header's account name is the menu. **Your profile** opens `/me`;
**Player profile** opens the roster profile of the player this account holds
in the open group, greyed out with the reason when there is none or more than
one; **Switch account** lists the other remembered accounts, each with a
**Forget** action; **Add another account** starts a fresh sign-in; and
**Sign out** clears only the current account. Signed out with remembered
accounts, the same menu lists them so one can be chosen again.

## API

| Method | Path | Notes |
|---|---|---|
| GET | `/api/session` | current user, auth mode, database availability, remembered accounts |
| POST | `/api/accounts/switch` | form `{ sub }`; signs in a remembered account, same-origin, 30/min |
| POST | `/api/accounts/forget` | form `{ sub }`; removes a remembered account |
| GET | `/api/health` | liveness and schema state |
| GET | `/api/gallery` | public and open groups, `?q=` and `?offset=`; no account needed, 60/min |
| GET | `/api/me/profile` | the public/open groups where your approved claim holds a player |
| GET | `/api/bookmarks` | your bookmarked groups, each with whether it can still be opened |
| PUT/DELETE | `/api/bookmarks/:id` | save or clear one; saving needs ownership, membership or a listed group, clearing always works |
| POST | `/api/bookmarks/acknowledge` | stop showing the lost-access notice for this account's bookmarks |
| GET | `/api/groups` | groups you own or belong to, with your role |
| POST | `/api/groups` | `{ name, visibility? }`; 25 owned groups per account |
| GET | `/api/groups/:id` | group, tags, members and your role; members carry the link they joined through for owners and editors |
| PATCH | `/api/groups/:id` | `{ name?, kFactor?, visibility?, allowCreateRequests?, allowRepresentRequests? }`; name and K by an editor, visibility and the switches by the owner |
| POST | `/api/groups/:id/join` | `{ player?, claim?, note?, email? }`; a public group's one-click viewer join, optionally with a new player or a claim |
| DELETE | `/api/groups/:id` | archives the group; owner |
| GET | `/api/groups/:id/rev` | revision for the live poll |
| POST | `/api/groups/:id/realtime-ticket` | single-use room ticket for a member; 403 for a guest or visitor, 503 where realtime is unbound |
| GET | `/api/groups/:id/players` | oldest first |
| POST | `/api/groups/:id/players` | `{ name, username?, skill, tags? }` or `{ players: [...] }` |
| PATCH | `/api/groups/:id/players/:pid` | `name`, `username`, `skill`, `elo`, `tags`; never `sittingOut` |
| POST | `/api/groups/:id/players/:pid/elo` | `{ elo, reason? }`, logs an adjustment |
| GET | `/api/groups/:id/players/:pid/profile` | derived profile; any member, archived players included |
| GET | `/api/groups/:id/players/:pid/history` | one player's slice of the kept log, oldest first |
| DELETE | `/api/groups/:id/players/:pid` | archives the player; their history stays |
| GET | `/api/groups/:id/players/archived` | editors only, 40 per page, optional `before` cursor |
| POST | `/api/groups/:id/players/:pid/restore` | restore an archived player, requires `X-Group-Revision` |
| GET | `/api/groups/:id/matches` | the newest page of the ordered rating log; `before` walks older by position, `limit` defaults to 100; `total` and the bench cover the whole kept log |
| POST | `/api/groups/:id/matches` | `{ label?, teams, winner }`, 2–8 teams |
| PATCH | `/api/groups/:id/matches/:mid` | `{ input }` and/or `{ position }` |
| DELETE | `/api/groups/:id/matches/:mid` | removes the event and replays |
| GET/PUT | `/api/groups/:id/settings` | `{ kFactor }` per group, 8–64 |
| POST | `/api/groups/:id/tags` | `{ label, short? }`; up to 16 tags |
| PATCH/DELETE | `/api/groups/:id/tags/:tagId` | rename/reorder, or delete and strip |
| POST/GET | `/api/groups/:id/invites` | owner creates `{ role }` → link; lists active links with their `url` for the owner |
| DELETE | `/api/groups/:id/invites/:inviteId` | revoke; owner |
| GET | `/api/groups/:id/members` | people with access; members only |
| PATCH/DELETE | `/api/groups/:id/members/:userId` | role or removal; owner |
| PUT | `/api/groups/:id/player-assignments/:userId` | `{ playerId }` or `null`; connects that member's account to a live player, replacing any earlier connection; editor, and only the owner for their own account |
| GET | `/api/groups/:id/player-requests` | pending claims; editors see all, members their own, plus the players their approved claim holds; each claim names the invite link it arrived with |
| POST | `/api/groups/:id/player-requests` | `{ claim, note? }`; any member, viewers included |
| POST | `/api/groups/:id/player-requests/:rid/approve` | applies the claim; editor |
| DELETE | `/api/groups/:id/player-requests/:rid` | dismiss (editor) or cancel your own |
| POST | `/api/groups/:id/players/:pid/emails` | `{ email }`; editor, up to 10 per player |
| DELETE | `/api/groups/:id/players/:pid/emails/:email` | disconnect an email; editor |
| GET | `/api/invites/:token` | preview before joining, including the roster |
| POST | `/api/invites/:token/accept` | joins with the link's role; an optional `{ claim, note? }` files a request |
| POST | `/api/invites/:token/guest` | read-only guest seat: sets an HttpOnly cookie so the link's group answers reads without an account |
| GET | `/api/groups/:id/rounds` | legacy snapshots for one-time import |

Data routes answer 401 when signed out (unless the group is listed or the
visitor holds an invite seat), 404 for a private group you cannot see, 403 for
a write your role does not allow (or a foreign origin), 400 for invalid input,
413 above 64 KB and 503 when no database is bound.

## Tests

`bun test` runs these suites:

- `tests/visibility.test.ts` — the visibility levels and read access: private
  stays 401/404, public and open answer signed in and signed out with no member
  list or emails, visitors cannot write, only the owner changes visibility,
  public joining (including a player at the group average and the empty-roster
  500), a pending existing-player claim, the transparent request switches and
  the membership an approval materialises.
- `tests/gallery.test.ts` — only live public and open groups are listed, search
  covers names, owners, tags and players with literal `%`/`_`, paging is stable,
  the payload carries nothing sensitive, and the endpoint is open and
  rate-limited.
- `tests/bookmarks.test.ts` — saving a group you can read is idempotent and
  lists only shortcut fields; a private group you were not let into answers
  404; a lost seat, an archived group and a group turned private are reported
  with `lostAt` and can still be cleared; access coming back clears the record;
  acknowledging is per account; and the routes are per-session and same-origin.
- `tests/me-profile.test.ts` — approved claims appear with their player, while
  pending, dismissed, disconnected, archived, private and other accounts do
  not; duplicate approved rows collapse and tags follow the group's own list.
- `tests/visibility-browser.test.tsx` — the real app: browsing Explore signed
  out, opening a card read-only, the owner switching a group between public,
  open to view and private from its settings, joining a public group with a
  created player at the average, a transparent group with requests off, and
  `/me` opening its group.
- `tests/my-groups-browser.test.tsx` — the real app: the owned/shared split at
  `/groups`, arrow keys between tabs, bookmarking an Explore card and finding it
  under Bookmarked, the lost-access notice and its “No longer available” row
  with **Remove**, and **Got it** keeping the notice quiet across a reload.
- `tests/groups.test.ts` — group CRUD, invite join/preview/revoke and copying an
  active link again (owner only), the invite link a request and a member came
  through, viewer refusal on every mutating route, player-claim requests (create and link, approval,
  cancellation and the 0-elo start), editor-managed emails, non-member 404s,
  cross-group isolation, owner-only sharing, tag scoping and stripping,
  device-local availability, read-only legacy rounds, and idempotent migration of a
  pre-groups workspace.
- `tests/profile.test.ts` — the profile derivation (record, streaks, form, peak
  and low elo, team damage share, teammates with least-common and best duo, the
  biggest-rival tie-break, three-team and random handling) and the squash fold
  (summary plus window equals the whole log, repeated cuts compose, a corrupt
  baseline is ignored, and a replay can rebuild the views a fold consumes).
- `tests/elo.test.ts` — point conservation, rating limits, attendance,
  skill changes, uneven and mixed teams, random players, deterministic replay,
  edit/delete/reorder, K changes, squash behaviour and formula compatibility.
- `tests/migrate-elo.test.ts` — historical replay, manual adjustments, backup,
  repeat runs, missing data and transaction rollback.
- `tests/balance.test.ts` — team sizes, known splits, brute-force cross-checks,
  capped searches, wider shapes and their ranking, pair rules, tag coverage
  ranking and availability suggestions.
- `tests/optimize.test.ts` — per-team sizes, the strongest-roster objective,
  the elo allowance trading a weaker player in for a tag goal, per-team tag
  goals and misses, hard pair rules (including an unsatisfiable plan), and
  unknown or absent tag goals.
- `tests/customTeams.test.ts` — manual assignment and moving between teams,
  team-count resizing, roster/availability reconciliation, the live custom stats
  against the same size weighting and odds the solver uses, and empty columns
  neither inflating the spread nor hiding unassigned bench players.
- `tests/optimize-browser.test.tsx` — the real builder in Optimize mode: the
  function menu, per-team sizes and tag goals, generating a lineup through the
  inline fallback, and saving it as a round.
- `tests/customTeams-browser.test.tsx` — the real custom-team components in a
  DOM: a saved round records unassigned players on the bench, and the phone drop
  dock offers every team and the bench while highlighting the drop target.
- `tests/roster-controls-browser.test.tsx` — the real sidebar roster in a DOM:
  the find field narrowing by name and tag label and clearing on Escape, tag
  chips stacking and clearing, and a sort reordering the rows while saving only
  the group's sort and order.
- `tests/rosterView.test.ts` — full-roster field/density/sort preferences, the
  sidebar's word, tag and availability filters, custom-order reconciliation and the
  rank, elo, name and custom orderings.
- `tests/roles.test.ts` — the legacy catalogue, tag normalization, coverage
  (including a group's own tag ids) and custom-tag ranking.
- `tests/app.test.ts` — the real API against Miniflare D1: group-scoped CRUD,
  tags, match replay, squash, archived players, isolation and refusals.
- `tests/auth.test.ts` — the Google round trip with only the token exchange
  stubbed: PKCE start parameters, open-redirect refusal, a missing or forged
  handshake, linking an existing account so its groups survive, a tampered or
  expired session cookie, and signing out of both providers at once.
- `tests/limit.test.ts` / `tests/joinRoute.test.ts` — the fixed-window limiter
  (keyed by the host's own address header) and the join-token shape that keeps `/join/…` from rewriting an API path.
- `tests/libsql.test.ts` — the production libSQL adapter against Bun SQLite:
  schema up/down migration, groups, tags, legacy events and squash.
- `tests/rivals-browser.test.tsx` — the real import panel in a DOM, submitting
  through the actual Worker into a group.
- `tests/connections-browser.test.tsx` — the whole player-connection journey
  through the real components: invite preview, link and new-player claims,
  joining without connecting, a signed-out visitor continuing as a guest to
  read and use the roster with no player picked, member-filed claims, invite-page claims where an
  account with no email types an address (both link and create, validated and
  normalised), viewer refusals, the editor review queue, cancellation and
  dismissal, replaying an already-approved claim without duplicating anything,
  an approved connection recognised on a fresh device, and the roster's email
  chips.
- Plus `tests/history.test.ts`, `bench.test.ts`, `rematch.test.ts`,
  `rivals.test.ts`, `rivals-layout.test.ts`, `presentation.test.ts`,
  `text.test.ts`, `pairRules.test.ts`, `store.test.ts` and `body-limit.test.ts`.

`bun run typecheck`, `bun test` and `bun run build` are the pre-deploy checks.
`bun run build:api` regenerates the committed `api/index.js` Vercel bundle.

## Deploying to Vercel

The app deploys to two hosts from one codebase. `src/worker/db.ts` defines the
small `Database` interface the routes use; Cloudflare D1 satisfies it directly,
and `src/server/libsql.ts` implements it over libSQL/Turso for Node hosts.

| Piece | Cloudflare (Sites) | Vercel |
|---|---|---|
| Browser bundle | `dist/client` | `dist-client` (`bun run build:vercel`) |
| Server | `dist/teammaker/index.js` | `api/index.ts` → a Node function |
| Database | D1 binding `DB` | libSQL over HTTP |

The Vercel function is a **committed bundle**: `bun run build:api` compiles
`server/vercel.ts` into the self-contained `api/index.js`. Vercel's Node builder
transpiles an `api/*.ts` entry without bundling it, so relative imports into
`src/` break at runtime; one file with only package imports cannot fail that way.
Run `bun run build:api` and commit `api/index.js` after changing anything under
`src/worker`, `src/server` or `server/`.

1. **Project settings** — Framework Preset **Other**, Build Command
   `bun run build:vercel`, Output Directory `dist-client`, Install Command
   `bun install`, Node **22.x**. Dashboard values win over `vercel.json`.
2. **Database** — Vercel Marketplace → Turso → install, then copy
   `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`. No migration step: the first
   request runs `CREATE TABLE IF NOT EXISTS` plus the column guards, including
   the group tables and `group_id` columns.
3. **Sign-in** — create an OAuth client in Google Cloud Console (type **Web
   application**) with `https://<your-domain>/auth/google/callback` as a
   redirect URI, then set `APP_ORIGIN`, `GOOGLE_CLIENT_ID`,
   `GOOGLE_CLIENT_SECRET` and `SESSION_SECRET` (32+ random bytes) in
   **Production** only. Publish the consent screen before real users arrive:
   while it is in Testing, only the accounts you list can sign in. Signing out
   clears the app session and the legacy Freebuff cookie by name, and every
   sign-in asks the provider which account to use, so a sign-out is never
   undone by a cached provider session.
4. **Check** — `/` returns HTML, `/api/session` reports `database: true`, and a
   signed-out group route is 401.

Environment names are the same everywhere:

| Variable | Where | Purpose |
|---|---|---|
| `TURSO_DATABASE_URL` | Vercel | libSQL connection |
| `TURSO_AUTH_TOKEN` | Vercel | libSQL token |
| `APP_ORIGIN` | Vercel / Sites | canonical origin for cookies, CSRF and invite links |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Vercel / Sites | Google OAuth client; the secret stays server-side |
| `SESSION_SECRET` | Vercel / Sites | signs the session and remembered-accounts cookies; rotating it signs everyone out and forgets the switcher |
| `FREEBUFF_CLIENT_ID` / `FREEBUFF_ISSUER` | Vercel / Sites | optional: keeps sessions issued before the switch valid |

## Publishing

Only when asked. Create or inspect the site, run `sites_add_storage` for `DB`,
then build and deploy with `deploy.json`. Sign-in uses a Google OAuth client
this project owns, so `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and
`SESSION_SECRET` belong in Sites → Secrets, never in the repo: the project is
no longer secret-free, and rotating `SESSION_SECRET` signs every visitor out.
`APP_ORIGIN` is still the canonical origin. `sites_enable_auth` and `FREEBUFF_*`
are only needed while sessions issued before the switch are still being
honoured; read `node_modules/@freebuff/auth/AGENTS.md` before changing that
fallback.

## Current limits

- Saved rounds are capped at the newest 60 per group, per device.
- A custom team draft, the builder's function choice and the Optimize goals are
  session-only; only the round snapshot is kept.
- The server keeps the newest 1000 rating events per group; older ones are
  squashed into the anchors as described above, and a group's match list only
  covers the kept window. A squash keeps its newest 500 whenever they replay to
  the same ratings, and only cuts further to drop a match still inside someone's
  provisional window; if it cannot cut safely it leaves the log alone and the
  write is refused. The cap covers every event, adjustments included: a
  rating edit on a full log is refused the same way instead of appending. Profiles
  fold a summary of the removed events first,
  so their totals, teammates and rivals survive; a cut made before profiles
  existed cannot be recovered and is reported as missing.
- At most 200 players, 16 tags, 25 owned groups and 100 members per group.
- Live updates use the group room and its **Live** presence chip where realtime
  is bound. A server without a room advertises that in the session so
  the client goes straight to polling. The revision poll runs every 15 s while the room
  is healthy, every 2.5 s otherwise, and at once when the tab regains focus (see
  Live updates above). Simultaneous edits are last-write-wins.
- Invite links are multi-use until revoked and can be copied again from the
  share menu; there is no expiry UI yet. A link created before the token was
  kept can be revoked but not re-copied. The token stays in the invite row so
  the owner can copy an active link again; only the owner is ever sent it, but
  a database reader could replay it.
- Rate limits live in each server instance, so they bound one caller rather
  than a distributed flood.
- The OCR weights are pinned files under `public/models` (21.5 MB). That fits
  the Vercel build; a Sites deployment's 10 MiB per-asset limit would need them
  split or moved to R2.
- Player requests are reviewed in the app. Nothing is emailed, and a claim stays
  pending until an editor applies or dismisses it.
- Screenshot import runs entirely in the browser and needs no extra deployment.

## Optional public visitor counts

Vercel Web Analytics on the Hobby plan counts only a single explicitly permitted anonymous landing event on the canonical HTTPS root with no query, hash, referrer or private workspace/account/room. Global Privacy Control and Do Not Track suppress collection. Off by default every visit; Keep off cancels and stores only a local refusal. Any app interaction before opting in or movement away from the landing page disables counting. No player names, groups, room codes, profile paths, private messages or custom events are collected. Vercel processes the public URL, browser/device metadata and general location for aggregate counts. Opt-in counts are a lower bound; Hobby's shared monthly event cap applies. No paid plan or service.
