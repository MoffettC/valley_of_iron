# Valley of Iron: handover brief for review

Written 2026-12-31, updated 2027-01-01 (rules "2027-01-01"). It is self-contained:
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
16 turns. The Viet Minh win only by taking both Claudine positions; the French win by holding one to the end.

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

Start: one random outpost has 3 Viet Minh infantry at its wire and Works 1; one infantry at each other outpost and at Isabelle.
French garrison (C colonial, L legion, P para, T tank): Gabrielle CC, Anne-Marie C, Béatrice LC, Huguette 6 C, Huguette 1 L,
Dominique 2 C, Dominique 1 C, Dominique 3 L, Éliane 1 C, Éliane 2 P, Éliane 4 C, Claudine 5 L, Claudine 1 P+T, Isabelle 5 CC, Isabelle 1 L.
Works: 3 (Gabrielle 4, Claudine 4).

## 2. Units (Attack / HP)
French: Foreign Legion 3/3, Paratroops 3/3, Colonial 2/2, Chaffee tanks 4/4 (one), Thai partisans 1/2.
V: Viet Minh infantry 2/2, Sapper 2/2 (also Works -1 at its front each turn start), Heavy weapons 3/3.
Room: 3 French units a position, 6 V units a front.

## 3. A turn
1. **Supply.** French Ammo +2 (+1 while a Huguette position holds), carry up to 12, start 6. V supply = 4 + turn number, max 15, unspent is lost.
   Siege level +1 on turns 3,5,7,9,11 (2+: V artillery +1 damage; 3+: French air cards -1; 5: air drop -1). Sappers dig.
2. **Draw.** V draw 4 (hand max 8). French see 3, keep 2 (hand max 7). The French deck never reshuffles.
3. **Plan.** V acts first, then French. Play cards, march, dig, sap, recruit. French marches are free; V marches 1 supply/unit.
   French dig: Works +1, 1 Ammo, once a turn per position (max 4); no defensive fire from it that turn. V sap: Works -1 at the fight,
   1 supply (then 4, 7), once a turn per front.
   V may buy infantry (2 supply) without a card. New V units go to outer, Isabelle or a front they hold; other inner
   fronts cost +2. French retake an empty lost position for 1 Ammo (free inside the same strongpoint).
4. **Commit (secret).** V announce a main-assault front and lay face-down Assault cards (0-3, cost = value, up to 5 fronts).
   French see which fronts have one, not the value, then lay Reserve cards (1-3, cost = value, 2 cards).
   A 0 is a feint (costs 1 supply, 1 a turn): no fight, no defensive fire, Works -1 there; a French Reserve card on the front stops the digging and does 2 damage. Both secretly pick an order for the main assault.
5. **Reveal and fight.** Attack = V units' Attack + Assault card + modifiers. Defence = French units' Attack + Works + Reserve card + modifiers.
   The difference is damage to the loser, front unit first. French defenders also do 1 damage each to attackers (defensive fire),
   **except on a position at Works 0** or one that dug this turn. Wire adds 3 damage.
   If Attack beats Defence by 3+, survivors fall back to a neighbouring inner position and theirs falls (not Claudine).
   A position falls when no defenders remain and V have units there, or the Attack won and no defenders remain.
6. **End.** Unfought French positions heal 1 (2 at Claudine).

### Main-assault orders (swing added to one side's sum)
| V \ French | Stand to | Under cover | Counter-attack |
|---|---|---|---|
| Human wave | F +5 | V +5 | each front unit takes 1 |
| Bombard | V +3, Works -1 | nothing | F +3 |
| Infiltrate | nothing | F +4 | V +4 |

## 4. Victory: one track
Starts 1 on the French side (-1). French reinforcements (unit cards) score nothing when destroyed. V positive, French negative. V take an outer position +1, Isabelle position +2, **inner +5**,
Claudine 5 +10. Each French unit destroyed +1, each V unit destroyed -1. Retaking a position gives its value back.
V win at once at +12, or if both Claudine positions fall. After turn 12, track > 0 means V win, else French.

