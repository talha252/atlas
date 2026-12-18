import type { Occurrence } from './lexicon'
import { media } from './media'
import { union } from './plateGeometry'

// One continuous piece of the reproduction, including the space between the
// groups. The plate stays visible even when all four editorial aids are off.
export default function PassageCrop({ words, label, active, pick }: {
  words: Occurrence[]
  label: string
  active?: Occurrence
  pick?: (word: Occurrence) => void
}) {
  const page = words[0].line.o.pages[0]
  const boxes = words.map(({ word }) =>
    word.r.boxes[0].map((n, i) => n * (i % 2 ? page.height : page.width)))
  const [x, y, w, h] = union(boxes)
  const pad = 10
  const width = w + 2 * pad
  const yPad = pick ? Math.max(pad, (width / 5.5 - h) / 2) : pad
  const height = h + 2 * yPad
  return <div className="live-crop" role="img" aria-label={label}>
    <svg viewBox={[x-pad,y-yPad,width,height].join(' ')} aria-hidden="true">
      <image href={media('/' + page.image + '.webp')} width={page.width} height={page.height} />
      {pick && <path fill="#131d26a8" fillRule="evenodd"
        d={['M' + (x-pad) + ' ' + (y-yPad) + 'h' + width + 'v' + height + 'h-' + width + 'z',
          ...boxes.map(([l,t,bw,bh]) => 'M' + l + ' ' + t + 'h' + bw + 'v' + bh + 'h-' + bw + 'z')].join(' ')} />}
      {pick && boxes.map(([l, t, bw, bh], i) => (
        <rect key={words[i].id} x={l} y={t} width={bw} height={bh}
          className={active === words[i] ? 'current' : ''} vectorEffect="non-scaling-stroke"
          onClick={() => pick(words[i])} />
      ))}
    </svg>
  </div>
}
