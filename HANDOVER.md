# Valley of Iron: handover brief for review

Written 2026-12-31 17:50, updated 18:45 (rules "2026-12-31 18:15"). It is self-contained:
you need no earlier context. Where this file and older documents disagree, this file and the code are right.

## 0. What we want from you
Review the design and the evidence below, then help with the **open problems in section 9**. Goal, in the owner's words:
remove or heavily punish "out of theme" tactics; unbalanced in-theme tactics are acceptable for now and preferred over
out-of-theme ones, to be fixed later by game/card changes or by teaching the computer counter-tactics.

Please: say which problem you address; propose concrete changes (rule number, card text, or AI logic); predict the effect and
say which measurement would confirm or refute it; flag anything here that looks wrong or unsupported. Only the owner approves
rule changes. If you only have this file, say what code you would need to see.

## 1. The game
Two-player asymmetric tactical card battler, Dien Bien Phu 1954. The French (F) defend a camp of strongpoints; the Viet Minh
(V) besiege it. One human against a computer, either side. Plain HTML/CSS/ES modules, no build step (PixiJS, GSAP).
12 turns.

**Intended feel:** French have few strong units, no reinforcement beyond their deck, and air power. V have many cheap units,
growing supply, artillery, saps and hidden commitment. Each turn is a guessing game. History to keep: the perimeter is driven
back toward Claudine (command post) and Isabelle is cut off in the south.

### Map: 8 fronts, positions fall in the listed order
| Front | Line | Positions | Opens |
|---|---|---|---|
| Gabrielle, Anne-Marie, Béatrice | outer | 1 each | turn 1 |
| Isabelle | cut off | Isabelle 5, Isabelle 1 | turn 1; no French marches in or out; no French Reserve cards |
| Huguette | inner | Huguette 6, Huguette 1 | once V hold a position on a neighbouring front |
| Dominique | inner | Dominique 2, 1, 3 | same |
| Éliane | inner | Éliane 1, 2, 4 | same |
| Claudine | HQ | Claudine 5, Claudine 1 | once V hold Huguette 1, Dominique 3 or Éliane 4 |

Extra lines join Dominique 2 to Dominique 3 and Éliane 1 to Éliane 4. A front's attack can swing to any position joined to one V hold.

Start: one random outpost has 3 Regional infantry at its wire and Works 1; one Regional at each other outpost and at Isabelle.
French garrison (C colonial, L legion, P para, T tank): Gabrielle CC, Anne-Marie C, Béatrice LC, Huguette 6 C, Huguette 1 L,
Dominique 2 C, Dominique 1 C, Dominique 3 L, Éliane 1 C, Éliane 2 P, Éliane 4 C, Claudine 5 L, Claudine 1 P+T, Isabelle 5 CC, Isabelle 1 L.
Works: 3 (Gabrielle 4, Claudine 4).

## 2. Units (Attack / HP)
French: Foreign Legion 3/4, Paratroops 3/3, Colonial 2/3, Chaffee tanks 4/4 (one), Thai partisans 1/2.
V: Regional 1/1 (destroying it scores nothing for French), Main-force 2/3, Sapper 2/2 (also Works -1 at its front each turn start), Heavy weapons 3/3.
Room: 3 French units a position, 6 V units a front.

## 3. A turn
1. **Supply.** French Ammo +2 (+1 while a Huguette position holds), carry up to 12, start 6. V supply = 4 + turn number, max 15, unspent is lost.
   Siege level +1 on turns 3,5,7,9,11 (2+: V artillery +1 damage; 3+: French air cards -1; 5: air drop -1). Sappers dig.
2. **Draw.** V draw 4 (hand max 8). French see 3, keep 2 (hand max 7). The French deck never reshuffles.
3. **Plan.** V acts first, then French. Play cards, march, dig, sap, recruit. French marches are free; V marches 1 supply/unit.
   French dig: Works +1 (**+2 from Works 0**), 1 Ammo, once a turn per position (max 4). V sap: Works -1, **3 supply**, once a turn per front.
   V may buy Regional (1) or Main-force (3) without a card. New V units go to outer, Isabelle or a front they hold; other inner
   fronts cost +2. French retake an empty lost position for 1 Ammo (free inside the same strongpoint).
