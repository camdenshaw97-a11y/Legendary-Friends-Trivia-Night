# Changelog

## 1.15 — January 1, 2027

- The launcher's "Manage running games" panel can now watch this game: with the admin PIN it opens the TV's
  view of a room, without sound and without any controls. A watcher doesn't count as a TV or a player.

## 1.14 — January 1, 2027

- Game Night's launcher can now end a game that was left running. With the admin PIN, its "Manage running
  games" panel lists the rooms open here and ends any of them. Every TV and phone in an ended room shows
  "This game was ended" and forgets it, so the room can't come back by itself. Saved games are kept.
- The same panel shows who is connected right now, by name.

## 1.13 — December 26, 2026

The same tools the newer games have, in Legendary Friends' own stone and gold.

- **A top bar on every phone**: the logo, the room code, **?** for How to play, and **≡** for the menu.
- **Admin controls.** Menu, then Admin controls, then the PIN (`ADMIN_PIN` on the server). Pause, skip ahead, heal everyone, win the fight, call the run, fix anyone's gold or health, make someone else captain, rename, kick, and block a name from coming back.
- **Pause.** The captain, an admin or the TV can stop the clock. Everything picks up where it was, even after a server restart.
- **The captain's phone sets up the run**: the road, fights, monster strength, answer clock, question packs and bots. The TV still can too. Everyone else sees what's coming.
- **Fight by fight**, a recap of every monster: how many questions it took and who did the damage. It's in the menu during the run, and on the last screen.
- The phone lobby has a QR code and a share button. The TV lobby shows the game in four steps.
- Fixed: the True and False buttons fill the row, and the heroes on the final ranking are no longer squashed.
- A kicked phone can no longer slip back in on its old key.

## 1.12 — December 26, 2026

**A walkthrough for first-time hosts**
- The TV now walks people through the start, one step at a time: whoever is in charge scans in first, then everyone else joins,
  and it says who has to tap start. It leaves by itself when the game starts.
- On the phone in charge, a card says what to do next, with a start button when the game is ready.
- "Skip the walkthrough" (TV) and "Hide" (phone) are remembered. A small button brings it back.
- Opening the TV page on a phone now offers to set that phone up as the TV, full screen, from Game Night.
- It is the same file, guide.js, in every game. It only reads the lobby and presses its buttons.

## 1.11 — December 23, 2026

- **Black Pack** (new pack, 57 questions, every question type). Food, family, church, hair, music, TV and sayings, with just a little history. It is written to be funny and playable for the whole table, whoever is sitting at it.
- Like the other packs here, it is on by default; tap it off on the TV before a run to leave it out. A TV that remembers its settings from an earlier game keeps those, so tap it on there the first time.

## 1.10 — December 19, 2026

- **Phones only.** No TV needed any more. On the join screen, type your name and tap **No TV? Start a phones-only game**: that phone starts the room and joins it, and everyone else joins with its code as usual.
- In a phones-only game every phone gets a **Board** button that shows the TV screen right on the phone, full size and turned sideways. The phone that started the game sees the real TV screen there, so its settings and buttons work; everyone else sees a view-only copy with the sound off.
- The starting phone keeps the TV screen running out of sight, so the room keeps its big-screen controls, sound and backup: a refresh, or a server restart, brings the game back from that phone.
- A game started on a TV works exactly as before; the Board button only shows in phones-only games.
- Shared code: `phones.js` (the same file in every TV-led game), a few lines in `tv.html` (`?frame=own|view`), and a `phones` flag on the room in `server.js`.

## 1.9.0 — December 17, 2026

- **Player profiles.** A phone with a Game Night profile now shows a "Play as" switch on the join screen: Guest (the default) or the player's own profile. Phones without a profile get a small "Track your stats" link to the hub.
- When a game ends, the results of everyone who played as their profile are saved to their stats on the Game Night hub (win or loss, score, and a few numbers from this game). Guests and bots are never saved, and nothing is sent when nobody played as a profile.
- Saving needs `RESULTS_KEY` on Render (the `game-night-profiles` env group). Without it the game plays exactly as before.
- Shared code: `profiles.js` (the server side) and the "Game Night profiles" block at the end of `common.js`. Master copies live in the Game-Night repo under `profiles/`.

## 1.8.0 — December 17, 2026

**Back to Game Night**
- Every phone and TV page now has a way back to the Game Night page (friendgamenight.onrender.com) to switch games. It is the same in every game on Game Night.
- Phone: a small house button at the left of the status bar while you're in a game, and in the top-left corner on the join screen.
- TV: a "Game Night" tab at the top. It fades away after a few seconds so it stays off the screen, and comes back when you move the mouse.
- If the page is in a room it asks first ("Switch games?"), since leaving takes this phone out of the game, or takes the big screen away. On the join screen it goes straight back.

## 1.7.0 — Dec 14, 2026

