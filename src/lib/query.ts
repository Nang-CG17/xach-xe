import type { Cat, Place, Slot, Vibe } from '../types'

/** Bỏ dấu tiếng Việt và viết thường, để so khớp không phụ thuộc cách gõ. */
export function fold(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
}

export interface QueryHints {
  /** Từ khoá còn lại sau khi bỏ từ đệm, đã bỏ dấu. */
  tokens: string[]
  /** Như tokens nhưng bỏ luôn những từ đã hiểu thành ý muốn: "ca phe gan ho" chỉ còn "ho". */
  plain: string[]
  vibes: Vibe[]
  cats: Cat[]
  slots: Slot[]
  indoor: boolean | null
  /** Ngân sách (nghìn đồng) nếu người dùng gõ "dưới 200k". */
  budget: number | null
}

const STOP = new Set(
  (
    'muon di dau cho nao mot co o toi minh la va gan de thi cai chut tui em anh ban hai dua ' +
    'nay hom nay cuoi tuan gi do duoc khong ko k nha a oi voi cung nhau choi kiem tim ' +
    'thich can noi ma lai roi nua qua rat hoi kha it nhieu duoi tren khoang tam'
  ).split(/\s+/),
)

const PHRASES: { re: RegExp; vibes?: Vibe[]; cats?: Cat[]; slots?: Slot[]; indoor?: boolean }[] = [
  { re: /yen tinh|vang ve|it nguoi|binh yen|tinh lang/, vibes: ['yen-tinh'] },
  { re: /chill|thu gian|nhe nhang|tha long/, vibes: ['chill'] },
  { re: /lang man|hen ho|date|nguoi yeu|ky niem/, vibes: ['lang-man'] },
  { re: /van dong|the thao|ra mo hoi|dot calo|hoat dong/, vibes: ['van-dong'], cats: ['activity'] },
  { re: /mao hiem|cam giac manh|phieu luu|trekking|leo nui/, vibes: ['mao-hiem', 'van-dong'] },
  { re: /kham pha|la la|moi la|doc la|chua biet/, vibes: ['kham-pha'] },
  { re: /song ao|chup anh|check ?in|chup hinh|dep/, vibes: ['song-ao'] },
  { re: /nao nhiet|dong vui|soi dong|quay|nhon nhip/, vibes: ['nao-nhiet'] },
  { re: /thien nhien|cay xanh|trong lanh|rung|xanh mat/, vibes: ['thien-nhien'], cats: ['nature'] },
  {
    re: /van hoa|lich su|bao tang|di tich|chua(?! (?:biet|di|co|toi|tung|ro|nghi))|nghe thuat|trien lam/,
    vibes: ['van-hoa'],
    cats: ['culture'],
  },
  { re: /ngam canh|view|ngam thanh pho|ngam song|tu tren cao/, vibes: ['ngam-canh'] },
  { re: /an uong|an gi|mon ngon|an vat|doi bung|quan an|an toi|an trua|an sang/, vibes: ['an-uong'], cats: ['food'] },
  { re: /ca ?phe|cafe|coffee|tra sua|quan nuoc|tra chieu/, cats: ['cafe'] },
  { re: /hoang hon|mat troi lan/, slots: ['hoang-hon'], vibes: ['ngam-canh'] },
  { re: /binh minh|sang som|don nang/, slots: ['sang-som'] },
  { re: /ban dem|ve dem|buoi toi|toi nay|khuya/, slots: ['toi', 'khuya'] },
  { re: /trong nha|may lanh|tranh mua|tron nang|tranh nang|troi mua|co mai che/, indoor: true },
  { re: /ngoai troi|hong gio|picnic|cam trai|da ngoai/, indoor: false },
  { re: /vui choi|cho vui|dau vui|giai tri|choi game|tro choi/, cats: ['fun'] },
]

/** Chỉ khớp nguyên từ, để "trung tâm" không bị hiểu là "rừng". */
function wholeWords(re: RegExp): RegExp {
  return new RegExp(`\\b(?:${re.source})\\b`)
}

function addNew<T>(list: T[], items: T[] = []) {
  for (const x of items) if (!list.includes(x)) list.push(x)
}

const keywords = (s: string): string[] =>
  s
    .split(' ')
    .filter((t) => t.length >= 2 && !STOP.has(t) && !/^\d+$/.test(t))
    .slice(0, 8)

export function parseQuery(text: string): QueryHints {
  const f = fold(text)
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  const hints: QueryHints = { tokens: [], plain: [], vibes: [], cats: [], slots: [], indoor: null, budget: null }
  if (!f) return hints

  let rest = f
  let plain = f
  for (const ph of PHRASES) {
    if (wholeWords(ph.re).test(f)) {
      plain = plain.replace(new RegExp(wholeWords(ph.re), 'g'), ' ')
      addNew(hints.vibes, ph.vibes)
      addNew(hints.cats, ph.cats)
      addNew(hints.slots, ph.slots)
      if (ph.indoor !== undefined) hints.indoor = ph.indoor
    }
  }

  // "dưới 200k", "200 nghìn", "1 triệu", "1tr5"
  const tr = f.match(/(\d+)\s*(?:tr|trieu)\s*(\d)?/)
  const k = f.match(/(\d{2,4})\s*(?:k|nghin|ngan)\b/)
  if (tr) {
    hints.budget = Number(tr[1]) * 1000 + (tr[2] ? Number(tr[2]) * 100 : 0)
    rest = rest.replace(tr[0], ' ')
    plain = plain.replace(tr[0], ' ')
  } else if (k) {
    hints.budget = Number(k[1])
    rest = rest.replace(k[0], ' ')
    plain = plain.replace(k[0], ' ')
  } else if (/\bre\b|tiet kiem|binh dan|sinh vien|it tien|mien phi|free/.test(f)) {
    hints.budget = /mien phi|free/.test(f) ? 0 : 120
    plain = plain.replace(/\bre\b|tiet kiem|binh dan|sinh vien|it tien|mien phi|free/g, ' ')
  }

  hints.tokens = keywords(rest)
  hints.plain = keywords(plain)
  return hints
}

const hayCache = new WeakMap<Place, string>()

export function haystack(p: Place): string {
  let h = hayCache.get(p)
  if (!h) {
    h = fold([p.name, p.area, p.tags.join(' '), p.desc, p.address ?? ''].join(' | '))
    hayCache.set(p, h)
  }
  return h
}

/** Điểm cộng khi địa điểm khớp với câu người dùng gõ. Trả về 0 nếu không gõ gì. */
export function queryScore(p: Place, q: QueryHints): number {
  let s = 0
  if (q.cats.length) s += q.cats.includes(p.cat) ? 18 : -6
  let v = 0
  for (const vibe of q.vibes) if (p.vibes.includes(vibe)) v++
  if (q.vibes.length) s += v ? Math.min(30, v * 14) : -8
  if (q.slots.length) s += q.slots.some((sl) => p.best.includes(sl)) ? 16 : -4
  if (q.indoor !== null) {
    const isIndoor = p.indoor === true
    const isOutdoor = p.indoor === false
    if (q.indoor && isIndoor) s += 16
    else if (!q.indoor && isOutdoor) s += 16
    else if (p.indoor !== 'mixed') s -= 12
  }
  if (q.tokens.length) {
    const hay = haystack(p)
    const name = fold(p.name)
    let hit = 0
    for (const t of q.tokens) {
      if (name.includes(t)) hit += 2
      else if (hay.includes(t)) hit += 1
    }
    s += Math.min(48, hit * 13)
  }
  return s
}
