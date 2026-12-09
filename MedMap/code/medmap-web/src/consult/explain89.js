// 89회차: 관찰 증상을 가장 적은 질환 조합으로 설명(최소 피복, 정확 계산 — 크기 1부터 전수). 진단이 아니라 '동반 질환 검토' 표시용.
// 질환 지식 = DDXPlus 질환 정의의 증상 목록(역할 MAY_PRESENT, CC-BY 4.0). 위험 요인은 설명 대상이 아니다. 확률·가중치 없음.
// 입력 = 사전 입력·발화 소견 중 '있음'인 것(통합 어휘 개념 → DDXPlus 증거 코드). '없음'·'불확실'은 이 계산에 쓰지 않는다.
import vocab from '../generated/symptom_vocab89.json'
import rel from '../generated/symptom_relations89.json'
import { conceptOfFinding } from './symptomVocab.js'

const SYMPTOM_EV = new Set(Object.values(rel.conditions).flatMap((c) => c.symptoms))

// 소견 목록 → {evidence → [소견 이름]} (DDXPlus 질환 증상에 있는 증거만)
export function observedEvidence(findings) {
  const ev = new Map()
  for (const f of findings) {
    const cid = conceptOfFinding(f)
    if (f.status !== 'PRESENT' || !cid) continue
    for (const e of vocab.concepts[cid]?.ddx || []) {
      if (!SYMPTOM_EV.has(e)) continue
      if (!ev.has(e)) ev.set(e, [])
      if (!ev.get(e).includes(f.label)) ev.get(e).push(f.label)
    }
  }
  return ev
}

function* combos(arr, k, start = 0, acc = []) {
  if (acc.length === k) { yield acc; return }
  for (let i = start; i < arr.length; i++) yield* combos(arr, k, i + 1, [...acc, arr[i]])
}

// 최소 피복 전부(크기 ≤ maxK). 반환 {k, covers:[{conditions:[{name, ko, mm, explains:[소견]}]}], n_evidence}
export function minimalExplanations(findings, maxK = 3) {
  const ev = observedEvidence(findings)
  const obs = [...ev.keys()]
  if (!obs.length) return { k: 0, covers: [], n_evidence: 0, findings_used: [] }
  const rel1 = Object.entries(rel.conditions).map(([name, c]) => ({ name, c, hit: new Set(c.symptoms.filter((e) => ev.has(e))) })).filter((x) => x.hit.size)
  rel1.sort((a, b) => a.c.ko.localeCompare(b.c.ko, 'ko'))
  for (let k = 1; k <= maxK; k++) {
    const covers = []
    for (const cmb of combos(rel1, k)) {
      const u = new Set(cmb.flatMap((x) => [...x.hit]))
      if (obs.every((e) => u.has(e))) {
        covers.push({ conditions: cmb.map((x) => ({ name: x.name, ko: x.c.ko, mm: x.c.mm, match: x.c.match, explains: [...new Set([...x.hit].flatMap((e) => ev.get(e)))] })) })
      }
    }
    if (covers.length) return { k, covers, n_evidence: obs.length, findings_used: [...new Set([...ev.values()].flat())] }
  }
  return { k: null, covers: [], n_evidence: obs.length, findings_used: [...new Set([...ev.values()].flat())] }
}

// 소견 → 역할 → 출처(탐색 화면용). 판단 엔진 질환 대응이 있는 질환을 앞에.
export function relationsOf(concept) {
  return [...(rel.by_concept[concept] || [])].map(([disease, role, source, mm, match]) => ({ disease, role, source, mm, match }))
    .sort((a, b) => (!a.mm) - (!b.mm) || a.disease.localeCompare(b.disease, 'ko'))
}

// 판단 엔진 질환과의 대응 성격(같은 질환 / DDXPlus 쪽이 더 좁은 한 형태 / 더 넓음)
export const matchTag = (mm, match) => (!mm ? null : match === 'NARROWER' ? '판단 지식 질환의 한 형태' : match === 'BROADER' ? '판단 지식 질환을 포함하는 넓은 질환' : '판단 지식 있음')

export const ROLE_KO = { MAY_PRESENT: '나타날 수 있음', RISK_FACTOR: '위험 요인', CRITERION_FINDING: '진단 기준 안의 관찰' }
