// Written lines for the bubble above the champion. Short, in character, never spoken aloud.
export default {
  lines: {
    select: ['The mountain tried to keep me. Ask it how that went.', 'Good. I was getting cold.', 'Point me at something that bleeds.'],
    move: ['Moving.', 'Make way.', 'Hmph.', 'I smell sulphur. Oh. That is me.', 'Downhill, then.'],
    attack: ['Burn!', 'Split!', 'Closer!', 'Again!'],
    ult: ['Skies, OPEN!', 'Now you meet my mother!'],
    kill: ['Ash.', 'Next.', 'Is that all of it?'],
    multikill: ['Bring more! These broke!', 'I am running out of lane!', 'Somebody sweep this up!'],
    low: ['That is my blood on the road. I want it back.', 'Still... smoldering...'],
    death: ['Bury me... somewhere hot...', 'The ember... only sleeps...'],
    respawn: ['Volcano could not. You will not.', 'Where was I? Yes. Killing you.'],
    victory: ['Carve it on the gate: she was here, and it was warm.'],
    defeat: ['The clans will not sing this one.'],
    taunt: ['Come on then. I will use the small axe.'],
    poke: ['What.', 'Do that again and lose the hand.', 'Yes, they are real horns.', 'I had a nice cave, you know. Quiet. No pointing.', 'Fine. FINE. Scratch behind the left one. Tell nobody.'],
    clash: ['No walls. No hordes. Just you.'],
    siege: ['Korghul. We ate your kind at weddings.'],
    rivals: { thrainn: 'Little smith! I have been inside a volcano. Yours is a candle.', maelis: 'You looked into the dark. I looked into the lava. Mine looked away.', seraphine: 'Sing, bird. I like music while I work.' } as Record<string, string>,
  },
};
