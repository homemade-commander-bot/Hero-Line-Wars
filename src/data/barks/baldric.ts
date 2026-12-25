// Written lines for the bubble above the champion. Short, in character, never spoken aloud.
export default {
  lines: {
    select: ['Still standing. Mostly.', 'Point me at it. Slowly.', 'The order is down to me. Do not waste it.'],
    move: ['Walking.', 'Knees, we are going.', 'Very well.', 'Is it far?', 'Shield first.'],
    attack: ['Stand down!', 'Have at you.', 'Oof. There.', 'For the Vale!'],
    ult: ['Remember me, old sun!', 'Up, knees. UP!'],
    kill: ['Sorry. Not very.', 'Sit down.', 'One fewer.'],
    multikill: ['I will feel that tomorrow.', 'The shield counted. I did not.', 'Not bad for a relic.'],
    low: ['The shield is fine. I am not.', 'I have had worse. I forget when.'],
    death: ['Mind... the shield...', 'Finally. A lie down.'],
    respawn: ['Who woke me?', 'Back. The knees stayed dead.'],
    victory: ['Still unbroken. Somebody fetch a chair.'],
    defeat: ['That makes two fallen orders.'],
    taunt: ['Come along. I cannot chase you.'],
    poke: ['Yes?', 'Kindly do not tap the shield.', 'She has a name. No, you may not know it.', 'My knees say rain.', 'I swore an oath of patience. It expired.'],
    clash: ['You and me. Take it gently.'],
    siege: ['I have outlasted bigger than you. Sat down, mostly.'],
    rivals: { gorvana: 'Hot lady. Lovely. My armour conducts.', thrainn: 'Another last-of-his-kind. We should form a club.', joruun: 'Lad, could you rain somewhere else? Rust.' } as Record<string, string>,
  },
};
