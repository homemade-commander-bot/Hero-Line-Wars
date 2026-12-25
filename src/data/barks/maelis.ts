// Two tenants, one body. Maelis speaks properly; after a dash the other one answers, and never bothers with capitals.
export default {
  lines: {
    select: ['We are listening. - one of us is.', 'Speak. We take notes with both hands.', 'I have the body until noon. - says who.'],
    move: ['Drifting.', 'Left. - right. - LEFT.', 'Distance is mostly a habit.', 'We are not visiting the chasm. - aww.', 'No footprints. Very tidy.'],
    attack: ['Subtract.', 'Carry the one. - eat the one.', 'Solved.', 'Zero. - ZERO!'],
    ult: ['I was warned about this door. - i was behind it.', 'Do not look into it. - look into it.'],
    kill: ['Remainder: none.', 'Rounded down.', 'Mine. - mine.'],
    multikill: ['A trivial sum. - a delicious sum.', 'So many variables. - so many crumbs.', 'Show your work. - no.'],
    low: ['We are leaking starlight. - then stop.', 'One of us should panic. - go on.'],
    death: ['Ah. An error. - yours...', 'Leave a light on for...'],
    respawn: ['We were nowhere. The food was terrible.', 'I enjoyed the quiet. - there was no quiet.'],
    victory: ['As calculated. - you guessed. - As calculated.'],
    defeat: ['We disagreed on the last step. We were both wrong.'],
    taunt: ['Come closer. He has questions about your insides.'],
    poke: ['Please do not. There is no one in that sleeve.', 'That was the robe. That was the other robe.', 'He says do it again. I say never again.', 'There is no face. We checked. Twice.', 'Once more and he does the talking. - hello.'],
    clash: ['No walls. Good. Walls are rounding errors.'],
    siege: ['Korghul. Large, loud, and finite.'],
    rivals: { gorvana: 'Your lava looked away? - ours writes letters.', morrigan: 'The forest moved in with you as well? - ask about rent.', seraphine: 'Sing to the dark, cantor. It has been humming along.' } as Record<string, string>,
  },
};
