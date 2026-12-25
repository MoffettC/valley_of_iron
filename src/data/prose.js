// The sentences the battle report is built from. Each is used at most once in a report.
export const HEADLINES = {
  fall: [x => `${x} falls`, x => `The loss of ${x}`, x => `${x} is overrun`, x => `Red flag over ${x}`, x => `No answer from ${x}`, x => `${x} goes dark`, x => `The end at ${x}`, x => `${x} slips away`],
  retake: [x => `${x} won back`, x => `The French return to ${x}`, x => `Bayonets on ${x}`],
  breach: [x => `The parapet gives at ${x}`, x => `Satchel charges at ${x}`, x => `${x} is chewed open`, x => `Splintered timber at ${x}`, x => `Spades against ${x}`, x => `${x} crumbles`, x => `A gap in the wire at ${x}`, x => `${x} loses ground`],
  held: [x => `${x} holds`, x => `A long night at ${x}`, x => `${x} will not move`, x => `Stalemate below ${x}`, x => `Dawn finds ${x} still French`, x => `Turned back at ${x}`, x => `${x} stands`, x => `The slope under ${x}`],
  last: [x => `Last stand on ${x}`, x => `To the last man at ${x}`, x => `The garrison of ${x} dies fighting`, x => `No survivors answer from ${x}`, x => `${x} fights to the end`],
  siege: [x => `Silence on ${x}`, x => `Shadows over ${x}`, x => `${x} on its own`, x => `Empty sandbags at ${x}`],
  quiet: [() => 'A day of digging', () => 'Patrols and waiting', () => 'The guns register', () => 'An uneasy pause', () => 'Fog in the valley', () => 'Maps and rumours'],
};

// Why the besiegers went where they did, as their staff officer put it.
export const PLANS = {
  exploit: [x => `Lam had spotted a gap. A position without sentries, he told the regimental commanders, is an invitation, and ${x} looked like one.`,
    x => `A scout’s sketch showing no cookfire smoke above ${x} reached Lam at midnight. He moved two battalions on the strength of it.`,
    x => `“Go where he is not,” Lam wrote in the margin of his map, and underlined ${x}.`,
    x => `Prisoners spoke of a thin watch on ${x}. Lam believed about half of it, which was enough.`],
  mass: [x => `Lam argued that the garrison could not be strong everywhere, and chose ${x} to prove it.`,
    x => `Over cold rice the staff agreed to pile weight on ${x} until something there broke.`,
    x => `Lam counted French helmets through a borrowed telescope and liked the number he saw at ${x}.`],
  bombard: [x => `The French had been busy with sandbags, so Lam asked the gunners to spend the first hour undoing their work at ${x}.`,
    x => `Lam refused to send infantry against fresh wire. At ${x} the shells would go first.`,
    x => `Every new parapet on ${x} went into Lam’s notebook, together with the number of rounds needed to remove it.`],
  deceive: [x => `Having lost men to French guns, Lam ordered bamboo barrels and straw helmets set out near ${x} to draw the next salvo.`,
    x => `Lam wanted the French gunners to waste their morning. Much of what they saw facing ${x} was theatre.`],
  sap: [x => `Lam preferred shovels to bugles: the trenches would creep towards ${x} until no open ground remained.`],
  own: [x => `In the Viet Minh command cave the lamps burned late over ${x}, and the order went out before first light.`,
    x => `The staff weighed three routes and chose the one that ended at ${x}.`,
    x => `Couriers carried sealed instructions down to the regiments facing ${x}.`,
    x => `Lam traced the river with a finger, stopped at ${x}, and tapped it twice.`,
    x => `The commissars read the evening’s objective aloud: ${x}.`,
    x => `A sand-table model of ${x} was rebuilt twice before the regimental officers were satisfied.`,
    x => `Lam’s runner reached the line with four words: tonight, ${x}, no lamps.`],
};