4. **Commit (secret).** V announce a main-assault front and lay face-down Assault cards (0-3, cost = value, up to 5 fronts).
   French see which fronts have one, not the value, then lay Reserve cards (1-3, cost = value, 2 cards, 3 once inner line is open).
   A 0 is a free feint (max 2): no fight; each French defender still fires 1 (not at Works 0). Both secretly pick an order for the main assault.
5. **Reveal and fight.** Attack = V units' Attack + Assault card + modifiers. Defence = French units' Attack + Works + Reserve card + modifiers.
   The difference is damage to the loser, front unit first. French defenders also do 1 damage each to attackers (defensive fire),
   **except on a position at Works 0** (from saps or shelling).
   A position falls when no defenders remain and V have units there, or the Attack won and no defenders remain.
6. **End.** Unfought French positions heal 1 (2 at Claudine).

### Main-assault orders (swing added to one side's sum)
| V \ French | Stand to | Under cover | Counter-attack |
|---|---|---|---|
| Human wave | F +5 | V +5 | each front unit takes 1 |
| Bombard | V +3, Works -1 | nothing | F +3 |
| Infiltrate | nothing | F +4 | V +4 |

## 4. Victory: one track
Starts level (0). V positive, French negative. V take an outer position: +1; **Isabelle position: +2** (new, was +4); **inner: +6**;
**Claudine 5: +10**. Each French unit destroyed +1. Each V unit destroyed -1 (Regionals 0). Retaking a position gives its value back.
V win at once at +12, or if both Claudine positions fall. After turn 12, track > 0 means V win, else French.

## 5. Cards (cost; copies)
Any card may instead be cashed for its "Or" line: French +1 Ammo, V +2 supply (Regional cards cannot be cashed).

**French (cost in Ammo).** Units: Legion 3 (x2), Paratroop drop 3 (x2, may drop on Isabelle), Colonial 2 (x2), Chaffee 3, Thai 1.
Support: Napalm 2 (3 damage to every attacker at a front), B-26 2 (4 damage, front unit first, carries over), 105mm 1 (3 damage),
Counter-battery 1 (Siege -1 this turn and next; 3 damage to Heavy weapons), Bearcat 1 (Works +1 and 2 damage at a position).
Air cards = Napalm, B-26, Bearcat; these and Counter-battery destroy V mountain guns in place.
Tactics: Hold at all costs 1 (Defence +2), Barbed wire 1 (Works +1 across a strongpoint), Minefield 1 (2 damage to first V to enter),
Dummy garrison 1 (x2; a fake unit: soaks 2 damage; if laid on an earlier turn the V Assault card there counts for nothing),
Feigned withdrawal 1 (if Defence wins, +3 damage), three order boosts 1 (+3 to Stand to / Under cover / Counter-attack),
Bigeard's counter-attack 2 (night attack on a just-lost position, Attack +2).
Logistics: Airlift 0 (+3 Ammo), Medical evacuation 1 (heal 3), Night supply drop 0 (+2), Reinforcement flight 1 (draw 2).

**V (cost in supply).** Units: Regional 1 (x3), Main-force 2 (x3), Sapper 2 (x2), Heavy weapons 3 (x2), Mass levy 2 (x2, two Regionals).
Support: Artillery barrage 2 (x2: 3 damage at a position, or Works -2), Katyusha 3 (1 damage to every defender), Mountain guns 2
(Works -1 at two positions, **stays on the map and fires free once a turn until destroyed**, new); each artillery card or gun shot also
destroys 1 French Ammo. 37mm flak 1 (French air -1), Hidden batteries 1 (next Counter-battery fails).
Tactics: Political commissars 1 (Attack +1), Zig-zag trenches 2 (Works -2), two order boosts 1 (+3 Human wave / Infiltrate).
Logistics: Cycle porters 0 (+4 supply), Reinforcement column 1 (draw 2), Shoot down the drop 1 (French drop -1, +2 supply), Supply dumps 0.

