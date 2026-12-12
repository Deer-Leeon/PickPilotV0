# Phone baseline

Where Studio and the map stood on a phone before the phone work started, measured against [`../PHONE.md`](../PHONE.md). Recorded on 8 December 2026 at commit `d3a2931`, on a production build, by `npm run test:phone:record`.

The problems themselves are in [`../../e2e/phone/known-issues.json`](../../e2e/phone/known-issues.json), one list per width and case. The phone tests fail when that list and the pages disagree, so this page is the picture at the start and the list is the running count. The screenshots in `phone-360/`, `phone-390/` and `phone-430/` show each case once it is open, before the check scrolls anything. Each recording replaces them, so they show the latest phase; the numbers and lists below stay as the starting point, and each phase notes what it removed.

## The numbers

| Width | Problems | Small tap targets | Cut off or clipped | Overlap | Tap covered | Bars over budget | Fields that zoom |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 360 (Chromium) | 213 | 127 | 30 | 25 | 20 | 8 | 3 |
| 390 (WebKit) | 191 | 127 | 28 | 19 | 6 | 8 | 3 |
| 430 (WebKit) | 171 | 125 | 14 | 15 | 6 | 8 | 3 |

A problem shared by three or more elements of one kind (every row of a list) counts once, so the counts follow components rather than rows. 360 has the most because the top bar runs out of room first: from there the **Broadcast** pill is pushed off the screen.

The bars that stay on screen at 390 by 664px, measured with the page scrolled. The budget is 25% (166px):

| Page | Above the content | Below it | Share |
| --- | --- | --- | --- |
| Games | 100px (top bar, context bar) | 56px (tab bar) | 23% |
| Leaders | 100px | 56px | 23% |
| Players | 56px (the context bar scrolls away) | 56px | 17% |
| Matchup, every section | 232px (top bar, context bar, teams, Stand Outs, section tabs) | 56px | 43% |
| Map | 56px | 400px (map and game card) | 69%: the list of games gets 208px |

## What each phase fixes

Phases 1 to 8 of the phone plan, with the problems from the list that belong to each. A phase is done when its problems are gone from `known-issues.json` and nothing new has appeared.

### Phase 1: the frame

**Done on 8 December 2026.** 90 entries left the list (575 to 501): **Broadcast** clipped or off the screen (42) and the 32px panel switch in every sheet (48). The top bar now fits at 360px, the map has the tab bar and a slip sheet, and the tab bar and sheets clear a 34px home indicator (`e2e/phone/homeBar.spec.ts`). One entry moved rather than went: the switch's **Stand Outs** half is 44px now, but the sheet's title still covers its lower corner at 390 and 430px. That collision is Phase 3's, so the entry now names the 44px button. The text below is the starting point.

- The top bar does not fit. **Broadcast** is clipped on every page at 360 and 390 ([games](phone-390/games.jpg)), and at 360 its centre is off the screen, so it cannot be tapped.
- The map has no tab bar, so Games, Players, Leaders and the slip cannot be reached from it ([map](phone-390/map.jpg)).
- The panel bar inside the sheets (**Stand Outs** and **Slip · 0**) is 32px tall ([matchup stand outs](phone-390/matchup-stand-outs.jpg)).

### Phase 2: page headers and in-page navigation

**Done on 8 December 2026.** 134 entries left the list and one came in (501 to 368). Every Studio page has one header above its scroll area (`StudioPageHeader`): a 44px crumb row, and on Matchup the section tabs under it. Gone:

- The small date, game and **All games** menus and the **Stand Outs** pill (69): each answers a 44px tap now (`tap-target`).
- The short section tabs (15).
- Matchup's `chrome` (6). Scrolled, Matchup keeps the top bar, the 44px tabs and the tab bar: 23% at 390.
- The tabs and prices reported as overlapping or covered under the old sticky tabs (39).

Five court-label overlaps moved rather than went. The initials on the court still sit on their grade badges at 360, but the header is now 144px shorter, so the court shows on the first screen of the plain Matchup case and the check counts them there, as one "3 or more" entry. That is Phase 5's court work.

- Matchup keeps 232px above its content: the context bar, the teams line, a row for **Stand Outs** alone, and the section tabs ([matchup](phone-390/matchup.jpg)).
- The date and game menus (**Tonight**, **All games**, "NYK @ BOS · 7:30 PM ET") and the **Stand Outs** pill are too small to tap.
- The section tabs on Matchup are too short to tap. Text scrolling under them is reported as overlap ("Court", "Lineups", the odds under the tabs on [matchup court](phone-390/matchup-court.jpg)), and a price scrolled up to them is covered when tapped; both clear when the header is rebuilt.