// Why the French put men where they did.
export const REASONS = [
  (x, who, prize) => `Vessier sent the ${who} up to ${x} because he would not give up ${prize} without a price.`,
  (x, who, prize) => `“Lose ${x} and we lose ${prize},” Vessier told the radio room, and the ${who} were on their way within the hour.`,
  (x, who) => `A sentry at ${x} reported picks working close by. That report is why the ${who} spent the afternoon climbing towards it.`,
  (x, who) => `The ${who} were meant for another sector. Vessier crossed out the order and wrote ${x} above it.`,
  (x, who, prize) => `Staff minutes show an argument over ${x}. Those who pointed to ${prize} won, and the ${who} went.`,
];

export const PRIZE = {
  huguette: 'the western end of the airstrip', beatrice: 'the high ground over the north-eastern road', isabelle: 'the southern gun batteries',
  eliane: 'the heights that look down on headquarters', claudine: 'the command post itself', gabrielle: 'the northern approach',
  annemarie: 'the north-western ridge', dominique: 'the eastern hills above the river',
};

export const WALKED = [
  (x, prize) => `${x} was not so much stormed as occupied. The men who should have held it had gone, or had never been sent, and ${prize} changed hands for the price of a walk.`,
  (x, prize) => `Infantry climbing towards ${x} expected fire and received none. Vessier’s relief order for ${prize} was still on his desk.`,
  x => `There was nobody left to argue for ${x}. A telephone rang in an empty dugout while the newcomers counted the abandoned stores.`,
  x => `A cook who had stayed behind on ${x} was the only prisoner. He asked whether anyone had brought salt.`,
  x => `Vessier learned that ${x} was lost when its frequency began broadcasting marching songs.`,
  x => `The wire at ${x} was intact and the gate stood open. Nobody has satisfactorily explained who was meant to shut it.`,
];
// The garrison was marched away before the enemy arrived.
export const WITHDRAWN = [
  (x, prize) => `The last men had been drawn off from ${x} to stiffen the line elsewhere, and ${prize} passed over without a volley.`,
  x => `${x} was given up by order. Its garrison was already digging in further back when the first scouts crept over the parapet.`,
  (x, prize) => `Vessier chose the men over the ground: the garrison filed out of ${x}, and ${prize} went to whoever climbed up next.`,
  x => `The attackers reached ${x} to find the stores burnt and the garrison gone, carrying their wounded with them.`,
  x => `${x} was quiet when it changed hands. Those who had held it were watching from the next position, weapons loaded.`,
  x => `A rearguard of empty helmets watched over ${x} while the real defenders slipped away in the dark.`,
  x => `The radio set was the last thing carried down from ${x}. Nobody went back for the flag.`,
  x => `Orders reached ${x} to fall back. They were obeyed, and not liked.`,
];
// The whole garrison killed; the ground not yet taken.
export const LAST_STAND = [
  (x, dead, prize) => `The ${dead} on ${x} fought until none could answer. Nobody relieved them before light, and ${prize} lay open.`,
  (x, dead) => `There was no retreat from ${x}. The ${dead} held their firing bays until the last of them fell in one.`,
  (x, dead) => `Radio operators heard the fight on ${x} grow thinner voice by voice. By dawn the ${dead} were silent, to the last man.`,
  (x, dead, prize) => `The ${dead} paid for ${prize} with everything they had. When the firing stopped on ${x} there was no one left to count the cost.`,
  (x, dead) => `On ${x} the ${dead} ran out of grenades, then of rounds, and went on with entrenching tools. None came down.`,
  (x, dead) => `The relief for ${x} was still forming up when the ${dead} ceased to exist as a garrison.`,
  (x, dead) => `Not one of the ${dead} on ${x} could be raised at the morning roll call.`,
  (x, dead) => `${x} was strewn with the kit of the ${dead}, who had given no ground while any of them could stand.`,
];
// The flag goes up over a garrison already destroyed.
export const OCCUPIED = [
  (x, dead, prize) => `Viet Minh companies raised their flag over ${x} among the positions where the ${dead} had died, and took ${prize} with it.`,
  (x, dead) => `No relief came for ${x}. The besiegers moved into trenches the ${dead} had held to the end.`,
  (x, dead) => `The victors on ${x} buried the ${dead} where they lay, beside their own, before turning the parapet to face the other way.`,
  (x, dead) => `It took the Viet Minh a full day to make ${x} their own. The ${dead} had left little standing to occupy.`,
  (x, dead, prize) => `Vessier struck ${x} from the map. The ${dead} could not be replaced, and ${prize} could not be retaken.`,
  (x, dead) => `Sappers clearing ${x} found the last positions of the ${dead} by the heaps of spent cases.`,
  (x, dead) => `The sacrifice of the ${dead} had bought a day. On the next, ${x} passed to the men who had paid for it.`,
  (x, dead) => `A red flag went up on ${x}. Below it, the ${dead} did not stir.`,
];

