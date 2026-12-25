// Written lines for the bubble above the champion. Short, in character, never spoken aloud.
export default {
  lines: {
    select: ['Three winds chose me. The fourth is sulking.', 'Yes, it does always blow like this.', 'Try to keep your eyes open. I am worth it.'],
    move: ['Light feet.', 'With the wind.', 'Already there.', 'Stop pulling my scarf.', 'Not you. The wind.'],
    attack: ['Touché.', 'Too slow.', 'Hold still. No? Fine.', 'And turn!'],
    ult: ['All four! Yes, YOU TOO!', 'Hold on to your hats. And heads.'],
    kill: ['I bowed first. It counts.', 'Swept away.', 'Did you see that? I did.'],
    multikill: ['One dance, many partners!', 'Somebody open a window!', 'I did not even wrinkle my sleeve!'],
    low: ['That was my good arm.', 'I am winded. Do not laugh.'],
    death: ['The fourth... wins... one...', 'Catch me... no? ...no.'],
    respawn: ['I let him win. Once.', 'Second wind. Obviously.'],
    victory: ['Applause is customary. I can wait.'],
    defeat: ['The wind changed. That is all.'],
    taunt: ['After you. I insist. Beauty before age.'],
    poke: ['Mind the coat.', 'You have cold hands.', 'That was not me. That was the breeze.', 'Yes, yes, the hair. It does that by itself.', 'Poke the dust devil. He deserves it.'],
    clash: ['At last, someone to bow to.'],
    siege: ['It is large. It is slow. It is my favourite kind.'],
    rivals: { korrigan: 'You smell like a door that should stay shut.', sylri: 'Arrows? In MY wind? How brave.', joruun: 'You call that a breeze, big one?' } as Record<string, string>,
  },
};
