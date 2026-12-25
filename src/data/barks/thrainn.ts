// Written lines for the bubble above the champion. Short, in character, never spoken aloud.
export default {
  lines: {
    select: ['The hammer is awake. I am getting there.', 'I have a list. You might be on it.', 'Built the mountain. Want to see the bill?'],
    move: ['Aye.', 'Short legs. Long memory.', 'Mind the anvil.', 'I heard you the first time.', 'Grumble. That is me grumbling.'],
    attack: ['Clang!', 'Bad iron.', 'Hold still, I am working.', 'Shoddy!'],
    ult: ['BY THE LAST FORGE!', 'I struck this one for you!'],
    kill: ['Crossed off the list.', 'Poor workmanship.', 'Dented.'],
    multikill: ['Now THAT is a day at the forge!', 'Seconds! Thirds!', 'I will need a longer list!'],
    low: ['I have had worse from cheese.', 'That is a crack. I hate cracks.'],
    death: ['Tell the mountain... I am late...', 'Do not... touch... the hammer...'],
    respawn: ['Reforged. Harder this time.', 'Who moved my hammer?'],
    victory: ['Good work. Mine, that is. Yours was adequate.'],
    defeat: ['Into the book it goes. In red.'],
    taunt: ['I shall sit. Wake me when you start fighting.'],
    poke: ['Not the beard.', 'I said NOT the beard.', 'There is a drink in there. Somewhere. Third braid.', 'You poke like an elf.', 'Do I come to your forge and poke YOU?'],
    clash: ['No walls. Pity. I like walls.'],
    siege: ['That is one of OUR towers on its back. Oh, it is on the list now.'],
    rivals: { gorvana: 'Lass, you are standing on the bellows.', tarvek: 'Wood? You build with WOOD?', joruun: 'Your feet broke my roof, giant. Twice.' } as Record<string, string>,
  },
};