## 4b. Rules new on 2027-01-01 (these override anything older in this file)
- Dig: Works +1, 1 Ammo; that position has no defensive fire that turn.
- Sap: takes 1 Works when the fight starts (the French can dig first); 1 supply, then 4, then 7 for further saps in a turn.
- One V infantry (Atk 2, HP 2; 2 supply from the hills, card 1, Mass levy brings two for 3).
- V cards cannot be cashed, only discarded. Foreign Legion HP 3, Colonial HP 2.
- Fall back: Attack beating Defence by 3+ sends the survivors to a neighbouring inner position and theirs falls (not Claudine).
- Barbed wire is free and does 3 damage to attackers who fight that front.
- Feigned withdrawal (3 Ammo): on a position with an Assault card against it (not Claudine). The garrison falls back unhurt,
  every attacker takes 2, the position falls, and it can be retaken free the next turn. Against a feint nothing happens and
  the card is wasted.
- Dummy garrison (1 Ammo, lit dugouts): any French position, even empty; the V see one more unit for two turns. An empty position falls only to a real assault; no
  defensive fire from it while the dummy stands.
- Bigeard's counter-attack (1 Ammo, sortie): a garrisoned position under attack; Works to 4, attackers take 2 (front unit
  first), no digging there next turn. The old night counter-attack is gone from the card.

## Rules from 2027-01-01 14:11 (override anything older)
- Victory: the Viet Minh win only by taking both Claudine positions. If Claudine holds after turn 16, the French win
  (RULES.claudineOnly; TURNS 16). The old track is still counted in the code but decides nothing.
- Staging (RULES.staging): new Viet Minh units (cards and hill recruits) wait one turn in a camp, then move to their
  front at the start of their next turn. Camps (rules.js CAMPS): North (Gabrielle, Anne-Marie, Beatrice), East
  (Eliane; was also Dominique until 16:17), South (Huguette, Claudine, Isabelle); forward camps appear when Anne-Marie or Gabrielle
  (Huguette) and Beatrice (Dominique) fall. Napalm, B-26 and 105mm can hit a camp ('camp:north' as the target).
- French unit cards arrive only at Claudine or Huguette (paratroops also Isabelle) and may march the same turn.
- Reserve: if an assault meets a Reserve card and the defence holds, attackers take 1 more. If an attack wins where there
  is no Reserve, defenders take 1 more (not Isabelle). An attack winning by 3+ does 1 more (stacks).
- Numbers: supply 6 + turn, at most 17; Claudine Works 3.
- French computer: new units stay at the hubs (aiNoForward), weak garrisons pull back early (aiGiveUp 0, aiGiveHp 99),
  emptied Works are no longer refilled first (fillFirst false).

- 2027-01-01 14:55: digging keeps its fire except one unit's (RULES.digFireLoss 1); Sapper company digs 3 (sapperDig);
  a dig at Works 0 restores 3 (digRestore). 2000 battles: French 52.1%, Viet Minh 49.9%; never digging 51.8%.

- 2027-01-01 15:17: two French computer defences, drawn 50/50 each battle (RULES.aiStancesF / STANCES_F, ai.js stanceF), told in the log.
  Hold: the pre-14:11 habits (units march forward, hopeless-only fall back, emptied Works first) plus a wide drop zone:
  +2 Ammo on even turns while 5 of the 6 outer positions are French (high risk, high reward). Delay: the 14:11 habits.
  Viet Minh 60% player, 2000 battles: against hold 51.1%, mixed 52.4%; hold without the drop zone was about 67%.
  balance.mjs: simulated French player always delays; --side V|F runs one side; --set takes a.b.c.

- 2027-01-01 15:35: Move strongpoints also moves the staging camps (saved as 'camp:id' in layout.json, counted from
  Claudine 1; all camps show while moving). South camp no longer feeds Claudine; no camp does, so a front no camp leads to
  is reached only by marching. Lines have no arrows: tracks between strongpoints, zigzag trenches inside one.
  800 battles: French 49.8%, Viet Minh 52.6%. Hold defence kept as is (with the wide drop zone).

- 2027-01-01 15:41: Hold defence made high risk, high reward: +3 Ammo every drop while all 6 outer positions are French,
  -1 every drop once one falls (STANCES_F.hold drop/dropEvery/dropHeld/lost). 2000 battles: Viet Minh 81% against Hold,
  49% against Delay, 67% against the 50/50 mix (above the 50-55% target, because Hold is meant to lose more).
