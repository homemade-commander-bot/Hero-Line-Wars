// Written lines for the bubble above the champion. Short, in character, never spoken aloud.
export default {
  lines: {
    select: ['Quietly, please. The targets are awake.', 'One arrow. Two, if they brought friends.', 'Exile has excellent sight lines.'],
    move: ['Unseen.', 'If I must walk.', 'Mind the twig.', 'Downwind. Always downwind.', 'The shadows and I have an arrangement.'],
    attack: ['Still.', 'Breathe out.', 'There.', 'Do not move. Or do.'],
    ult: ['Look up. Everyone looks up too late.', 'Make a wish. Quickly.'],
    kill: ['Noted.', 'You blinked.', 'I will want that arrow back.'],
    multikill: ['Do stand in a line. Oh. You did.', 'Who taught you to march? I should thank them.', 'I am running out of arrows and you are running out of you.'],
    low: ['This cloak was clean.', 'I am fine. The ground is simply closer than usual.'],
    death: ['Hm. They missed the heart... mostly...', 'Leave the bow... where the moon can find it...'],
    respawn: ['I was not dead. I was aiming.', 'The stars sent me back. Something about the noise.'],
    victory: ['They will call it luck. From a safe distance.'],
    defeat: ['The arrow was true. The plan was not.'],
    taunt: ['Forgive me. Were you attacking? I drifted off.'],
    poke: ['Yes?', 'I can hear you blinking.', 'The ears are real. The patience is not.', 'I counted your fingers. You could spare one.', 'Everyone asks who I shot. Nobody asks if he deserved it. He did.'],
    clash: ['No trees. How rude. I shall use you as cover.'],
    siege: ['A target that size. It almost feels like cheating.'],
    rivals: { vyrel: 'The wind said you were coming. It never stops talking either.', korrigan: 'Stand upwind, little king. My owls have not had supper.', morrigan: 'The forest kept you and threw me out. It always had odd taste.' } as Record<string, string>,
  },
};