**Bot difficulty, bot by bot**
- Every bot in the TV's party list now has its own difficulty slider under its hero: Rookie, Easy, Normal, Hard or Expert. It sets how often that bot knows the answer: Rookie about 25–40%, Easy 40–55%, Normal 50–80% (exactly as before), Hard 75–90%, Expert 90–98%. New bots start at Normal. Slide it and let go; it takes effect straight away, even mid-quest.
- The party list rows on the TV are a little tighter so a full party of eight still fits with the sliders.
- The version number on the start screens now reads 1.7 (it had been left at 1.5).
- The setting is kept if the server restarts mid-game.

## 1.6.1 — Dec 14, 2026

**TV screens fit**
- The question panel during a fight is a fixed size, and anything that didn't fit was cut off: the bottom rows of a big List It, the last answers of a Hidden Question with seven or eight answers, the second row of picture cards (and their TRUE/FALSE labels), long questions. Every panel on the TV now shrinks its contents to fit when they'd spill over, so nothing is ever cut off.
- List It lays its slots out in 3 columns past 6 answers and 4 columns past 12, so the long lists (up to 14) stay readable instead of shrinking to nothing. Hidden questions with more than 6 answers use 3 columns.
- Big headings ("ROLL FOR YOUR LIVES", long monster names) stay on one line and shrink to fit the card instead of wrapping under the next line.
- The battle strip ("JACK THE LANTERN GOES DOWN!", "STRIKES BACK") used to stay on screen after the round, sitting on top of the Victory, Roll for your lives and Party falls cards. It now clears when the fight moves on.
- The extra "EVERYONE IS DOWN" banner that covered the Roll for your lives card is gone (the card says it).
- With 7 or 8 heroes, the party plates at the bottom cut names short (BARTHO…). Names now shrink to fit their plate.
- The end screen with 8 heroes no longer runs off the top and bottom.

**Phones**
- The Sell button in the bag fits on one line.

## 1.6 — Dec 14, 2026

**Items now work on their own, like the bag says**
- Shield, Double-Damage Scroll and Second Chance said "works on its own" in the bag, but they only did anything if you tapped them first, and there was no button to tap. So they sat in the bag forever and filled it up. Now they work straight from the bag: a Shield blocks the next strike that would hit you, the Scroll doubles your next right answer, and Second Chance gives you another pick the next time you're wrong. Each one is used up when it fires.
- Auto-Revive and Lucky Dice already worked this way and still do.
- Bots now use their items too: they plant a Scarecrow Decoy just before the monster strikes, drink Hint and Mystery Potions, and a bot Mage uses Clairvoyance.

**Getting rid of items**
- Every item in the BAG tab has a new button. At a shop it says **Sell** and pays back half the price. Anywhere else it says **Toss** and throws the item away (it asks first).
- When your bag is full, the BAG tab says so, since new loot can't fit until you make room.

**Hero abilities you can see**
- Every hero's ability was checked one by one and they all fire, but most of them did it silently. The TV now calls them out: QUICKDRAW ×2, DRAIN +60, DOUBLE DAMAGE over the monster when a hero hits; BOUNTY ×2 on the Bounty Hunter's boss gold; 👻 PHASED, 🛡️ BLOCKED and ⚙️ ARMOR on the monster's strike (before, a Shield block and a Ghost dodge both just said DODGED); SHIELD WALL on the Knight; OXYGEN RESERVE or AUTO-REVIVE when someone gets back up; BREW ×2 on the Witch's potions.
- Phones show 🛡️ BLOCKED and 👻 PHASED when it happens to you.
- The Witch's Brew now also doubles the Mystery Potion's healing (it only doubled the Healing Potion).
- The Vampire's Drain no longer claims to heal when already at full health.

**Tests**
- 17 new checks: every hero's ability and every on-its-own item, straight against the rules, plus tossing and selling.

## 1.5 — Dec 11, 2026

