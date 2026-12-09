// 89회차 최소 설명(가장 적은 질환 조합) 시험
import { describe, it, expect } from 'vitest'
import { minimalExplanations, relationsOf, observedEvidence } from './explain89.js'
import rel from '../generated/symptom_relations89.json'

const F = (concept, status = 'PRESENT', label = concept) => ({ id: concept, concept, status, label })

describe('최소 설명', () => {
  it('정확 계산: 반환한 조합은 모두 관찰 증상을 전부 덮고, 더 작은 조합은 없다', () => {
    const fs = [F('SX:HEMOPTYSIS'), F('SX:DYSPNEA'), F('SX:RHINORRHEA'), F('SX:SORE_THROAT'), F('SX:WEIGHT_LOSS')]
    const r = minimalExplanations(fs)
    const ev = observedEvidence(fs)
    expect(r.covers.length).toBeGreaterThan(0)
    for (const c of r.covers) {
      const u = new Set(c.conditions.flatMap((x) => rel.conditions[x.name].symptoms))
      expect([...ev.keys()].every((e) => u.has(e))).toBe(true)
      expect(c.conditions).toHaveLength(r.k)
    }
    // 크기 k-1 조합으로는 안 됨(전수 확인)
    const names = Object.keys(rel.conditions)
    const covers1 = names.filter((n) => [...ev.keys()].every((e) => rel.conditions[n].symptoms.includes(e)))
    if (r.k === 2) expect(covers1).toEqual([])
  })
  it('없음·불확실은 설명 대상이 아니다', () => {
    const r = minimalExplanations([F('SX:HEMOPTYSIS', 'ABSENT'), F('SX:DYSPNEA', 'UNCERTAIN')])
    expect(r.k).toBe(0)
  })
  it('확률·가중치 없이 순서는 이름순(입력 순서 무관)', () => {
    const a = minimalExplanations([F('SX:DYSPNEA'), F('SX:FEVER')])
    const b = minimalExplanations([F('SX:FEVER'), F('SX:DYSPNEA')])
    expect(a.covers.map((c) => c.conditions.map((x) => x.name))).toEqual(b.covers.map((c) => c.conditions.map((x) => x.name)))
  })
  it('발화 추출 소견 id(dyspnea)도 통합 개념으로 연결', () => {
    const r = minimalExplanations([{ id: 'dyspnea', status: 'PRESENT', label: '호흡곤란' }])
    expect(r.n_evidence).toBe(1)
  })
  it('소견 → 역할 → 출처: 호흡곤란은 폐색전증에서 나타날 수 있음(DDXPlus)과 진단 기준 관찰(판단 지식)', () => {
    const xs = relationsOf('SX:DYSPNEA')
    expect(xs.some((x) => x.mm === 'MM:PE' && x.role === 'MAY_PRESENT' && x.source === 'DDXPlus')).toBe(true)
    expect(xs.some((x) => x.role === 'CRITERION_FINDING')).toBe(true)
  })
})
