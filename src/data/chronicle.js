// The invented people of the battle report and the lines told about them.
// Everyone here is fictional, so that no real person is given invented words or deeds.
// `before` and `after` are read in order: before and after the fall of that person's post.
export const CAST = {
  dubreuil: {
    side: 'F', name: 'Sergeant Marcel Dubreuil', short: 'Dubreuil', role: 'a Legion section leader who writes to his sister Odile',
    before: [
      'Dubreuil began a letter to Odile by describing the hills. “They are very green,” he wrote, “and every one of them is looking down at us.”',
      'At {post} Dubreuil made his men shave with a mugful of water each. A section that still shaved, he held, had not yet started to lose.',
      'A new man asked Dubreuil whether the wire would hold. Dubreuil handed him a shovel and said the wire was not the part he should worry about.',
      'Dubreuil traded his last tin of peaches for two belts of ammunition, and recorded the exchange to Odile as the finest bargain of his career.',
    ],
    fall: 'When {post} was lost, Dubreuil brought four men down through the wire after dark. The letter to Odile, unfinished, was inside his shirt.',
    after: [
      'Given a scratch platoon of cooks and signallers, Dubreuil drilled them for twenty minutes and pronounced them “nearly frightening”.',
      'Dubreuil added a page for Odile: he could no longer see {post} without looking for the faces that had stayed there.',
      'His arm in a sling, Dubreuil refused a place on the sick list and loaded magazines for anyone who still had two good hands.',
    ],
    ending: {
      F: 'Dubreuil posted the letter in June, all eleven pages. Odile kept it in a biscuit tin and let no one borrow it.',
      V: 'Dubreuil walked into captivity with the letter still in his shirt. Odile received it two years later, creased to the softness of cloth.',
    },
  },
  hamadi: {
    side: 'F', name: 'Corporal Idir Hamadi', short: 'Hamadi', role: 'an Algerian rifleman who can make tea out of almost nothing',
    post: 'isabelle',
    before: [
      'Corporal Hamadi brewed tea in a shell casing at {post}. Men found reasons to pass his dugout at four o’clock.',
      'Hamadi counted the parachutes aloud, then counted again how many came down on the wrong side. He kept both figures to himself.',
      'During the night Hamadi heard picks under the eastern parapet and lay with his ear to the earth until he could say which way they ran.',
      'Hamadi told the youngest of his section about the orchards above his village, naming every tree, until the shelling stopped.',
    ],
    fall: '{post} was gone by morning. Hamadi came out carrying a wounded man on his back and the tea casing hooked to his belt.',
    after: [
      'With no tea left, Hamadi served hot water with great ceremony, and nobody dared to complain.',
      'Hamadi took over a gun whose crew were all casualties. He had watched them long enough, he said, to be a nuisance with it.',
      'Asked why he still cleaned his rifle every evening, Hamadi answered that it was the one thing in the valley he could put right.',
    ],
    ending: {
      F: 'Hamadi went home with a medal he described as smaller than expected, and planted two apricot trees that autumn.',
      V: 'In the prison column Hamadi shared out his salt a pinch at a time. Three men later said they owed him the walk home.',
    },
  },
  merit: {
    side: 'F', name: 'Lieutenant Solange Mérit', short: 'Mérit', role: 'the nurse who runs the aid post below the command bunker',
    post: 'claudine',
    before: [
      'Lieutenant Mérit chalked a tally on the aid-post door: stretchers in, stretchers out. By evening she had to begin a second column.',
      'Mérit asked headquarters for plasma, blankets and a second lamp. She was sent the lamp.',
      'A gunner would not let Mérit cut off his boot until she promised to save the photograph inside it. She dried it over the stove.',
      'Mérit slept for ninety minutes on an ammunition crate and woke apologising to the man beside her.',
    ],
    fall: 'When the fighting reached the aid post, Mérit would not leave. She met the first Viet Minh soldier at the door and asked him, firmly, to lower his voice.',
    after: [
      'Under guard, Mérit went on changing dressings and borrowed a Viet Minh orderly to hold the lamp.',
    ],
    ending: {
      F: 'Mérit flew out on the first aircraft able to land, having seen every stretcher case aboard before her.',
      V: 'Mérit was released with the badly wounded some weeks later. Her tally, copied from the door, ran to nine pages.',
    },
  },
  duc: {
    side: 'V', name: 'Pham Duc', short: 'Duc', role: 'a sapper of nineteen who carries his mother’s scarf',
    before: [
      'Pham Duc dug his first length of trench towards {post} with a short hoe, and measured the night’s work against his own height.',
      'Duc wound his mother’s scarf twice round his neck against the fog. His section leader pretended not to notice its colour.',
      'When the digging stopped for flares, Duc wrote in a school exercise book that the earth here smelled like his father’s field.',
      'Duc was made leader of three men, all older than he was. He gave his first order as a question and was obeyed anyway.',
    ],
    fall: 'Duc was among the first onto {post}. He sat down in a French dugout, found a mouth organ, and could not bring himself to play it.',
    after: [
      'Sent back to dig again, Duc showed the replacements how to throw spoil forward so that it became their own parapet.',
      'Duc’s exercise book ran out. He continued inside the lid of a ration box, in smaller writing.',
      'A splinter took the tip of Duc’s ear. He was mostly upset that it had gone through the scarf.',
    ],
    ending: {
      V: 'Duc carried the mouth organ home and gave it to a niece, who had no idea where it came from and played it constantly.',
      F: 'Duc marched out with the survivors of his company. Years later he taught arithmetic, and would not allow digging in the school garden.',
    },
  },
  hoa: {
    side: 'V', name: 'Nguyen Thi Hoa', short: 'Hoa', role: 'leader of a team of bicycle porters',
    before: [
      'Nguyen Thi Hoa brought her team over the last pass with two hundred kilos on each bicycle and a bamboo pole lashed to the handlebars to steer it.',
      'Hoa’s team mended a split tyre with rags and rice paste. She entered the repair in the ledger as though it were a victory.',
      'Aircraft caught the column in the open. Hoa counted her people into the ditches and, afterwards, counted them out again.',
      'Hoa sang to keep the night march in step, changing the words each time to insult whichever hill they were climbing.',
      'A gunner asked Hoa how far she had come. She showed him the soles of her sandals, cut from a lorry tyre and nearly through.',
    ],
    ending: {
      V: 'Hoa pushed her bicycle home empty and said it was harder to balance that way.',
      F: 'Hoa led her porters back down the same road, already working out what the next dry season would need.',
    },
  },
};
export const STAFF = { F: 'Lieutenant-Colonel Armand Vessier', V: 'Staff officer Tran Van Lam' };
export const HISTORIAN = 'Professor Maud Kervella';
