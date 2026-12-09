"""REPORT.md 생성 — 숫자는 outputs/coverage89.json · outputs/combo89/score_combo89.json 에서 읽는다(손으로 쓰지 않음)."""
import json
from pathlib import Path

HERE = Path(__file__).resolve().parents[1]
cov = json.loads((HERE / "outputs/coverage89.json").read_text(encoding="utf-8"))
sc = json.loads((HERE / "outputs/combo89/score_combo89.json").read_text(encoding="utf-8"))
tab = (HERE / "outputs/combo89/tables_combo89.md").read_text(encoding="utf-8").split("\n", 2)[2]
f, i, e, c, r = cov["friend_app_names"], cov["interpreter_findings"], cov["engine_observations"], cov["concepts"], cov["relations"]
d = cov["ddxplus_evidences"]
s = lambda k: sc[k]
pt_v, pa_v, pt_f, pa_f = s("PAIR_TARGET|vocab"), s("PAIR_ANY|vocab"), s("PAIR_TARGET|full"), s("PAIR_ANY|full")
pt_c = s("PAIR_TARGET|common")
L = f"""# 89회차 — 증상 어휘 통합 · 역할형 증상 관계 · 복합질환 최소 설명 (2026-12-10)

> `tools/make_report89.py` 가 결과 파일에서 생성. 연구용 — 임상 성능 아님. 자료는 합성(DDXPlus validate, 개발 자료 — 공식 test 봉인 유지).
> 기여 대상(연구 규칙 §2): 1번 판단 검증 — 기존·주 질환에 가려진 추가 질환 발견(동반 질환 검토).

## 1. 증상 어휘 통합(한 코드 체계) — `knowledge/symptom_concepts89.yaml` → `outputs/vocab89.json`

| 어휘 | 전체 | 개념 연결 | 비고 |
|---|---|---|---|
| 팀원 환자 앱 이름(friendSymptoms) | {f['total']} | {f['mapped']} | 그중 판단 엔진 관찰 코드로 들어가는 이름 {f['to_engine_code']} |
| DDXPlus 증거(증상) | {d['symptom']} | {d['symptom_mapped']} | 연결 안 된 {len(d['symptom_attribute_unmapped'])}개 = 통증 위치·양상·발진 색 같은 속성 질문 |
| DDXPlus 증거(선행요인) | {d['antecedent']} | {d['antecedent_curated'] + d['antecedent_auto']} | 수작업 의미 연결 {d['antecedent_curated']}, 나머지 {d['antecedent_auto']}개는 이름 그대로 위험 요인 개념(엔진 미반영) |
| 발화 해석기 FINDINGS | {i['total']} | {i['linked']} | 연결 안 된 {len(i['unlinked'])}개 = 검사·영상·의사 판단 소견(환자 자기보고 아님) |
| 판단 엔진 관찰 코드 | {e['total']} | {e['linked']} | {', '.join(e['linked_codes'])} |

- 증상 개념 {c['symptom']}개 중 HPO 코드 연결 {c['with_hpo']}개(이름·정확 동의어 일치). 엔진 코드가 붙은 개념 {c['with_engine']}개 — 의미가 같은 것만 연결(추정 연결 없음).
- 88회차 결함 수정: '숨이 참'(문진 DDXPlus 이름) → SX:DYSPNEA → MM:CC_DYSPNEA. 상담 화면 `previsitFindings` 가 이름 정확 일치 대신 통합 어휘로 해석, 같은 소견의 다른 이름은 한 줄로 묶음.
- 상위 개념 함의는 '있음'일 때만(예: '조금만 움직여도 숨이 참' → 호흡곤란). 없음은 전파하지 않음.
- 알려진 불일치(그대로 둠): 발화 해석기는 '가슴이 답답'을 흉통 패턴에 포함, 상담 화면은 '가슴 답답함'을 엔진 미반영.
- 실제 브라우저 확인(8781): 환자 앱 웹판에서 '야간 호흡곤란·두근거림·체중 감소' 기록 → 진료 전 기록 보내기 → 의사 화면 → 진료 시작 시 엔진 요청 관찰 = MM:HX_COPD_DIAGNOSED·MM:WEIGHT_LOSS·MM:CC_DYSPNEA(수정 전 이름 표에는 세 이름 모두 없음 → 엔진 입력 0개였을 것).

## 2. 역할형 증상 관계 — `outputs/relations89.json`

| 출처:역할 | 관계 수 |
|---|---|
""" + "\n".join(f"| {k} | {v} |" for k, v in r["by_source_role"].items()) + f"""

- 역할: 나타날 수 있음(MAY_PRESENT) · 위험 요인(RISK_FACTOR) · 진단 기준 안의 관찰(CRITERION_FINDING, 기존 판단 지식에서만). DDXPlus·HPO 관계는 진단 기준에 넣지 않음. 확률·가중치 없음.
- DDXPlus 49질환 중 판단 엔진 10질환과 대응 7개(같음 5 · 한 형태 1(급성 폐부종→심부전) · 넓음 1(빈혈→철결핍성 빈혈)). 외부 관계 없는 엔진 질환: {', '.join(cov['mm_diseases_without_external_relation'])}.
- HPO: 주석이 희귀질환 중심 — 10질환 중 2개(제2형 당뇨병·폐암 감수성)만 주석이 있고 내용이 검사·병리 소견이라 증상 관계 0건(사용한 주석 행 {r['hpo_annotation_rows_used']}). HPO 는 증상 코드 체계로만 씀.

## 3. 복합질환 최소 설명(가장 적은 질환 조합, 정확 계산) — 평가

방법: 관찰 증상 전부를 덮는 가장 작은 DDXPlus 질환 집합을 크기 1부터 전수(최소 피복 전부 나열). 선행 이론: Reggia 파시모니 피복 이론(새 알고리즘 아님).
비교: 같은 지식의 단일 질환 순위(설명 증상 수) · 제품 감별 모델(MODEL_k10) · BASE-11 복합질환 검토(F). 사례: 서로 다른 두 질환 환자 증거 합집합(정답 = 두 질환).

**결과 그대로**
- 같은 후보 개수(사례마다 최소 설명 합집합 크기만큼 모델 상위 허용): 통합 어휘 입력에서 최소 설명 {pt_v['cover_union_has_both_pct']}%(엔진 7질환 쌍)·{pa_v['cover_union_has_both_pct']}%(49질환 쌍) vs 제품 모델 {pt_v['model_at_cover_budget_pct']}%·{pa_v['model_at_cover_budget_pct']}%. 전체 증거 입력에서는 {pt_f['cover_union_has_both_pct']}% vs {pt_f['model_at_cover_budget_pct']}%(7질환 쌍), {pa_f['cover_union_has_both_pct']}% vs {pa_f['model_at_cover_budget_pct']}%(49질환 쌍).
- 엄격 기준(최소 설명이 하나뿐이고 정답 쌍)은 {pt_v['cover_pair_unique_pct']}%(통합 어휘, 7질환 쌍) — 제품 모델 상위 2 둘 다 {pt_v['model_top2_both_pct']}% 보다 낮음. **정답 쌍 하나를 집어내는 데는 못 이김.** 최소 설명은 보통 여러 개(중앙 {pt_v['n_covers_median']}) — 후보 묶음을 좁히는 용도.
- 판단 엔진 관찰 코드 12개만 쓰면(common) 관찰 증상 중앙 {pt_c['n_obs_median']}개로 모든 방법이 무너짐(최소 설명 합집합 {pt_c['cover_union_has_both_pct']}%, 모델 상위 u {pt_c['model_at_cover_budget_pct']}%). 통합 어휘 입력은 중앙 {pt_v['n_obs_median']}개 — 어휘 통합이 이 계산의 전제.
- BASE-11 복합질환 검토(F, common 입력)는 정답 두 질환 모두 후보 {s('PAIR_TARGET|common').get('b11f_has_all_truth_pct')}%. 과제가 다름(기존 확진 질환에 가려진 새 질환 단계 판정) — 이번 혼합 사례에는 기존 질환 기록이 없어 불리한 조건.
- 단일 질환 사례 오경고 0%(모든 입력) — **순환**: DDXPlus 환자는 그 질환 정의의 증상으로만 생성되므로 단일 질환으로 항상 덮임. 실제 환자 오경고율은 측정 안 됨.

**한계(주장 금지)**: 최소 설명은 DDXPlus 생성기와 같은 질환 지식을 사용 → 합성 자료 위 결과는 상한 확인이며 모델보다 낫다는 근거가 아님. 실제 환자 자료로 측정 안 함. 흉통은 DDXPlus 에서 '통증 위치' 속성이라 증상 관계에 직접 없음(최소 설명 계산에서 빠짐 — 화면에 표시).

{tab}
"""
(HERE / "REPORT.md").write_text(L, encoding="utf-8")
print("REPORT.md", len(L))