- 2027-01-01 15:43: owner placed the South, East, West and Ridge camps; now the defaults (layout.json, arrange.js HOME).

- 2027-01-01 15:46: forward camps are on the map from the start, greyed out, and stay open once opened (s.campsOpen,
  set in engine fall()). French 51%, Viet Minh 67% against the defence mix.
- 2027-01-01 15:48: tuning logs. Each turn each computer writes a plan note (personality, threats, cards, arrivals, moves,
  digs, Ammo or supply); the French also note every fall back and every stand, and when the outer line breaks.
  `node tools/balance.mjs --ai` reports win rate and behaviour per defence, spending style and temperament.
  600 battles: French win 18.6% holding, 47.5% delaying; careful 38%, stubborn 29%; digger 35%, reserves 33%.

- 2027-01-01 15:53: dashed red supply tracks run from each open camp to the front it feeds (links.js, camps.js map.campLines).

- 2027-01-01 16:00: the French computer sends nothing back into a position it gave up that turn (nearest Claudine falls
  back first). Defences are drawn 1 hold : 4 delay (owner: holding is meant to lose more).
- 2027-01-01 16:04: the map says a minefield blocks your own marches, and where mountain guns can hit; the Siege box
  says whether the guns are ready, fired or destroyed.

## Applied 2027-01-01 16:06-16:22: stranded cut-offs, split attacks, gun unit, staging
(Overrides older text. "Camp" is now "staging area" on screen; code ids are still camps, 'camp:<id>'.)
- Cut off (RULES.strand): retaking a position behind an attack strands the Viet Minh units ahead of it. They cannot
  attack or move, lose 1 HP at the end of each turn, and are freed only if the Viet Minh take that position again.
- Split attacks (RULES.split): units may divide between two open positions of one front. The second group fights with no
  card or order. The Viet Minh computer splits when both groups are strong enough; the French computer digs and reinforces.
- Mountain guns are a unit that does not move, in the staging area of the front they were played on. A French air or
  105mm strike on that staging area, or Counter-battery, destroys them. Bearcat no longer destroys guns.
- Staging: East feeds only Eliane; Ridge forward staging feeds only Dominique (opens when Beatrice loses a position), so
  Dominique gets no arrivals from staging before then. Viet Minh infantry is called Infantry Battalion.
- Popups (src/ui/popup.js): minefield block, confirm before a cut-off, and after a cut-off.
- tools/balance.mjs now tests a 70% player (--player). 2000 battles a side: French win 56%, Viet Minh win 54.1%.
  Split attacks are worth about 5 points to the Viet Minh, stranding about 11 to the French.

## Applied 2027-01-01 19:57: South staging feeds Isabelle only

- Huguette is now fed by Western forward staging or by marching. 70% player vs Regular: French 55.7% (1500 games), Viet Minh 57.0% (2000 games).

## Applied 2027-01-01 18:10: Claudine push and strategy switching (ai.js)

- Push: with Claudine open and viable (or in the last five turns) it is the first focus and the main assault; it may hold once to gather a bigger blow (never two turns running, never with under two turns left). `--set aiPush=0` turns it off, `--set aiPush=late` limits it to the late turns.
- Switching (`aiSwitchV`): Regular redraws every 5 turns by weight, Veteran every 3 turns to suit the board. The balance tool's simulated player never switches.
- Balance WARNING (2000 games a side): French player wins 19.4% (was 54.9), Viet Minh player 83.7% (was 57.5). The push causes all of it; with push off 55.2 / 55.5.
- Rule fix APPLIED 18:40 (owner): roomF 3→5, roomV 6→5. 2000 games a side: French player wins 56.6%, Viet Minh player 57.0% (target 50-55). Five units on a position checked on the map.

