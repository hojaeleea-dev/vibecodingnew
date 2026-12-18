"""판다스 기반 후기 감성 분석 모듈.

컬리 후기에는 별점이 없으므로, 식품 후기에 맞춘 한국어 감성 사전으로
긍정/부정 표현을 세어 점수를 매깁니다. (외부 형태소 분석기 불필요)
  점수 = 긍정 표현 수 - 부정 표현 수
  점수 > 0 → 긍정, 점수 < 0 → 부정, 0 → 중립
"""
from __future__ import annotations

import re
from collections import Counter

import pandas as pd

# 긍정 표현 (정규식) : 가중치
POSITIVE = {
    r"맛있|맛잇|맛나|존맛|꿀맛|JMT": 2,
    r"최고|대박|짱|굿|good|훌륭": 2,
    r"강추|추천": 2,
    r"재구매|재주문|또\s?시킬|또\s?살|쟁여|쟁임": 2,
    r"만족": 1.5,
    r"좋아|좋았|좋네|좋습|좋은|좋고|좋다|괜찮|잘\s?먹": 1,
    r"사랑|감동|인생|최애|원탑|1등": 1.5,
    r"자주\s?(?:사|구입|구매|주문|먹)|늘\s?쟁|항상\s?(?:사|구입|구매)": 1.5,
    r"고소|바삭|쫄깃|촉촉|부드럽|풍미|달달|달콤": 1,
    r"간편|편리|편해|편한|편하게|든든|가성비|저렴|깔끔": 1,
    r"신선|푸짐|넉넉|두툼|알차|필수템|딱\s?좋": 1,
    r"[ㅎㅋ]{2,}|😍|👍|❤|♥": 0.5,
}

# 부정 표현 (정규식) : 가중치
NEGATIVE = {
    r"맛없|맛이\s?없|노맛": 3,
    r"(?<!맛)별로|그닥|그다지|그저\s?그|그냥\s?그렇|애매": 2,
    r"평범|덜\s?달면|너무\s?달|좀\s?달아|달아요": 1,
    r"실망|최악|비추|후회|아깝|돈\s?아까": 3,
    r"아쉽|아쉬[웠워운]": 1.5,
    r"비싸|비쌈|가격이\s?좀": 1,
    r"(?<!진)짜[요다네]|너무\s?짜|짜서\s?(?:별로|못)": 1.5,
    r"느끼|느끼해|눅눅|딱딱|질기|퍽퍽|싱거|밍밍|비려|비린": 1.5,
    r"냄새|꼬랑내|탔어|타버|덜\s?익|안\s?익": 1,
    r"작아|작네|적어|적네|부족|빈약|너무\s?얇": 1,
    r"불만|환불|교환|파손|곰팡|녹아\s?있|해동되어|해동돼": 2,
    r"안\s?좋|안좋|않좋|별루|다시는|재구매\s?(?:는|은)?\s?안|안\s?살|안\s?시킬": 2.5,
    r"[ㅠㅜ]{2,}|😢|😭": 0.5,
}

# "좋지 않", "맛있지 않" 처럼 긍정어 뒤 부정 → 부정으로 처리
NEGATED_POSITIVE = re.compile(r"(?:좋|맛있|만족스럽|괜찮)지\s?(?:않|못|는\s?않)")

# 긴 체험단식 후기에 들어가는 항목 제목은 감성과 무관하므로 제거
TEMPLATE_HEADERS = re.compile(r"[✔✓·•\-]?\s*(?:좋았던\s?점|아쉬웠던\s?점|아쉬운\s?점|좋은\s?점)\s*[:：]?")

_POS = [(re.compile(p, re.I), w) for p, w in POSITIVE.items()]
_NEG = [(re.compile(p, re.I), w) for p, w in NEGATIVE.items()]

LABELS = ["긍정", "부정", "중립"]


def score_text(text: str) -> tuple[float, float, list[str], list[str]]:
    """(긍정점수, 부정점수, 긍정단어, 부정단어)"""
    t = TEMPLATE_HEADERS.sub(" ", text or "")
    pos_words, neg_words = [], []
    pos = neg = 0.0

    negated = NEGATED_POSITIVE.findall(t)
    if negated:
        neg += 2.5 * len(negated)
        neg_words += negated
        t = NEGATED_POSITIVE.sub(" ", t)

    for rx, w in _POS:
        found = rx.findall(t)
        if found:
            pos += w * len(found)
            pos_words += found
    for rx, w in _NEG:
        found = rx.findall(t)
        if found:
            neg += w * len(found)
            neg_words += found
    return pos, neg, pos_words, neg_words


def analyze(df: pd.DataFrame) -> pd.DataFrame:
    """후기 DataFrame에 긍정점수/부정점수/감성점수/감성 열을 추가."""
    out = df.copy()
    scored = out["내용"].apply(score_text)
    out["긍정점수"] = scored.str[0]
    out["부정점수"] = scored.str[1]
    out["긍정어"] = scored.str[2].apply(lambda w: ", ".join(dict.fromkeys(w)))
    out["부정어"] = scored.str[3].apply(lambda w: ", ".join(dict.fromkeys(w)))
    out["감성점수"] = out["긍정점수"] - out["부정점수"]
    out["감성"] = pd.cut(
        out["감성점수"],
        bins=[-float("inf"), -0.01, 0.01, float("inf")],
        labels=["부정", "중립", "긍정"],
    ).astype(str)
    out["글자수"] = out["내용"].str.len()
    return out


def summary(df: pd.DataFrame) -> dict:
    """GUI 표시에 쓸 요약 통계."""
    counts = df["감성"].value_counts().reindex(LABELS, fill_value=0)
    ratio = (counts / max(len(df), 1) * 100).round(1)
    by_label = (
        df.groupby("감성")
        .agg(건수=("no", "count"), 평균글자수=("글자수", "mean"),
             평균좋아요=("좋아요", "mean"), 평균점수=("감성점수", "mean"))
        .reindex(LABELS)
        .fillna(0)
        .round(1)
    )

    def top_words(col: str, n: int = 8) -> list[tuple[str, int]]:
        c = Counter()
        for s in df[col]:
            c.update(w.strip() for w in s.split(",") if w.strip())
        return c.most_common(n)

    return {
        "total": len(df),
        "counts": counts,
        "ratio": ratio,
        "by_label": by_label,
        "top_pos": top_words("긍정어"),
        "top_neg": top_words("부정어"),
        "period": (df["작성일"].min(), df["작성일"].max()),
    }
