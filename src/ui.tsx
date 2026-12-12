import { useEffect, useRef, type ReactNode, type CSSProperties } from 'react'
import {
  X,
  ChevronRight,
  Sun,
  Snowflake,
  CloudRain,
  GlassWater,
  Repeat2,
  Star,
  Link2,
  Eye,
  type LucideIcon,
} from 'lucide-react'
import { cards, art, skills, factions, isGuardian, type Skill, type Season, type Row } from './cards'
export const vars = (x: Record<string, string | number>) => x as CSSProperties
export function Mon({ className = '' }: { className?: string }) {
  return (
    <svg className={'mon ' + className} viewBox="-50 -50 100 100" aria-hidden="true">
      <circle r="47" fill="none" stroke="currentColor" strokeWidth="3" />
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i} transform={'rotate(' + i * 72 + ')'} fill="currentColor">
          <path d="M0 -8Q-26 -21 -6 -40L0 -33 6 -40Q26 -21 0 -8" />
          <circle cy="-26" r="2.2" transform="rotate(36)" />
          <path d="M0 -10L-1.5 -23H1.5Z" transform="rotate(36)" />
        </g>
      ))}
      <circle r="5" fill="currentColor" />
    </svg>
  )
}
export function Fan() {
  return (
    <svg viewBox="0 0 48 44" fill="currentColor" aria-hidden="true">
      <path d="M1 16Q24 -10 47 16L33 31Q24 22 15 31Z" />
      {[-42, -21, 0, 21, 42].map((a) => (
        <path
          key={a}
          d="M24 7V43"
          transform={'rotate(' + a + ' 24 39)'}
          stroke="currentColor"
          strokeWidth="1.7"
        />
      ))}
      {[-31, -10, 10, 31].map((a) => (
        <path key={a} d="M24 8L23 26H25Z" transform={'rotate(' + a + ' 24 39)'} fill="var(--fan,#b3321e)" />
      ))}
    </svg>
  )
}
export function Action({
  children,
  onClick,
  red = false,
  icon,
  disabled,
  className = '',
}: {
  children: ReactNode
  onClick: () => void
  red?: boolean
  icon?: ReactNode
  disabled?: boolean
  className?: string
}) {
  return (
    <button disabled={disabled} className={'action ' + className + (red ? ' red' : '')} onClick={onClick}>
      <span className="action-in">
        {icon && <span className="action-icon">{icon}</span>}
        {children}
        <ChevronRight className="pointer" />
      </span>
    </button>
  )
}
export function Modal({
  children,
  title,
  onClose,
  wide = false,
  cls = '',
}: {
  children: ReactNode
  title: string
  onClose?: () => void
  wide?: boolean
  cls?: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      ref={ref}
      className={'paper modal ' + (wide ? 'wide ' : '') + cls}
      onCancel={(e) => {
        e.preventDefault()
        onClose?.()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.()
      }}
    >
      <section>
        {onClose && (
          <button className="close circle" aria-label="閉じる" onClick={onClose}>
            <X />
          </button>
        )}
        <h2 className="heading">{title}</h2>
        {children}
      </section>
    </dialog>
  )
}
export const SkillIcons: Partial<Record<Skill, LucideIcon>> = {
  光: Star,
  役: Link2,
  客: Eye,
  雪: Snowflake,
  雨: CloudRain,
  晴: Sun,
  酒: GlassWater,
  替: Repeat2,
}
export function CardFace({ id, hidden = false }: { id: number; hidden?: boolean }) {
  const c = cards[id],
    Icon = SkillIcons[c.skill]
  return (
    <span className={'face ' + (c.skill === '光' ? 'light ' : '') + (hidden ? 'hidden' : '')}>
      <img draggable="false" src={art(id)} alt="" />
      {hidden ? (
        <span className="question">？</span>
      ) : (
        <>
          <span className={'power ' + (!c.power ? 'sym' : '')}>{c.power || (Icon && <Icon />)}</span>
          {c.row && <span className="loc">{c.row}</span>}
          {c.skill !== '通常' && c.power > 0 && <span className={'mark k' + c.skill}>{c.skill}</span>}
          <span className="name">{c.name}</span>
        </>
      )}
    </span>
  )
}
export function Details({
  id,
  action,
  points,
  row,
}: {
  id: number
  action?: ReactNode
  points?: number
  row?: Row
}) {
  const c = cards[id]
  return (
    <div className="details">
      <CardFace id={id} />
      <div>
        <div className="tags">
          <b>{c.group === 'neutral' ? '中立' : factions[c.group].name}</b>{' '}
          {c.rare && <b className="rare">{isGuardian(id) ? '四神' : '希少'}</b>}{' '}
          {c.row
            ? c.skill === '通常'
              ? '通常札'
              : c.skill + '札'
            : ['替', '酒'].includes(c.skill)
              ? '特殊札'
              : '天候札'}
        </div>
        <h3>{c.name}</h3>
        {c.row && (
          <div className="strength">
            {row ? row + 'の列' : c.row === '両' ? '地・天' : c.row + 'の列'}　戦力 {points ?? c.power}
            {points != null && points !== c.power ? '（基礎 ' + c.power + '）' : ''}
          </div>
        )}
        <p>{skills[c.skill]}</p>
        {action}
      </div>
    </div>
  )
}
export function Rules({ onClose }: { onClose: () => void }) {
  return (
    <Modal title="遊び方" onClose={onClose} wide>
      <div className="rules">
        <h3>二局先取の花札合戦</h3>
        <p>
          最初の手札は8枚。開始時に一度、最大2枚を引き直せます。<strong>局の間の補充はありません。</strong>{' '}
          三局を見通して札を温存しましょう。
        </p>
        <p>
          自分の番には手札を選んで1枚出す、大将札を使う、パスする、のいずれかを選びます。パスをするとその局はもう動けません。相手は続けて札を出せます。
        </p>
        <p>
          両者がパスしたら、「地」と「天」の合計戦力が高い方に1勝。同点は両者に1勝です。場と天候を流し、勝者が次の先手。先に2勝した方が勝利し、同時なら引き分けです。
        </p>
        <h3>札の読み方</h3>
        <p>
          左上の数字が戦力、右上は配置先です。地は前列、天は後列。「両」の風札は出すときに列を選べます。手札や場の札を選ぶと詳細を確認できます。大将札は
          <strong>各試合に一度</strong>だけ使用できます。
        </p>
        <div className="glossary">
          {(Object.keys(skills) as Skill[])
            .filter((s) => s !== '通常')
            .map((s) => (
              <div key={s}>
                <b className={'k' + s}>{s}</b>
                <span>{skills[s]}</span>
              </div>
            ))}
        </div>
        <p>
          通常札には役・客・風を含みます。結束 → 花見酒（重複可）→
          夏祭りの順で計算。後から列に置いた札にも効きます。雪と雨は共存し、天候の戦力1が最優先です。
        </p>
        <h3>四季の大将札</h3>
        {Object.values(factions).map((f) => (
          <p key={f.name}>
            <strong>
              {f.name}・{f.lead}
            </strong>
            　{f.effect}
          </p>
        ))}
        <h3>札を集める</h3>
        <p>
          勝利すると未所持の希少札から1〜2種類を獲得します。対戦した季節の札が優先されます。解放した札は種類ごとの上限まで編成できます。
        </p>
        <h3>四季巡り</h3>
        <p>
          どの対局でも、自分の陣と相手の組み合わせごとに初勝利で勝印を獲得。同じ陣で春夏秋冬すべての相手に勝つと、限定の四神札が手に入ります。同じ季節同士の対局も忘れずに。
        </p>
        <p>
          タイトルの「四季巡り」で勝印を確認し、獲得した称号を飾れます。連勝は敗北か引き分けで途切れます。途中退出した対局は記録されません。
        </p>
      </div>
    </Modal>
  )
}
export const factionName = (s: Season) => factions[s].name + 'の陣'
