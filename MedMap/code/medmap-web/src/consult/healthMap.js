// 89회차 3번: 내 건강 지도(환자별 그래프). 내 증상·검사 → 의사가 확정한 진단 → 의사가 승인한 관리 지침.
// 연결은 '지식상 관련'만 표시한다(원인이라는 뜻 아님): 진단 기준 안의 관찰(판단 지식, 지침 인용) · 이 병에서 나타날 수 있음(DDXPlus) · 이 병을 가르는 검사(catalog).
// 확정 진단만 넣는다(의심·검사 중인 병은 지도에 넣지 않음). 의사 승인 기록(buildPatientRecord)에 담겨 환자 앱으로 간다.
import { relationsOf } from './explain89.js'
import { conceptOfFinding } from './symptomVocab.js'
import { TESTS } from './catalog.js'

// 상담 화면 진단 이름(lexicon DIAGNOSES) → 판단 엔진 질환 코드
export const DX_MM = {
  '폐색전증': 'MM:PE', 'COPD 급성 악화': 'MM:COPD_EXACERBATION', '지역사회 획득 폐렴': 'MM:PNEUMONIA',
  '심부전': 'MM:HEART_FAILURE', '급성 심근경색': 'MM:MYOCARDIAL_INFARCTION', '폐암': 'MM:LUNG_CANCER', COPD: 'MM:COPD',
}

export const LINK_KO = {
  CRITERION: '진단 기준에 들어가는 증상이에요(진료 지침)',
  MAY_PRESENT: '이 병에서 나타날 수 있는 증상이에요',
  TEST: '이 병인지 가르는 검사예요',
}

// findings: 상담 소견(Map 값), tests: [{key, title, result(쉬운 말)}], confirmed: [{name, plain}], guidelines: 승인된 지침(carePlanOf().guidelines)
export function buildHealthMap({ findings, tests, confirmed, guidelines }) {
  const present = findings.filter((f) => f.status === 'PRESENT' && !f.history)
  const linkedSyms = new Set()
  const diseases = confirmed.map((c) => {
    const mm = DX_MM[c.name] || null
    const symptoms = []
    for (const f of present) {
      const cid = conceptOfFinding(f)
      if (!cid || !mm) continue
      const rs = relationsOf(cid).filter((x) => x.mm === mm && x.match !== 'BROADER')
      const link = rs.some((x) => x.role === 'CRITERION_FINDING') ? 'CRITERION' : rs.some((x) => x.role === 'MAY_PRESENT') ? 'MAY_PRESENT' : null
      if (!link) continue
      const name = f.symptom || f.label
      symptoms.push({ name, link, link_ko: LINK_KO[link], source: link === 'CRITERION' ? '판단 지식(진료 지침 인용)' : 'DDXPlus 질환 정의' })
      linkedSyms.add(name)
    }
    const tx = tests.filter((t) => t.result && (TESTS[t.key]?.distinguishes || []).includes(c.name))
      .map((t) => ({ title: t.title, result: t.result, link: 'TEST', link_ko: LINK_KO.TEST }))
    const guides = (guidelines || []).filter((g) => g.related === c.name).map((g) => ({ id: g.id, type: g.type, plain: g.plain }))
    return { name: c.name, plain: c.plain || null, mm, symptoms, tests: tx, guidelines: guides }
  })
  const others = present.map((f) => f.symptom || f.label).filter((n) => !linkedSyms.has(n))
  return {
    note: '선은 의학 지식에서 서로 관련이 있다는 뜻이에요. 그 증상이 이 병 때문이라는 뜻은 아니에요. 진단은 의사가 정했어요.',
    diseases,
    other_symptoms: [...new Set(others)],
  }
}
