"""MedMap 공개 데모 실행기. 사용:
  python demo/run_demo.py                      # 예시 발화 5개
  python demo/run_demo.py "흉통 있고 디다이머 양성이라 폐색전증 의심합니다"
  python demo/run_demo.py --json "..."          # 결과 JSON
외부 다운로드·자격 자료·GPU 없이 동작(Python 3.10+, pyyaml, numpy)."""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from medmap_demo.speech import public_demo87 as D  # noqa: E402

EXAMPLES = [
    "흉통이랑 호흡곤란 있고 디다이머 양성이라 폐색전증 의심합니다",
    "CT angio에서 분절 폐동맥에 filling defect 보이고 임상 확률 중간이라 폐색전증 진단합니다",
    "임상 확률 높은데 디다이머 음성이라 폐색전증 배제하려고 합니다",
    "NT-proBNP 3500 pg/mL, EF 35%, 기좌호흡 있어서 급성 심부전 생각합니다",
    "기침 가래 심해지고 열 삼십팔 점 오 도, 흉부 X-ray에서 우하엽 침윤 보여서 폐렴으로 보고 치료하겠습니다",
]

if __name__ == "__main__":
    as_json = "--json" in sys.argv
    utts = [a for a in sys.argv[1:] if a != "--json"] or EXAMPLES
    for u in utts:
        r = D.run(u)
        print(json.dumps(r, ensure_ascii=False, indent=1) if as_json else D.render(r))
        print("-" * 60)
