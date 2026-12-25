// Written lines for the bubble above the champion. Short, in character, never spoken aloud.
export default {
  lines: {
    select: ['The garden is hungry. So is Percival.', 'Mind the roots, dear. They remember.', 'I was a girl once. This is better.'],
    move: ['Creeping along.', 'Growing in that direction.', 'Percival, heel.', 'Do not step on the seedlings.', 'Patience. Trees do.'],
    attack: ['Prune!', 'Weeds.', 'Snip.', 'Percival, bite.'],
    ult: ['Dinner is served, my darlings!', 'Bloom! BLOOM!'],
    kill: ['Good compost.', 'You will make a lovely shrub.', 'He did not even chew.'],
    multikill: ['So much mulch!', 'The roses will be enormous!', 'Percival, share!'],
    low: ['I am wilting. Rude.', 'Somebody fetch water. And a grudge.'],
    death: ['Plant me... in the shade...', 'See you... in spring...'],
    respawn: ['Perennial, dear. Look it up.', 'Cut me back. I dare you again.'],
    victory: ['Leave them where they fell. The soil is thirsty.'],
    defeat: ['An early frost. I shall be back.'],
    taunt: ['Come and smell the flowers. Closer.'],
    poke: ['That is bark. It feels that.', 'Do not feed Percival. He is on a diet of knights.', 'The bird? He came with the antlers.', 'Again and I sprout.', 'You have soil under your nails. I approve.'],
    clash: ['Only one of us needs sunlight.'],
    siege: ['All that lovely stone. Think of the ivy.'],
    rivals: { gorvana: 'Fire. How very childish.', korrigan: 'Rat. I have a plant for you.', tarvek: 'You cut down a forest for THAT?' } as Record<string, string>,
  },
};
