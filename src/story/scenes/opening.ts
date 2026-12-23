// The first morning, and settling in: the storm, who you stay with, and the people of Dewfall. All original.
import type { Scene, Step } from '../kinds.ts'
export const OPENING: Scene[] = [
  { id: 'oak-start', title: 'The storm', at: 'camp', who: 'oak', when: () => false, play: [
    { back: 'lamphill-evening' }, [null, 'Dewfall. The lamp on the hill has been dark for thirty years. Nobody here can tell you why. Everybody can tell you it was somebody else’s fault.'],
    [null, 'You left at twenty. Six years later you come back, with one bag, to a house with a leaking roof.'],
    { back: 'storm' }, { shake: true }, [null, 'The storm comes in at midnight. Somebody is hammering on your door.'],
    ['oak', 'Good, you’re dressed. Oak. We’ll do this properly some other time. My fence is down.'], ['oak', 'I had three young ones in that field. They’ve been waiting for somebody to go out with, and they have turned down everyone I brought them.'],
    { ask: [{ t: '“Which way did they go?”', then: [['oak', 'Three different ways. Naturally.']] }, { t: '“Why me?”', then: [['oak', 'Because I have a bad knee, it’s midnight, and yours was the only light on.']] }] },
    ['oak', 'Take my lantern. Whichever of them lets you stay, stay. I’ll find the other two.'], [null, 'The meadow is black, and loud with rain. In the lantern’s light, one after another, you find them.'],
    { starter: true }, [null, '{mon} looks at you, then at the lantern, then at the space beside you. It seems to come to a decision.'], [null, 'You sit down in the wet grass next to it. The rain moves to your neck. You stay like that until the worst has gone over.'],
    [null, 'When you stand up, {mon} stands up too.'], { back: 'lamphill-night' }, ['oak', 'You two! Up here! The others are with me!'], [null, 'He is under the old lamp. You walk up the hill toward him, {mon} at your heel. Half way up, something overhead begins to tick, like metal warming.'],
    { shake: true }, { back: 'lamphill-woken' }, [null, 'And the lamp comes on.'], ['oak', 'Thirty years. I tried oil. I tried mirrors. One winter I shouted at it.'], ['oak', 'What did you do?'],
    { ask: [{ t: '“Nothing. I walked up here.”', then: [['oak', 'Walked. Oh, you stupid old man. Of course. You walked.']] }, { t: '“It wasn’t me, it was {mon}.”', then: [['oak', 'Then it was the pair of you. But you came on your feet, didn’t you?']] }] },
    ['oak', 'They burn on footsteps. They went out because people stopped going anywhere, and people stopped going anywhere because they’d gone out.'], [null, 'Down the valley, the mist lets go of one road. Only one, and not far.'],
    { back: 'lamphill-morning' }, ['oak', 'There are thirteen of these. I’m too old to light the rest. You have boots, and somebody who’ll go with you.'], ['oak', 'Walk when you can. Do your day’s work, it all counts. Take these, and go and see what’s out there.'],
  ] },
  { id: 'juno-1', title: 'An hour ahead', at: 'camp', who: 'juno', when: (s) => s.caught >= 1, play: [
    { back: 'at:meadow' }, ['juno', 'Six years. And you come back the one night the roof blows off the bakery.'], { ask: [{ t: 'Hug her', warm: { juno: 1 }, then: [['juno', 'Oh. We’re doing that now. All right. You smell like a train.']] }, { t: '“You haven’t changed.”', then: [['juno', 'I’ve changed enormously. You’d know if you’d written.']] }] },
    ['juno', 'So the lamps burn on walking. And I’ve been packing since spring to walk the whole valley.'], ['juno', 'I’m not letting you be first to everything just because you wandered up a hill in your nightshirt.'], ['juno', 'I’ll leave you notes. Try to keep up.'], [null, 'She has a bandage round her left hand. She sees you see it, and puts it in her pocket.'],
  ] },
  { id: 'pim-1', title: 'A question', at: 'dewfall', who: 'pim', when: (s) => s.caught >= 1, play: [
    { back: 'town:dewfall' }, ['pim', 'Is that yours? Is it REAL? Can it see me?'], { mon: 'partner' }, [null, '{mon} looks at Pim. Pim stops breathing.'], ['pim', 'IT CAN SEE ME.'], ['pim', 'If I walk round the well a hundred times, will I light one? I’ve done forty.'], { ask: [{ t: '“Do the other sixty and see.”', then: [['pim', 'I KNEW it.']] }, { t: '“It works better if you’re going somewhere.”', then: [['pim', 'Where’s somewhere?'], [null, 'You find you do not have a good answer.']] }] },
  ] },
  { id: 'twins-1', title: 'The Lantern Rest', at: 'dewfall', who: 'roz', when: (s) => s.trips >= 3, play: [
    { back: 'inn-evening' }, ['roz', 'Kitchen’s closed. Oh, it’s you. Kitchen’s open.', 'smile'], ['roz', 'Roz. You used to steal our plums. I’ve been in charge of plums for four years now, so think carefully.'],
    { ask: [{ t: '“They were very good plums.”', warm: { roz: 1 }, then: [['roz', 'They were. Sit. It’s leek and potato, and you’re paying in gossip.', 'blush']] }, { t: '“That was Juno.”', then: [['roz', 'She said it was you. To my face, with juice on her chin.', 'smile']] }, { t: '“Nice uniform.”', then: [['roz', 'I lost a bet. Then takings doubled, and now I can’t afford to win one.']] }] },
    ['wyn', 'Oh! Welcome. I mean, back. Welcome back. I’m on my way to the cellar.', 'shock'], [null, 'The same face, going the other way. She has a coat over her arm, and a can of lamp oil held behind her where she thinks you cannot see it.'],
    { ask: [{ t: '“Mind the step. It’s dark.”', warm: { wyn: 1 }, then: [['wyn', '...Thank you. Most people ask.', 'blush']] }, { t: '“That’s a lot of oil for a cellar.”', then: [['wyn', 'It’s a dark cellar. Please don’t tell Roz.', 'blush']] }] },
    [null, 'She goes out by the front door. The cellar is at the back.'], ['roz', 'My sister. We’re not the same person, whatever she signs.'],
  ] },
  { id: 'shop-signs', title: 'Half a name', at: 'dewfall', who: 'nell', when: (s) => s.trips >= 5 && s.did('pim-1'), play: [
    { back: 'town:dewfall' }, ['nell', 'The storm had my shop sign. HARROW, it said. Best shop in the valley, once.'], [null, 'You have picked up three boards on your way about the meadow. One says HARROW. One is an & with a lot of curl to it. The third says TARN.'], ['nell', 'Oh. That was still under there.'],
    ['nell', 'Tarn and Harrow. Odalys and me. I painted over her half the week we stopped speaking. I never took it down. I just painted.'], { ask: [{ t: '“What did you fall out over?”', then: [['nell', 'Whether to keep the shop open. She said people would come if we stayed. I said nobody was coming. We were both right, that was the trouble.']] }, { t: 'Say nothing', then: [['nell', 'Yes. Well. Quite.']] }] },
    { ask: [{ t: 'Hang all three boards', then: [[null, 'It takes both of you and a chair. It is not quite straight.'], ['nell', 'You’ve no idea what you’ve started. Nor have I.']] }, { t: 'Hang only HARROW', then: [['nell', 'Yes. That’s how it’s been. You’ll keep the other two for me? Somewhere dry.']] }] }, ['nell', 'Here. From under the counter. They don’t go off.'],
  ] },
  { id: 'tarn-1', title: 'The ampersand', at: 'dewfall', who: 'tarn', when: (s) => s.slept('shop-signs'), play: (s) => [
    { back: 'maproom' }, ['tarn', 'You’re Oak’s walker. Tarn. I make the maps. Each one is smaller than the last, I’ve stopped taking it personally.'], ...(s.said('shop-signs', 1) === 0 ? [['tarn', 'I went past the shop this morning. There was an ampersand. I’ve had to sit down.'], ['tarn', 'Don’t tell her I sat down.']] as Step[] : [['tarn', 'Somebody has straightened Nell’s sign. It looked better crooked.'], [null, 'You think of the two boards, somewhere dry.']] as Step[]),
    ['tarn', 'Thirteen lamps. I’d crossed out all of them. I rubbed one clean last week, and went through the paper.'],
  ] },
]
