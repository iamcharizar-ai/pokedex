// Who is in the story: a name, a colour, and where their picture comes from. Everybody has a full picture: the game's own, or one the owner supplied.
export interface Person { name: string; tint: string; /** a picture the game has */ art?: string; /** how far down it the head is, when they are short */ low?: number; /** a supplied picture, once this device has it (figure.ts) */ figure?: string; /** a line for the list of people */ line?: string }
const L = (name: string, file: string, tint: string): Person => ({ name, tint, art: `/sprites/trainers/${file}.png` })
export const CAST = {
  oak: { name: 'Professor Oak', tint: '#7a4a34', art: '/trainers/oak.png', line: 'Came to study thirty dark lamps. Stayed for the soup.' },
  juno: { name: 'Juno', tint: '#c2502a', art: '/trainers/juno.png', line: 'Juno Ashby, 26. Your oldest friend. Always an hour ahead.' },
  roz: { name: 'Roz', tint: '#a3202a', figure: 'roz', line: 'Roz Adair, 28. Runs the Lantern Rest. Says what she thinks.' },
  wyn: { name: 'Wyn', tint: '#474f8a', figure: 'wyn', line: 'Wyn Adair, 28. Her twin. Thinks what she does not say.' },
  isa: { name: 'Isa', tint: '#96700c', figure: 'isa', line: 'Isa Venn, 27. Blows glass on the coast. Not in a hurry.' },
  sable: { name: 'Sable', tint: '#b02a3a', figure: 'sable', line: 'Sable Quill, 28. Cards and vanishing, at the Night Fair.' },
  dal: { name: 'Dal', tint: '#a82a78', figure: 'dal', line: 'Dahlia Finch, 26. Does the shouting, at the Night Fair.' },
  nell: { name: 'Nell Harrow', tint: '#2f5f86', art: '/trainers/nell.png', line: 'Kept the best shop in the valley, once.' },
  tarn: { name: 'Odalys Tarn', tint: '#6a4a7c', art: '/trainers/tarn.png', line: 'The last mapmaker. Used to be the other half of a shop.' },
  tam: { name: 'Tamsin', tint: '#2f7a56', art: '/trainers/tamsin.png', line: 'The post, since the bird stopped flying.' },
  pim: { name: 'Pim', tint: '#5c8a2c', art: '/trainers/pim.png', low: 34, line: 'Seven. Has questions.' },
  hush: { name: 'The grey coat', tint: '#5a6478', art: '/trainers/hushed.png', line: 'One of the Hushed. Would like you to stop.' },
  dale: { name: 'Hiker Dale', tint: '#8a5a2c', art: '/trainers/hiker.png' }, maud: { name: 'Veteran Maud', tint: '#5a5470', art: '/trainers/veteranf.png' }, wren: { name: 'Lass Wren', tint: '#b0603c', art: '/trainers/lass.png' },
  brock: L('Brock', 'brock', '#8a6a34'), misty: L('Misty', 'misty', '#2f86b0'), surge: L('Lt. Surge', 'ltsurge', '#a88a10'), erika: L('Erika', 'erika', '#4a8a3c'), koga: L('Koga', 'koga', '#7a4a9c'), sabrina: L('Sabrina', 'sabrina', '#b03a78'), blaine: L('Blaine', 'blaine', '#c2502a'), giovanni: L('Giovanni', 'giovanni', '#5a4a3c'),
} satisfies Record<string, Person>
export type Who = keyof typeof CAST
export const personOf = (w: Who): Person => CAST[w]
