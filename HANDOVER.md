# Valley of Iron: handover brief for review

Written 2026-12-31 17:50 (rules "2026-12-31 17:14" plus the Isabelle and mountain-gun change of 17:38). It is self-contained:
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
   French dig: Works +1, 1 Ammo, once a turn per position (max 4). V sap: Works -1, 2 supply, once a turn per front.
   V may buy Regional (1) or Main-force (3) without a card. New V units go to outer, Isabelle or a front they hold; other inner
   fronts cost +2. French retake an empty lost position for 1 Ammo (free inside the same strongpoint).
4. **Commit (secret).** V announce a main-assault front and lay face-down Assault cards (0-3, cost = value, up to 5 fronts).
   French see which fronts have one, not the value, then lay Reserve cards (1-3, cost = value, 2 cards, 3 once inner line is open).
   A 0 is a free feint (max 2): no fight; each French defender still fires 1. Both secretly pick an order for the main assault.
5. **Reveal and fight.** Attack = V units' Attack + Assault card + modifiers. Defence = French units' Attack + Works + Reserve card + modifiers.
   The difference is damage to the loser, front unit first. French defenders also always do 1 damage each to attackers.
   A position falls when no defenders remain and V have units there, or the Attack won and no defenders remain.
6. **End.** Unfought French positions heal 1 (2 at Claudine).

### Main-assault orders (swing added to one side's sum)
| V \ French | Stand to | Under cover | Counter-attack |
|---|---|---|---|
| Human wave | F +5 | V +5 | each front unit takes 1 |
| Bombard | V +3, Works -1 | nothing | F +3 |
| Infiltrate | nothing | F +4 | V +4 |

## 4. Victory: one track
Starts level (0). V positive, French negative. V take an outer position: +1; **Isabelle position: +2** (new, was +4); inner: +4;
Claudine 5: +6. Each French unit destroyed +1. Each V unit destroyed -1 (Regionals 0). Retaking a position gives its value back.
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
cards, dig once a turn, set Reserve cards. Orders use regret matching. Levels: Regular French 0.57, V 0.56; Veteran 0.85.
It does not learn a player's habits beyond bluff frequency and order mix. It is weaker than a thinking human.

## 7. How balance is measured
`node tools/balance.mjs` (Node only). "60% player" = the computer's own logic at skill 0.60 standing in for a human, against Regular.
Target: wins 50-55% on either side. A **habit** is one forced behaviour (H(s,'x') in ai.js); `--habit A+B` forces habits on every
player of that side, computer included, and prints a French-player line and a V-player line. `--fixed` tests "always do X";
any fixed plan over 55% is dominant. `--set key=val` overrides any RULES or TRACK number. `--cards`, `--combos`, `--profiles` also exist.
Same seeds across lines. Noise is about +/-2-3 points at 1,200-1,500 games.

## 8. Current numbers
Baseline (1,200-1,500 games): French player wins 54%, V player 50%. Claudine falls 0% (opens in 6%); track instant wins 5-7%; 93-95% of battles
go to turn 12. V:French units lost about 24:5; V take about 2 positions a battle.

Habit results (the V figure is the V player's win, F the French player's). Because a habit applies to that side's computer too,
a V habit also moves the French figure.

| Habit(s) | Theme | F | V | Reading |
|---|---|---|---|---|
| none | - | 54 | 50 | baseline |
| V.elite (ignore Regionals) | off | 49 | 55 | still rewarded a little |
| F.digNever + F.tacticNever | off | 59 | 44 | still rewarded a little for French |
| V.artyNever | off | 72 | 30 | punished hard (good) |
| V.sapNever | off | 53 | 50 | costs nothing (should cost) |
| V.isabelle | in | 42 | 59 | strong |
| V.allIn (massed assault) | in | 53 | 52 | mild |
| V.sapAlways | in | 39 | 61 | strong |
| V.isabelle + V.allIn | in | 40 | 59 | |
| V.isabelle + V.allIn + V.sapAlways | in | 15 | 87 | far too strong |
| F.counterAlways | in | 55 | 48 | mild |
| F.unitsFirst | in | 55 | 47 | mild |
| F.fireBig (save fire support) | in | 59 | 45 | good |
| all three French | in | 62 | 41 | |
| both sides' three in-theme habits | in | 16 | 84 | V in-theme beats French in-theme |