**Phones**
- A new screen now always opens at its top. Before, the scroll from the join page (or from the phone's keyboard) carried over after joining, so the top of the lobby or the game (your name, the room code) could open cut off.

**Join a game list**
- The Game Night page's "Join a game" list no longer offers a room that everyone has left. The `/rooms` list now counts only the phones connected right now, and leaves off a room with no phone and no TV open. Before, a finished or abandoned game stayed on the list, with its old player count, for up to 45 minutes.

## 1.4 — Dec 11, 2026

**Join from the Game Night page**
- Every room code now starts with this game's own letter, **L** (for example LKMT). The other
  three letters are still random. That first letter is how the Game Night page
  (friendgamenight.onrender.com) knows which game a code belongs to, so a friend can tap
  "Join a game" there, type the code, and land in this room without being sent this game's link.
- New `/rooms` address: lists the rooms open right now (code, how many people are in, and whether
  the game has started; no names) for that "Join a game" button. Only the Game Night page may read
  it from another site. Rooms quiet for 45 minutes are left off the list.
- Nothing else changed: same rules, same screens.

## 1.3 — Nov 26, 2026 (Thanksgiving)
148 new questions and a holiday pack.

- New pack, **Holidays & Family** (59 questions, every question type): Thanksgiving, the parade, Christmas, the calendar and who is related to whom. It is a notch easier than the other packs so the whole table can play, and it is on by default like the other family-safe packs.
- Every other pack got 8 to 11 more, in a mix of types: General, Sports, Movies/TV/Music, Food & Drink, Science & Nature, History & Geography, Pop Culture & Tech, Words, and Late Night.
- The bank is now 745 questions (it was 597). Each new one was compared with the old ones, and anything that asked the same fact was replaced.
- Late Night is still the only 18+ pack and still off unless the TV turns it on.
- Old questions keep their ids, so a saved run still knows what it has asked.

## 1.2.1 — Oct 30, 2026
From the second play test.

- This or That: each word now stays up for 6 seconds (was 4.2) — the table found it too quick.
- Tests: the Healing Potion check waited on a stale phone state; it now waits for the potion to leave the bag.

## 1.2 — Oct 29, 2026
The fight is a battle, not a form — the TV's fight screen rebuilt from Camden's "Stonehall Fight Scene" design.

- The party plates are gone during a fight. Heroes stand on a battlefield as sprites (hex portrait, stone name tab with a health bar, gold and bag) along a staggered diagonal in front of the monster; five to eight heroes form two ranks. A ground line and floor gradient give them somewhere to stand. CAPTAIN / READER tabs and the lock marks sit above each sprite.
- The question panel is a smaller slab at the top-left; the monster stands tall at the right with its strike counter, name and health bar.
- Every round plays out: the reveal, then a battle strip ("THE PARTY HITS FOR 780", or "NOBODY HAD IT"), then each hero who hit charges across the field in turn — slash, recoil, stage shake, a damage number, the monster's bar dropping — while heroes who missed flinch and lose health on the spot. If the blow was fatal, the monster goes grey and the strip calls it.
- The monster's turn is its own beat: "THE RATTLING BONES STRIKES BACK" (or ROBS THE PARTY), a lunge across the field, a red flash, every hero flinching with their loss, SHIELD WALL / BLOCKED / DODGED where it applies, "STRAW!" when it hits the scarecrow. "NEXT QUESTION" bridges into the next round.
- Down heroes grey out and tilt; offline players fade.
- The server gives the result phase enough time for every charge to land before the monster's turn.
- World scenery is hidden during fights so the moon doesn't sit behind the monster.
- Tests: the "DEE goes down" check now forces a multiple-choice question first.

## 1.1 — Oct 29, 2026
The "Stonehall" restyle, from Camden's design handoff (Claude Design).

- Every TV and phone screen re-cut in carved stone: chamfered slabs with a gold inlay line, no rounded corners anywhere, hexagonal hero medallions, diamond letter badges, ingot-shaped buttons and bars, an octagonal iron clock, stone pillars at the TV's edges, an ember glow at the bottom of every screen.
- Type: Cinzel (600/800) for headings and labels, Crimson Pro (400/600, italic) for body, questions and story; self-hosted woff2 next to the pages. Anton and Baskerville are gone.
- Monsters sit in a hexagonal stone frame over a pulsing ember aura; bosses get the red frame, skull crown and a "BOSS OF <WORLD>" label. Party plates are octagon slabs with trapezoid CAPTAIN / READER / READY tabs and diamond lock marks. The question panel shows the medallions of everyone who has locked in.
- Hero stat stars became gold ◆◇ diamonds. The logo is a gold hexagon with a carved question mark.
- World scenery is kept but faded well back so it doesn't fight the monster frame.
- Tests: three timing-flaky checks made deterministic.
- Hero and monster art is still emoji; the slots are in place for real art later.


## 1.0 — Oct 29, 2026
Named "Legendary Friends: Quest for Trivia".
First version, built for the Halloween party.

- Four worlds (Hollow Hill, Dry Gulch, The Shattered Spire, Station Omega) with eight monsters and a boss each, plus the Quizmaster as the final boss. The TV picks the road, fights per world, strength, clock and question packs.
- Ten heroes with attack/health/gold stars and a class ability each (Shield Wall, Clairvoyance, Quickdraw, Oxygen Reserve, Drain, Phase, Bounty, Armor Plating, Brew, Encore).
- Seven question types: multiple choice, double answer, hidden question, list it, picture round, this or that, riddle. 597 questions in nine packs including Late Night (18+).
- Path forks with phone voting, shops, rests and treasure; d20 revives; party wipes with a retry; ten items including gifting between heroes; bots; private chat; jump in mid-run; save & resume; restart survival; awards.
- `npm test` plays a scripted run (every mechanic) and a bot-only run through all four worlds and the final boss.

Known gaps for later: picture rounds use emoji (real image upload is planned), no write-your-own questions yet, monsters are emoji rather than drawn art, no walkthrough video page.
