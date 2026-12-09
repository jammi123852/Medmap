// 89회차: 관찰 증상 → 가장 적은 질환 조합(최소 설명) + 소견 → 역할 → 출처 탐색. 진단 아님, 동반 질환 검토용.
import { useMemo, useState } from 'react'
import { minimalExplanations, relationsOf, ROLE_KO, matchTag } from './explain89.js'
import { conceptOfFinding } from './symptomVocab.js'

const MAX_SHOW = 6

export default function ExplainPanel({ findings }) {
  const list = useMemo(() => [...findings], [findings])
  const r = useMemo(() => minimalExplanations(list), [list])
  const present = list.filter((f) => f.status === 'PRESENT')
  const notUsed = present.filter((f) => !r.findings_used.includes(f.label)).map((f) => f.label)
  const [open, setOpen] = useState(null)
  const [all, setAll] = useState(false)
  const rows = open ? relationsOf(open) : []
  const shown = all ? rows : rows.filter((x) => x.mm)
  if (!present.length) return null
  return (
    <div className="ex89" data-testid="explain89">
      <p className="ex89-lead">
        {r.k === 0 ? '설명 계산에 쓸 수 있는 증상이 없습니다.'
          : r.k === 1 ? `있는 증상 ${r.findings_used.length}개를 질환 하나로 설명할 수 있는 조합 ${r.covers.length}개`
            : r.k ? `질환 하나로는 모두 설명되지 않습니다. 가장 적은 조합은 질환 ${r.k}개 — 동반 질환을 검토하세요(조합 ${r.covers.length}개)`
              : '질환 3개 이하로 설명되지 않습니다.'}
      </p>
      {r.covers.length > 0 && (
        <ul className="ex89-covers" data-testid="explain89-covers">
          {r.covers.slice(0, MAX_SHOW).map((c) => (
            <li key={c.conditions.map((x) => x.name).join('+')}>
              {c.conditions.map((x, i) => (
                <span key={x.name}>{i > 0 && <b className="ex89-plus"> + </b>}
                  <strong>{x.ko}</strong>{x.mm && <em className="cs-tag cs-tag--engine"> {matchTag(x.mm, x.match)}</em>}
                  <span className="muted"> ({x.explains.join(', ')})</span></span>))}
            </li>))}
          {r.covers.length > MAX_SHOW && <li className="muted">그 밖 {r.covers.length - MAX_SHOW}개 조합</li>}
        </ul>)}
      {notUsed.length > 0 && <p className="muted">계산에 쓰지 않은 증상(질환 지식에 해당 증상 항목 없음): {notUsed.join(', ')}</p>}
      <p className="ex89-src">근거: DDXPlus 질환 정의의 증상 목록(나타날 수 있음). 위험 요인·없음·불확실은 설명 대상이 아닙니다. 확률이 아니며 진단이 아닙니다.</p>
      <div className="ex89-explore" role="group" aria-label="소견별 관계 보기">
        {present.map((f) => {
          const cid = conceptOfFinding(f)
          if (!cid) return null
          return <button key={f.id} type="button" className="pa-chip" aria-pressed={open === cid} onClick={() => { setOpen(open === cid ? null : cid); setAll(false) }}>{f.label}</button>
        })}
      </div>
      {open && (
        <table className="ex89-rel" data-testid="explain89-rel">
          <thead><tr><th>질환</th><th>역할</th><th>출처</th></tr></thead>
          <tbody>{shown.map((x) => (
            <tr key={`${x.disease}|${x.role}|${x.source}`}><td>{x.disease}{x.mm && <em className="cs-tag cs-tag--engine"> {matchTag(x.mm, x.match)}</em>}</td><td>{ROLE_KO[x.role] || x.role}</td><td>{x.source}</td></tr>))}
          </tbody>
        </table>)}
      {open && rows.length > shown.length && <button type="button" className="cs-btn cs-btn--quiet" onClick={() => setAll(true)}>다른 질환 {rows.length - shown.length}개 더 보기</button>}
    </div>
  )
}
