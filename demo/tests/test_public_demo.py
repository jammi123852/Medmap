"""공개 데모 종단 시험: 발화 → 지침 기준 판정 → 안전 항목. 기대값은 지침 규칙(ESC PE 2019·ESC HF 2021)에서 직접 나온 것."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from medmap_demo.speech import public_demo87 as D  # noqa: E402


def test_pe_criteria_met_with_ctpa_and_probability():
    r = D.run("CT angio에서 분절 폐동맥에 filling defect 보이고 임상 확률 중간이라 폐색전증 진단합니다")
    assert r["status"] == "OK" and r["review"]["criteria"]["state"] == "MET"


def test_pe_suspected_is_undetermined_and_lists_missing():
    r = D.run("흉통이랑 호흡곤란 있고 디다이머 양성이라 폐색전증 의심합니다")
    c = r["review"]["criteria"]
    assert c["state"] == "UNDETERMINED" and c["satisfied_or_missing_paths"]
    assert any(d["candidate"] == "MM:MYOCARDIAL_INFARCTION" for d in r["review"]["differential"])


def test_safety_high_probability_negative_ddimer():
    r = D.run("임상 확률 높은데 디다이머 음성이라 폐색전증 배제하려고 합니다")
    assert r["understood"]["judgments"][0][1] == "배제"
    assert r["review"]["safety"], "ESC III A: 높은 임상 확률에서 D-dimer 음성으로 배제하지 않음 경고가 나와야 함"


def test_acute_hf_criteria_met():
    r = D.run("NT-proBNP 3500 pg/mL, EF 35%, 기좌호흡 있어서 급성 심부전 생각합니다")
    assert r["review"]["criteria"]["state"] == "MET"


def test_no_judgment():
    assert D.run("기침하고 열이 나요")["status"] == "NO_JUDGMENT_IN_UTTERANCE"


def test_speed_under_one_second():
    D.run("흉통 있고 폐색전증 의심")   # 예열
    r = D.run("기좌호흡이랑 야간 호흡곤란 있고 BNP 850으로 심부전 생각합니다")
    assert r["ms"] < 1000
