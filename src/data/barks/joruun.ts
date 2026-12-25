// Written lines for the bubble above the champion. Short, in character, never spoken aloud.
export default {
  lines: {
    select: ['Hello. Cloudy today. That is me.', 'Was I doing something? Oh. Fighting.', 'Joruun is here. Bring a coat.'],
    move: ['Drifting.', 'Moving east. Or the other east.', 'Slow front coming in.', 'Watch your heads.', 'Mm. Yes.'],
    attack: ['Boom.', 'Little thunder!', 'Sorry!', 'Scattered punches.'],
    ult: ['Sky, you can have it back! For six seconds!', 'Heavy weather now!'],
    kill: ['Oh. It stopped.', 'Cleared up nicely.', 'Sorry, small one.'],
    multikill: ['What a downpour!', 'So many. I lost count at one.', 'Record rainfall!'],
    low: ['Pressure... dropping...', 'I feel a bit drizzly.'],
    death: ['Outlook... poor...', 'I will just... blow over...'],
    respawn: ['Sunny again! Who are you?', 'Back. Did I leave the rain on?'],
    victory: ['Clear skies! Do not tell the sky.'],
    defeat: ['Lost another bet.'],
    taunt: ['Come closer. I have a nice breeze for you.'],
    poke: ['Hm?', 'That tickles the weather.', 'I had a sheep once. Up here. Somewhere.', 'Do not poke the cloud. It bites.', 'What was your name? Was it Tuesday?'],
    clash: ['Just us. Nice day for it.'],
    siege: ['You are very big. I am weather.'],
    rivals: { gorvana: 'Warm front! Cold front! We should not meet!', baldric: 'Small knight. You squeak when it rains.', thrainn: 'Little hammer man. I have thunder too.' } as Record<string, string>,
  },
};
