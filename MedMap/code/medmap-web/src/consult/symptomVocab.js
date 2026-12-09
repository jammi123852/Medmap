// 89회차 통합 증상 어휘: 환자 앱 이름(팀원 앱 105·문진 DDXPlus 한국어 이름·웹 환자 앱) → 한 개념(SX:/RF:) → 엔진 관찰 코드.
// 생성물 generated/symptom_vocab89.json(연구 exp/jv89_20261210/tools/build_vocab89.py)을 읽는다. 엔진 코드는 의미가 같은 것만 연결돼 있다.
// 우선순위: 상담 화면 대응표(lexicon.js TIMELINE_SYMPTOMS, 상태 규칙 absentWhen 등 포함) → 통합 어휘. 대응표를 지우거나 바꾸지 않는다.
import vocab from '../generated/symptom_vocab89.json'
import { TIMELINE_SYMPTOMS } from './lexicon.js'

const norm = (s) => String(s || '').replace(/\s+/g, '').toLowerCase()

// 통합 개념 → 기존 상담 화면 소견 id(같은 소견이 발화·사전 입력에서 한 줄로 합쳐지도록)
const LEGACY_ID = {
  'SX:DYSPNEA': 'dyspnea', 'SX:CHEST_PAIN': 'chest_pain', 'SX:PLEURITIC_PAIN': 'pleuritic', 'SX:COUGH': 'cough',
  'SX:HEMOPTYSIS': 'hemoptysis', 'SX:SPUTUM_INCREASE': 'sputum_increase', 'SX:SYNCOPE': 'syncope', 'SX:PRESYNCOPE': 'syncope',
  'SX:LEG_SWELLING': 'leg_swelling', 'SX:CHEST_TIGHTNESS': 'chest_tightness', 'SX:FEVER': 'fever',
  'RF:VTE_HISTORY': 'hx_vte',
}

export const conceptIdOf = (name) => vocab.alias[norm(name)] || null
export const concept = (cid) => (cid ? vocab.concepts[cid] || null : null)

function metaOfConcept(cid) {
  const c = concept(cid)
  if (!c) return null
  return { id: LEGACY_ID[cid] || cid.toLowerCase().replace(':', '_'), label: c.ko, engine: c.engine || null, concept: cid, implies: c.implies || [] }
}

// 환자 앱 증상 이름 → 소견 메타({id, label, engine, ...}). 모르는 이름 = null(화면 '증상 경과'에는 원문 그대로 남는다).
export function symptomMeta(name) {
  const t = TIMELINE_SYMPTOMS[name]
  const cid = conceptIdOf(name)
  if (t) return { ...t, concept: cid, implies: concept(cid)?.implies || [] }
  return metaOfConcept(cid)
}

export const impliedMeta = (cid) => metaOfConcept(cid)

// 상담 화면 소견(발화 추출 id 포함) → 통합 개념. 사전 입력 소견은 concept 가 이미 붙어 있다.
const BY_LEGACY = Object.fromEntries(Object.entries(LEGACY_ID).filter(([k]) => k !== 'SX:PRESYNCOPE').map(([k, v]) => [v, k]))
export const conceptOfFinding = (f) => f.concept || BY_LEGACY[f.id] || (vocab.concepts[f.id] ? f.id : null)
export const VOCAB_SOURCES = vocab.sources