## Applied 2027-01-01 16:43-16:46: both roads from staging, Viet Minh strategies, briefing, battle animation
- East staging can attack Eliane 1 or Eliane 2; Ridge forward staging can attack Dominique 1 or 2 (once open). `CAMPS[c].attacks`, `E.direct`. A position fed straight from open staging cannot be cut off. Front opening rules are unchanged.
- Viet Minh computer strategies (`aiStancesV` in rules.js, one drawn per battle, hidden from the French player): flex, squeeze, strangle, feint, rush, sap, stretch, massed. Force one with `node tools/balance.mjs --strategy <name>`.
- Balance (70% player vs Regular, 2000 games a side): French player wins 54.9%, Viet Minh player wins 58.5%. With cut-offs allowed on staging-fed positions: 59.5% and 51.5%. Owner 2027-01-01 17:15: keep the current rule; Counter-battery changes on hold. By strategy, French player wins: flex 53.5, rush 60.8, feint 51.9, sap 55.9, squeeze 48.7, stretch 60.5, strangle 52.5, massed 62.8.
- Counter-battery with no heavy weapons companies on the map: still playable; Siege counts 1 lower this turn and next and mountain guns are destroyed. At Siege 0-1 with no guns it does nothing.
- `src/ui/briefing.js`: shown before turn 1, after the tutorial or instead of it.
- Fight animation: one damage tag per card, shorter part names, a verdict stamp, bigger clash; FIGHT_MS 8500, STEP_MS 2500.

## Applied 2027-01-01 17:18: East staging waits for Béatrice; second speed pass
- East staging has `opens: ['beatrice']`, like Ridge. Before that no staging area feeds Éliane: units march in. Balance (2000 a side): French player 54.9%, Viet Minh player 57.5%.
- `hills.js` beneath(): every card is measured before any is written (it laid the map out once per card). `camps.js` stand(): same.
- `panel.js`: the action log is built only while open; an unchanged hand card is kept. `offer.js`: the drop window is rewritten only when it changes.
- Headless timing, mid-game: selecting a card 33 ms -> 6 ms, refresh 8 ms -> 6 ms, contour pieces about 1.2 s -> 0.46 s of idle-time work.
- Still slow: opening the map (hills, ground picture) and showModal on the supply drop. Not measured on a real graphics card.

## 5. Cards (cost; copies)
A French card may instead be cashed for +1 Ammo; a V card can only be discarded.

**French (cost in Ammo).** Units: Legion 3 (x2), Paratroop drop 3 (x2, may drop on Isabelle), Colonial 2 (x2), Chaffee 3, Thai 1.
Support: Napalm 2 (3 damage to every attacker at a front), B-26 2 (4 damage, front unit first, carries over), 105mm 1 (3 damage),
Counter-battery 1 (Siege -1 this turn and next; 3 damage to Heavy weapons), Bearcat 1 (Works +1 and 2 damage at a position).
Air cards = Napalm, B-26, Bearcat; these and Counter-battery destroy V mountain guns in place.
Tactics: Hold at all costs 1 (Defence +2), Barbed wire 0 (Works +1 across a strongpoint, 3 damage to attackers), Minefield 1 (3 damage to first V to enter),
Feigned withdrawal 3 (x1; see 4b); Dummy garrison and the three French order boosts are out of the deck (2027-01-01 13:49),
Bigeard's counter-attack 2 (night attack on a just-lost position, Attack +2).
Logistics: Airlift 0 (+3 Ammo), Medical evacuation 1 (heal 3), Night supply drop 0 (+2), Reinforcement flight 1 (draw 2).

**V (cost in supply).** Units: Viet Minh infantry 1 (x6), Sapper 2 (x2), Heavy weapons 3 (x2), Mass levy 3 (x2, two infantry).
Support: Artillery barrage 2 (x2: 3 damage at a position, or Works -2), Katyusha 3 (1 damage to every defender), Mountain guns 2
(Works -1 at two positions, **stays on the map and fires free once a turn until destroyed**, new); each artillery card or gun shot also
destroys 1 French Ammo. 37mm flak 1 (French air -1), Hidden batteries 1 (next Counter-battery fails).
Tactics: Political commissars 1 (Attack +1), Zig-zag trenches 2 (Works -2), Tunnel mine 2 (support; Works -3 at a sapped position not dug back), two order boosts 1 (+3 Human wave / Infiltrate).
Logistics: Cycle porters 0 (+4 supply), Reinforcement column 1 (draw 2), Shoot down the drop 1 (French drop -1, +2 supply), Supply dumps 0.

