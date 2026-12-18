"""마켓컬리 상품 후기 수집 모듈.

컬리 웹페이지가 내부적으로 호출하는 공개 후기 API(v4)를 사용합니다.
한 번에 최대 50건씩, nextCursor.after 값으로 다음 페이지를 이어 받습니다.
"""
from __future__ import annotations

import re
import time
from typing import Callable, Optional

import pandas as pd
import requests

API_URL = "https://api.kurly.com/product-review/v4/contents-products/{pid}/reviews"
PAGE_SIZE = 50  # API가 허용하는 최대값 (100은 오류)
HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
        "(KHTML, like Gecko) Chrome/120.0 Safari/537.36"
    ),
    "Accept": "application/json",
    "Referer": "https://www.kurly.com/",
}


def extract_product_id(url_or_id: str) -> str:
    """'https://www.kurly.com/goods/5048681' 또는 '5048681' 에서 상품번호 추출."""
    text = url_or_id.strip()
    m = re.search(r"/goods/(\d+)", text)
    if m:
        return m.group(1)
    if text.isdigit():
        return text
    raise ValueError(f"상품 URL에서 상품번호를 찾을 수 없습니다: {url_or_id}")


def fetch_reviews(
    url_or_id: str,
    limit: int = 300,
    sort_type: str = "RECENTLY",
    progress: Optional[Callable[[int, int], None]] = None,
    delay: float = 0.3,
) -> pd.DataFrame:
    """후기를 limit 건까지 수집해 DataFrame으로 반환.

    sort_type: RECENTLY(최신순) | RECOMMEND(추천순)
    progress : (수집건수, 목표건수) 를 받는 콜백
    """
    pid = extract_product_id(url_or_id)
    url = API_URL.format(pid=pid)
    rows: list[dict] = []
    after: Optional[str] = None

    with requests.Session() as s:
        s.headers.update(HEADERS)
        while len(rows) < limit:
            params = {
                "sortType": sort_type,
                "size": min(PAGE_SIZE, limit - len(rows)),
                "onlyImage": "false",
            }
            if after:
                params["after"] = after
            resp = s.get(url, params=params, timeout=10)
            resp.raise_for_status()
            payload = resp.json()
            data = payload.get("data") or {}
            reviews = data.get("reviews") or []
            if not reviews:
                break

            for r in reviews:
                rows.append(
                    {
                        "no": r.get("no"),
                        "작성일": r.get("registeredAt"),
                        "작성자": r.get("ownerName"),
                        "등급": r.get("ownerGrade"),
                        "유형": r.get("type"),
                        "좋아요": r.get("likeCount", 0),
                        "이미지수": len(r.get("images") or []),
                        "상품명": r.get("dealProductName"),
                        "내용": (r.get("contents") or "").strip(),
                    }
                )
            if progress:
                progress(min(len(rows), limit), limit)

            after = (data.get("nextCursor") or {}).get("after")
            if not after:
                break
            time.sleep(delay)  # 서버 부담을 줄이기 위한 간격

    df = pd.DataFrame(rows[:limit])
    if not df.empty:
        df["작성일"] = pd.to_datetime(df["작성일"], errors="coerce")
        df = df.drop_duplicates(subset="no").reset_index(drop=True)
    return df


if __name__ == "__main__":
    d = fetch_reviews("https://www.kurly.com/goods/5048681", limit=60,
                      progress=lambda n, t: print(f"{n}/{t}"))
    print(d.head())
