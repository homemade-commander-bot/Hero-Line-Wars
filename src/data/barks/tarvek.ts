// Written lines for the bubble above the champion. Short, in character, never spoken aloud.
export default {
  lines: {
    select: ['Measure twice, bury once.', 'I have drawings. Very good drawings.', 'Is that wall straight? It is not straight.'],
    move: ['Surveying.', 'Mind the plumb line.', 'Do not touch that.', 'Yes, yes, on site.', 'Two paces left. No, my left.'],
    attack: ['Percussive maintenance!', 'Oh dear, oh dear.', 'I am an ENGINEER!', 'Sorry! Not sorry!'],
    ult: ['Behold! Load-bearing vengeance!', 'Phase three! There was always a phase three!'],
    kill: ['Within tolerance.', 'The tower did it. I helped.', 'Tidy.'],
    multikill: ['Exactly as calculated! Roughly!', 'Overlapping fields of fire! It WORKS!', 'Somebody write that down!'],
    low: ['I am out of warranty!', 'Structural concerns! In me!'],
    death: ['Check... the foundations...', 'I left... the kettle on...'],
    respawn: ['Version two. Fewer holes.', 'Rebuilt to a higher standard.'],
    victory: ['It held! They said it would not hold! IT HELD!'],
    defeat: ['The drawings were fine. The materials were weak.'],
    taunt: ['Go on, lean on it. It is load-bearing. You are not.'],
    poke: ['Not while I am measuring.', 'You have made me lose count. Eleven. Twelve?', 'That is my tea.', 'The candle is regulation.', 'If you must touch something, hold this end.'],
    clash: ['Open ground? No cover? Who DESIGNED this?'],
    siege: ['It eats walls. MY walls. This is personal.'],
    rivals: { thrainn: 'Wood is a perfectly respectable material!', morrigan: 'Your roots are in my foundations, madam.', gorvana: 'No open flames near the flame battery, PLEASE.' } as Record<string, string>,
  },
};