## 6. The computer opponent (src/game/ai.js)
Rule-based with some lookahead: temperaments and deliberate skill slips; V picks attack/feint/hold per front by estimated edge,
bluffs, and sometimes simulates main assaults on a copy; French pick a style per battle ("digger" or "reserves"), fire damage
cards, dig, set Reserve cards. Orders use regret matching. Levels: Regular French 0.57, V 0.56; Veteran 0.85.
New at 18:15: French fill positions at Works 0 first, and cash Barbed wire, Feigned withdrawal and Dummy garrison for Ammo
instead of playing them (`RULES.aiCashF`). V sap only when the French cannot dig it back (`aiSapWise`), and do not shell Works
down to 0 while the French can (`aiArtyWise`). It does not learn a player's habits. It is weaker than a thinking human.

## 7. How balance is measured
`node tools/balance.mjs` (Node only). "60% player" = the computer's own logic at skill 0.60 standing in for a human, against Regular.
Target: wins 50-55% on either side. A **habit** is one forced behaviour (H(s,'x') in ai.js); `--habit A+B` forces habits on every
player of that side, computer included, and prints a French-player line and a V-player line. `--fixed` tests "always do X";
any fixed plan over 55% is dominant. `--set key=val` overrides any RULES or TRACK number. `--cards`, `--combos`, `--profiles` also exist.
Same seeds across lines. Noise is about +/-2-3 points at 1,200-1,500 games.

## 8. Current numbers (rules 18:15)
1,500 games: French player wins 54%, V player 48%. Both sides playing the old "in theme" habits: 50 / 50 (was 13 / 85).
1,200 games by skill (French / V): 50% player 49.5 / 45.7; 60% 53.7 / 47.8; 70% 56.6 / 51.1. Both at 60%: V 47%.
Claudine falls 0%; track instant wins about 10%; no fixed "always do X" plan wins more than 47%.

Habits, 600 games each (the win rate of the side that has the habit):
- **V buys and plays only Regional infantry: 99-100%.** Broken. It began with "dead Regionals score nothing" (17:14): the
  French then have nothing to score with. The V computer does not do this.
- Over 55%: F saves fire support for big targets 61, V never uses Regionals 59, V Barrage always to kill 57,
  F deploys units first 57, F always counter-attacks 56, F never plays tactic cards 56, F never fires Counter-battery 56.
- Punished: V saps every front 21, V never uses artillery 25, F never uses fire support 27, F largest Reserve every time 34,
  F never digs 37. Never sapping is now as good as the computer's sapping (about 50).

## 9. Open problems (most important first)
1. **Regional-only Viet Minh (99%).** Tested fix, needs owner approval: every 3rd destroyed Regional scores 1 (Regional-only 49%).
   Every 2nd: 24%. Any score each: 3%. A buy limit of 1-2 a turn or price 2 does not fix it (99-100%).
2. **Claudine is never fought for** (about 1% of games), and no scoring change alters that. Owner's goal: at least 60% of games
   decided there with 3+ turns of fighting at Claudine. Tested, NOT applied (600-1,000 games):

| Change | Claudine fought at all | 3+ turns | F / V win |
|---|---|---|---|
| No instant track win | 1% | 0% | 54 / 50 |
| V must hold a Claudine position to win | 1% | 0% | 100 / 0 |
| Inner 2, Claudine 5 12 | 1% | 0% | 62 / 41 |
| Claudine opens turn 8 | 4% | 1% | 49 / 52 |
| ... and V may arrive there | 56% | 20% | 39 / 59 |
| 16 turns | 27% | 2% | 8 / 93 |
| Supply +4 | 1% | 0% | 17 / 86 |
| **Final assault from turn 9** | 100% | 94% | 50 / 51 |

   **Final assault, as tested:** at the start of turn 9 every unit outside Claudine moves there (French strongest first into the
   two positions, 3 each; V strongest into the front, 6; the rest leave the game); only Claudine is open; new V units arrive
   there at normal price; V get +3 supply a turn; Claudine Works set to 1; no instant track win; after turn 12 the track
   decides (Claudine 5 +10; both positions = V win). Claudine falls in 11%. The first 8 turns still count: V win 65% when ahead
   on the track at turn 9 and 47% when behind (ahead in only 22%).
   Its computers are untrained: in that variant F never deploying wins 69%, F never using Reserve 64%, V never Regionals 74%.