Fixed plans: none over 55% (best: V main assault always Gabrielle 48%, French always Stand to 46%).

## 9. Open problems (most important first)
1. **V in-theme play overwhelms the French** (84-87%). Sapping every turn is the multiplier: isabelle+allIn is 59, adding sapAlways gives 87.
   Sap costs 2 supply, Works -1, once a turn per front; French dig costs 1 Ammo but the French computer digs only once a turn and
   has no anti-sap logic. Wanted: a counter the computer can play, or a rule change. Untested ideas: French computer digs where saps
   are, more than once; sap cost 3; sap only with a Sapper company; Bearcat/air to hit the front being sapped.
2. **The attack is too slow to reach Claudine** (corrected 17:55; an earlier "inner lost in only 14%" was a measuring error).
   About 38% of battles end with an inner position V-held, but Claudine opens in only 6%, on average at turn 11 of 12, and
   falls 0%. Sapping does not help break in: with sapAlways + Claudine focus + massed assault, Claudine still opens in 6%.
   Average outer-line fight: Attack 10.5 (units 6.2, card 2.8) v Defence 10.8 (French units 6.1, Works 1.9, Reserve 1.3),
   plus 2.3 defensive-fire damage to V whatever the result; only 15% of outer fights take the position (inner 36%,
   Isabelle 39%).
   What holds V back (V player win, with sapAlways + Claudine focus, 62% as it stands): no defensive fire 88; no French
   Ammo drop 94; French never use fire support 78; Works start 1: 70; French never dig 66; no unit cards 65; no Reserve 64;
   V supply 8+turn 83 (Claudine still only 0.3%). 600 games a line.
3. **Off-theme tactics still slightly rewarded:** V ignoring Regionals (+5), French never digging or using tactic cards (+5).
4. **V never sapping costs nothing** against the current French computer.
5. **French computer weaknesses** (approved list to consider, NOT applied): (a) deploy units before fire support, keeping 1 Ammo;
   (b) cash Bigeard only after other non-strike cards and units; (c) V: cash Hidden batteries once Counter-battery is gone;
   (d) French keep only 1 Ammo back for Reserve; (e) V: Barrage kills unless Works are 4+.
6. Human play: the owner has repeatedly beaten the computer with tactics it does not answer, so computer-vs-computer numbers
   understate how exploitable the game is.

## Tested, not applied (2026-12-31 18:10): no fire at fully sapped positions, and scoring
"Fully sapped" = Works 0, from any cause. K (recommended, needs owner approval): no French defensive fire at Works 0;
sap cost 3; a French dig on a Works 0 position restores 2 (French computer fills those first); inner 6, Claudine 5 10.
| | French | Viet Minh |
|---|---|---|
| Today, normal play | 53 | 54 |
| Today, both sides in theme | 13 | 85 |
| K, normal play | 56 | 46 |
| K, both sides in theme | 55 | 44 |
K habits: V.sapAlways 24, V.sapNever 49, V.allIn 46, V.isabelle 53, V.artyNever 21, V.elite 51, French all in theme 63,
F.digNever+F.tacticNever 29. No fixed plan over 46. Open: never sapping does as well as the computer's sapping, and
Claudine still falls 0% under every variant.
Rejected: no defensive fire alone (V in theme 88); no kill points (swings 17-87 with the start, off-theme rewarded);
Viet Minh kills scoring 0 (V 98); Isabelle 3 with sap changes (V.isabelle 78); K with start +1 (51/51 but V.isabelle 66).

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