## 6. The computer opponent (src/game/ai.js)
Rule-based with some lookahead: temperaments and deliberate skill slips; V picks attack/feint/hold per front by estimated edge,
bluffs, and sometimes simulates main assaults on a copy; French pick a style per battle ("digger" or "reserves"), fire damage
cards, dig, set Reserve cards. Orders use regret matching. Levels: Regular French 0.57, V 0.56; Veteran 0.85.
Taught on 2027-01-01: V fire artillery before units and build up three fronts (`aiArtyFirst`, `aiFocus3`), and sap only
to strip a position's last Works. French counter-attack whenever they can (`aiBoldF`), save fire support for bigger stacks
(`aiStrikeRate`), set a Reserve card only where it can change the fight (`aiReserveTip`), leave lost outposts alone, dig
quiet positions, answer pending saps and play wire, feint and dummy instead of cashing them.

## 7. How balance is measured
`node tools/balance.mjs` (Node only). "60% player" = the computer's own logic at skill 0.60 standing in for a human, against Regular.
Target: wins 50-55% on either side. A **habit** is one forced behaviour (H(s,'x') in ai.js); `--habit A+B` forces habits on every
player of that side, computer included, and prints a French-player line and a V-player line. `--fixed` tests "always do X";
any fixed plan over 55% is dominant. `--set key=val` overrides any RULES or TRACK number. `--cards`, `--combos`, `--profiles` also exist.
Same seeds across lines. Noise is about +/-2-3 points at 1,200-1,500 games.

## 4c. Card trade-offs added 2027-01-01 10:32 (override older card descriptions)

- French: Hold pins the attacked position; Wire pins its strongpoint; no marching into own mines; Napalm and B-26 cost
  Works -1 at the attacked position; 105mm does 1 damage to one of your units; healed units cannot march; Night supply
  drop arrives next turn (Airlift unchanged). Counter-battery, Bearcat, Reinforcement flight cost 2.
- Viet Minh: Commissars +1 damage to each attacker if the attack fails; Zig-zag means no Assault card on that front;
  Barrage or Katyusha make the next Counter-battery free; Porters make the next French air card do +1; a French air card
  destroys that turn's Supply dump. Reinforcement column costs 2.
- Unit card costs deliberately unchanged (owner has not approved +1).

Numbers after this: 60% player 49.5% French, 54% Viet Minh. "V never feints" 61%: the one habit well over 55%.

## 8. Current numbers (rules 2027-01-01, third set 10:30)

Lit dugouts and Bigeard's sortie: 60% player 51-52% as French, 49% as Viet Minh. "V never feints" still 57%; "F plays
tactic cards whenever it can" 55%.

Old dummy effects removed 10:29: 60% player 50% on both sides.

Feint rework 10:46 (current): feint costs 1 and saps 1 Works, Reserve catches it (2 damage), no defensive fire on
feints, Viet Minh supply 3 + turn, track -2. 60% player 51.9% French, 49.5% Viet Minh; no habit checked over 55%
(highest: V feints every other front 54%). The feint rework supersedes the numbers above.

### Earlier, second set 10:00

After the new Feigned withdrawal and Dummy garrison: 60% player 53% as French, 49-50% as Viet Minh (50%: 45/47; 70%: 52/51).
Highest habit: Viet Minh "never feints" 57% (over the 55% line; it was already the highest before). Figures below this
paragraph in this section are from before those two cards changed.
French player 60%: 50%. V player 60%: 51-52%. By skill (French / V): 50% 43 / 48; 60% 50 / 52; 70% 57 / 51.
No habit or fixed plan checked wins over 55.4% (highest: V never feints). Sapping: choosing 51, never 47, always 44.
Digging (French): choosing 50, never 41, always 38. Viet Minh hold an inner position at the end 89%; Claudine opens 61%,
is fought over 19%, 3+ turns 0%, falls 1%.

## 9. Open problems
1. Claudine: opens often now but is seldom fought for long. Owner's goal: 60% of games decided there with 3+ turns of
   fighting. The tested way is a "final assault" from turn 9, which the owner declined (see PROJECT_NOTES.md).
2. Throwing away unit cards was one of three habits to teach; with artillery first and three fronts it made the computer
   weaker (V player 66 vs 79 before French counters), so it was left out. As a player habit it now wins only 34-38%.
3. Older computer list (not applied): French deploy units before fire support keeping 1 Ammo; cash Bigeard last; V cash
   Hidden batteries once Counter-battery is gone; French keep only 1 Ammo back for Reserve; V Barrage kills unless Works 4+.
4. Human play beats the computer more than computer-vs-computer numbers suggest.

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