3. **Computer weaknesses** behind the habits over 55% above, plus the older list (NOT applied): deploy units before fire
   support keeping 1 Ammo; cash Bigeard only after other non-strike cards and units; V cash Hidden batteries once
   Counter-battery is gone; French keep only 1 Ammo back for Reserve; V Barrage kills unless Works are 4+.
4. Human play: the owner has repeatedly beaten the computer with tactics it does not answer, so computer-vs-computer numbers
   understate how exploitable the game is.

## 9b. Proposed, NOT applied (2026-12-31 19:15): card, dig/sap, one-infantry and fall-back set
Owner declined the final assault. Tested in scratch, awaiting approval:
1. Barbed wire: free, Works +1 across the strongpoint and 3 damage to attackers there.
2. Feigned withdrawal: free, 3 damage to attackers whatever the result (keeps +2 if Defence wins).
3. Dummy garrison: free.
4. Dig: Works +2, 1 Ammo; the position that dug has no defensive fire that turn.
5. Sap: takes effect at the fight (the French see it and may dig first); 1 supply, each further sap that turn +3 (1, 4, 7).
6. One Viet Minh infantry (Atk 2, HP 2; 2 supply from the hills, card 1, Mass levy brings two for 3; kills score 1).
7. Viet Minh cards can no longer be cashed for supply.
8. Foreign Legion HP 4 -> 3, Colonial HP 3 -> 2.
9. Fall back: if Attack beats Defence by 3+, surviving defenders retreat to a neighbouring inner position and it falls
   (not at Claudine). Inner positions score 5 (6 now).
Measured: French 48 / Viet Minh 55 (2,500 games; now 54 / 48); a Viet Minh inner position held at the end 82% (34% now);
Claudine open at the end about 50% (9%), fought about 10% (0%), 3+ turns 0%. No French habit over 54%.
V habits over 55%: artillery before units 65, discarding unit cards 63-65, three fronts 60, Barrage to kill 56 (computer
teaching still to do). V saps everything 30, never saps 45; F digs everything 37, never 45.
With inner 4 instead of 5: F 55 / V 48. Earlier findings: cashing any V card was worth far more than 2 supply's face value
(a Viet Minh computer that cashed its unit cards won up to 89% with one infantry type), hence item 7.

## 10. What has been tried (so you do not repeat it)
- Regionals cashable for supply was the big exploit (a habit won 96%). Cash-once-per-turn barely helped. Fixed by: dead Regionals
  score nothing and the card cannot be cashed.
- Stronger artillery (barrage 3 / Works -2, destroys French Ammo) and dig cost 1 closed the "ignore artillery / never dig" exploits.
- Isabelle dominated (91.5% V) because its two positions were worth 4 each: 8 of the 12 needed. Supply cuts made it worse
  (95-97%). Worth 2 plus persistent mountain guns was best: Isabelle now 59%. Persistent guns for all artillery was too strong.
- Earlier history is in PROJECT_NOTES.md (long); every owner request is in PROMPT_LOG.md.

## 11. Code map
| What | File |
|---|---|
| All numbers (RULES, TRACK, UNITS, FRONTS, orders, LEVELS, VERSION) | src/data/rules.js |
| Cards | src/data/cards.js |
| Positions and links | src/data/strongpoints.js |
| State, actions, fights, end of turn | src/game/engine.js (playCard, fight, fireBattery, active) |
| Turn order | src/game/flow.js (playGame for tests) |
| Computer | src/game/ai.js (planV, planF, strikes, habits) |
| Balance tool | tools/balance.mjs |
| Screens | src/ui/ (actions.js right panel, panel.js header and log, board.js map) |

Run: `start.bat` or `python server.py`, then http://localhost:8000. Game logs are written to src/logs (seed, rules, every card).
Repo: https://github.com/MoffettC/valley_of_iron (branch main).

## 12. Constraints
Keep the existing layout and look. No Morale mechanic. No gambles; orders are free. Avoid new buttons where possible.
List a big set of changes before applying it. Balance for a 60% player, not for perfect play.