export const BLOWN = [
  (x, dead, prize) => `The guns decided ${x}. By the time the infantry arrived the ${dead} had been broken in their holes, and ${prize} was lost with them.`,
  (x, dead) => `Explosives did at ${x} what rifles had not. Survivors of the ${dead} spoke of earth moving underfoot before anyone saw an enemy.`,
  (x, dead) => `Shell after shell walked across ${x}. The ${dead} were dug out, when anyone could reach them, by the men who took the hill.`,
];
export const STORMED = [
  (x, dead, prize) => `The assault on ${x} went in close and stayed there. The ${dead} fought until there was no line to hold, and ${prize} went with them.`,
  (x, dead) => `${x} fell in the old way, to men with grenades who would not go back. Of the ${dead} little came down the hill.`,
  (x, dead, prize) => `Weight of numbers told at ${x}. Each rush that was beaten off was followed by another from the same ditch, until ${prize} could no longer be defended by the ${dead}.`,
  (x, dead) => `By the small hours the fighting at ${x} was inside the command dugout. The ${dead} did not come back.`,
  (x, dead) => `The last message from ${x} asked for fire on its own position. The ${dead} were still in it.`,
];
export const RUSED = [
  x => `At ${x} the attack spent itself on something that was not what it seemed, and the officer who led it was not thanked.`,
  x => `${x} fooled them. A whole rush went in against shadows and came out again with nothing to report.`,
  x => `Someone on ${x} had a gift for theatre. The attackers stormed the stage and found it bare.`,
];
export const CHEWED = [
  x => `The attackers at ${x} went for the earthworks and left the men alone, pulling timbers and sandbags apart under French rifles.`,
  x => `${x} lost parapet but not ground: by morning a stretch of trench had become a shallow ditch.`,
  x => `Charges under the wire opened ${x} a little further. Nobody pretended the next night would be easier.`,
  x => `Crouched below the lip of ${x}, the besiegers cut away one firing bay with mattocks and crept off again.`,
  x => `Engineers reckoned that ${x} could stand perhaps one or two more nights of that sort.`,
  x => `Where a dugout had been on ${x} there was now a hole with a door frame sticking out of it.`,
];
export const SANDBAGS = [
  x => `Wire and sandbags did their work at ${x}. The first wave hung in the entanglement while the machine guns found it.`,
  x => `The hours spent filling bags at ${x} paid out at once; much of the assault never got past them.`,
  x => `At ${x} the mines broke the rhythm of the attack, and it did not recover.`,
  x => `A belt of stakes nobody had thought much of turned the rush on ${x} into a queue.`,
];
export const STOOD = [
  x => `Those already on ${x} held by firing low and not wasting a round.`,
  x => `No help came to ${x}, and none was needed that night. The slope below told its own story.`,
  x => `${x} was held by tired men who had simply decided not to leave.`,
  x => `The garrison of ${x} let the bugles come very close before anyone pulled a trigger.`,
  x => `Grenades rolled downhill better than up, as the defenders of ${x} demonstrated until daylight.`,
  x => `A sergeant on ${x} walked the parapet between rushes, redistributing ammunition and bad jokes.`,
];
export const EMPTIED = [
  x => `The night ended with ${x} empty of defenders. Unless somebody climbed back up, it was as good as gone.`,
  x => `Headquarters lost touch with ${x}. The patrol sent to look reported the summit abandoned.`,
  x => `By first light nobody answered the challenge on ${x}, and the besiegers had not yet noticed.`,
  x => `${x} stood unguarded at dawn, with a kettle still warm on somebody’s stove.`,
];
