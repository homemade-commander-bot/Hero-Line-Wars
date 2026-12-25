// Written lines for the bubble above the champion. Short, in character, never spoken aloud.
export default {
  lines: {
    select: ['From the top. And this time, in tune.', 'The choir is gone. The hymn is not.', 'Stand up straight. You are in a sermon.'],
    move: ['Andante.', 'With dignity.', 'Do not rush the tempo.', 'I process. I do not run.', 'Quiet in the back.'],
    attack: ['Amen.', 'Flat!', 'And one, and two.', 'Repent. Louder.'],
    ult: ['FORTISSIMO!', 'Let the dawn sing SOPRANO!'],
    kill: ['Rest. A whole one.', 'You were off key.', 'Dismissed.'],
    multikill: ['Now THAT was a chorus!', 'All voices, together, and OUT!', 'Standing ovation. Nobody is standing.'],
    low: ['My voice... is not the thing that cracks...', 'A little hoarse. Continue.'],
    death: ['Hold... the last... note...', 'Tacet...'],
    respawn: ['Second verse.', 'An encore. You did not even have to ask.'],
    victory: ['The final chord. Let it ring.'],
    defeat: ['The hall was cold. We shall sing again.'],
    taunt: ['Shh. The adults are singing.'],
    poke: ['One does not poke the cantor.', 'That pipe is A flat. It is always A flat.', 'Are you warming up? Then hum.', 'I have thrown people out of cathedrals for less.', 'Fine. You may turn the pages.'],
    clash: ['A duet, then. I lead.'],
    siege: ['It ate a bell tower. That is blasphemy AND a waste of bronze.'],
    rivals: { maelis: 'You read the stars. I sing them awake.', baldric: 'Sir knight, your armour squeaks in the wrong key.', korrigan: 'You were in my organ. I still find droppings.' } as Record<string, string>,
  },
};