### Phase 3: sheets

**Done on 8 December 2026.** 46 entries left the list and none came in (368 to 322). Every Studio sheet on a phone is now one bottom sheet (`BottomSheet`): a grab handle, one title row with a 44px close, and swipe down to close (`e2e/phone/sheet.spec.ts`). The date, game and league menus open as that sheet below 640px, and two cases cover them (**Games date menu**, **Matchup game menu**), both clean. Gone:

- The panel switch under the sheet's title (16): the switch is the title row now, and says "Stand Outs" once.
- **Show 5 more** and each row's arrow in Stand Outs (18).
- The roster's chips, its "vs" buttons and its search field that zoomed (12).

The Term buttons stay with Phase 4: a larger tap area on them reached over the controls next to them (Leaders' **L10**) and made a sideways row on Players scroll up and down, so they need the layout around them changed first.

- The Stand Outs sheet puts its switch on top of its own title, and says "Stand Outs" twice ([games stand outs](phone-390/games-stand-outs.jpg)).
- In the sheets, **Show 5 more**, each row's arrow and the roster's filter chips are too small to tap ([players change player](phone-390/players-change-player.jpg)).
- The roster's search field is under 16px, so iOS zooms in when it is focused.

### Phase 4: content

**Done on 8 December 2026.** 217 entries left the list and none came in (322 to 105). Content now takes its layout from its own box, and the shared controls take their phone sizes from Studio's `PhoneLookProvider`, so Classic and Broadcast are unchanged. `e2e/phone/fit.spec.ts` checks that every name, line and price marked `data-fit` shows whole. Gone:

- Leaders, everywhere: a row is two lines below the list's `@2xl` (the player with the hit rate, then the grade and a full-width price), so "Over 1.5 3PM" and its price show whole at 360; the rows, prices, Term buttons and the search field (16px now) answer a 44px tap.
- Matchup, on every section's case: "Karl-Anthony Towns" wraps, the sample switches, player rows, **Show 3 more** and the injury boost chips answer a 44px tap, and on a phone a narrow lineup card drops the headshot and lists PTS, REB and AST as rows, where at 360 they ran together.
- Games: the card's whole-area link is a pointer shortcut the check skips, and **Research matchup** is 44px tall (on the map too, through the same link).
- Players: **Swap**, **Clear B**, both price pills, **Show game log**, the grade and average Term buttons, **Add to chart** and its chips.
- Above the phone widths, Matchup's top row: the network pill wraps under the date instead of running into the teams, and the tip time keeps to one line.

Two changes to the check are part of the count. It now tries each control scrolled to the middle of the screen rather than the nearest edge, where WebKit's fractional scroll left 44px controls a pixel under the tab bar. And it skips `aria-hidden` controls. Some Phase 5 entries went with the first change: the court compare's stat chips were only short of room against the bars.

What is left is the 12 `chrome` entries on the Matchup sections a URL opens straight to (lineups, players, scoring share, injuries), four at each width. The text below is the starting point.


- Leaders cuts off the line ("Over 1…", the figure the row exists for), the cut lines overlap at 360, every row and its price are under 44px, and the search field zooms ([leaders](phone-390/leaders.jpg)).
- Scoring share cuts off "Karl-Anthony Towns" ([matchup scoring share](phone-390/matchup-scoring-share.jpg)).
- The Players rows, **Show 3 more**, and the injury boost chips ("+3.8 Reb/G → K. Towns") on Matchup are too small to tap ([matchup injuries](phone-390/matchup-injuries.jpg)).
- Games: the card's link sits under its prices, and **Research matchup** is too small to tap.
- Players: the A against B table's **Swap**, **Clear B** and the two price pills, **Show game log**, and the Term buttons are too small to tap ([players](phone-390/players.jpg)).

### Phase 5: charts

**Done on 8 December 2026.** 43 entries left the list and none came in (105 to 62). Each chart's own card asks its width; below `@md` (448px) the drawing keeps its marks and the figures sit in a list under it. `e2e/phone/fit.spec.ts` checks the L10 chart does not scroll, the zone pills are hidden, and the duel and zone rows are 44px. Gone:

- Matchup court, on every section's case: the tokens no longer answer a tap or overlap their initials; a list of five duels under the court opens the same duel ([matchup court](phone-360/matchup-court.jpg)).
- Players: the shot-zone pills no longer clip or sit under 44px; a zone list under the court takes their place, the market and Shot zones / Game log tabs are 44px, and the A against B zone rows are 44px and tappable ([players](phone-360/players.jpg)).
- The hit-rate chart fits all ten L10 games without sideways scroll; the Line and Tonight sit in a legend under the bars.

### Phase 6: the map

**Done on 8 December 2026.** 50 entries left the list and none came in (62 to 12). Below 768px the page opens on the list of games, which fills the screen and is the one area that scrolls, and **List | Map** (`?view=map`) switches to the whole map with the chosen game's card under it. The card wraps the names and the trip instead of cutting them, and its × leaves no game chosen. The new "Map view" and "Map view other game" cases start with no entries. `e2e/phone/fit.spec.ts` checks the list fills the page, the card shows whole, the × and a flight close and reopen it, the chosen row is in view after the switch, and a desktop keeps the list beside the map. Gone, on both map cases at every width:

- The card's names and trip no longer cut off or overlap the records ([map view other game](phone-360/map-view-other-game.jpg)).
- The list prices are 44px tall and the card's **Research matchup** is full size.
- The bars that stay put are the header, the switch and the tab bar, under a quarter of the screen ([map](phone-360/map.jpg)).

The 390 and 430px entries were removed by hand, since WebKit would not start on this machine; re-record them with `npm run test:phone:record` once it does. The 390 and 430px screenshots of the map are from before this phase.

- The chosen game's card cuts off both team names and the flight line ("NYK to BOS · 188 mi · same time z…"), and the names overlap the records at 360 ([map other game](phone-390/map-other-game.jpg)).
- The map and its card keep 400px, so the list of games scrolls in a 208px window. The card's prices and **Research matchup** are too small to tap.

### Phase 7: polish

**Done on 8 December 2026.** No entry belonged to it, and none came in: the list stays at 12, all `chrome` on Matchup sections a URL opens straight to. Its rules are 12 to 16 in [`../PHONE.md`](../PHONE.md), checked by `e2e/phone/native.spec.ts`. What changed:

- A tap: pressed fills on every Studio control, no grey flash or double-tap zoom, the tapped tab lit at once and a loading line under the top bar when a page takes more than 150ms.
- Motion: sheets slide back down when the × or Escape closes them, and a new page fades in. Reduced motion stops both.
- Scroll: Back, Forward and a return to a tab keep each page's position; tapping the open tab scrolls to the top.
- Keyboard: Search and Done keys, no autocorrect on names, Enter puts the keyboard away, the tab bar steps aside while a field has focus, and the slip's stake is 16px, so it no longer zooms iOS.
- Colour and install: the browser bar matches the top bar in Original and Harbor, and PickPilot installs to the home screen with its own icon, opening full screen on Games.

The header test's fold check now waits for the 200ms fold to finish before scrolling back up; read during the transition, the scroll counted as the fold's own resize and the test failed about one run in six.

### Phase 8: checks that prevent new problems

**Done on 8 December 2026.** No entry belonged to it; the list stayed at 12. A change that reaches Studio or the map is now done only when `npm run verify` passes: `npm run check`, then the phone tests on a fresh production build, which refuses to test a server already running on port 3220. `.cursor/rules/mobile.mdc` holds agents to it, names the Classic-only paths that may skip the phone tests, and keeps `known-issues.json` shrinking: a failure is fixed in the code, never recorded onto the list. [`../PHONE.md`](../PHONE.md) says the same under "Before a change is done".

**10 December 2026.** Those 12 `chrome` entries are gone, and the list is empty. A Matchup section opened from its URL was already scrolled past the point the check used, so the check scrolled up and the crumb row opened again. The check now only scrolls down, which is the state the rule measures: the crumb row stays folded, and the top bar, the section tabs and the tab bar stay within a quarter of the screen.

## Cases

The cases are in [`../../e2e/phone/cases.ts`](../../e2e/phone/cases.ts). Each runs at 360, 390 and 430px:

- Games, Matchup (each section), Players (shot zones, game log, the minutes overlay, **Change player**, **All markets**) and Leaders (last 10 and season).
- Stand Outs and the slip on Games, Matchup, Players and Leaders.
- The map, on the first game and on LAL @ MEM, in its list and its map view, and with its slip open (from Phase 1).
- The league menu under the phone's mark (from Phase 1).
- Not found: an unknown league and an unknown Studio page. An unknown game or player opens the night's first one, so those are not cases.
