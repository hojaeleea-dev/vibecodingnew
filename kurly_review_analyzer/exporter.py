"""분석 결과를 서식이 적용된 엑셀(.xlsx) 파일로 저장.

시트 구성
  1. 감성 요약 : 건수/비율 표 + 엑셀 파이차트
  2. 후기 데이터 : 전체 후기 (감성별 행 색상, 필터, 틀 고정)
  3. 키워드     : 자주 나온 긍정/부정 표현
"""
from __future__ import annotations

import pandas as pd
from openpyxl.chart import PieChart, Reference
from openpyxl.chart.label import DataLabelList
from openpyxl.chart.series import DataPoint
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

from analyzer import LABELS

HEX = {"긍정": "4F8CFF", "부정": "FF5C7A", "중립": "9AA3B5"}
ROW_FILL = {"긍정": "EAF1FF", "부정": "FFECEF", "중립": "F2F4F8"}
HEADER_FILL = PatternFill("solid", fgColor="1E2A4A")
HEADER_FONT = Font(bold=True, color="FFFFFF")
THIN = Side(style="thin", color="D0D5E0")
BORDER = Border(left=THIN, right=THIN, top=THIN, bottom=THIN)

EXPORT_COLUMNS = ["감성", "감성점수", "긍정점수", "부정점수", "작성일", "작성자",
                  "등급", "유형", "좋아요", "이미지수", "글자수", "긍정어", "부정어", "내용"]


def _style_header(ws, row: int, ncols: int, col0: int = 1):
    for c in range(col0, col0 + ncols):
        cell = ws.cell(row=row, column=c)
        cell.fill = HEADER_FILL
        cell.font = HEADER_FONT
        cell.alignment = Alignment(horizontal="center", vertical="center")
        cell.border = BORDER


def save_excel(df: pd.DataFrame, s: dict, path: str, product: str = "") -> None:
    data = df[[c for c in EXPORT_COLUMNS if c in df.columns]].copy()

    summary_df = pd.DataFrame({
        "감성": LABELS,
        "건수": [int(s["counts"][k]) for k in LABELS],
        "비율(%)": [float(s["ratio"][k]) for k in LABELS],
        "평균 글자수": [float(s["by_label"].loc[k, "평균글자수"]) for k in LABELS],
        "평균 감성점수": [float(s["by_label"].loc[k, "평균점수"]) for k in LABELS],
    })
    n = max(len(s["top_pos"]), len(s["top_neg"]))
    pad = lambda lst: lst + [("", "")] * (n - len(lst))  # noqa: E731
    kw_df = pd.DataFrame({
        "긍정 표현": [w for w, _ in pad(s["top_pos"])],
        "긍정 횟수": [c for _, c in pad(s["top_pos"])],
        "부정 표현": [w for w, _ in pad(s["top_neg"])],
        "부정 횟수": [c for _, c in pad(s["top_neg"])],
    })

    with pd.ExcelWriter(path, engine="openpyxl") as xw:
        summary_df.to_excel(xw, sheet_name="감성 요약", index=False, startrow=3)
        data.to_excel(xw, sheet_name="후기 데이터", index=False)
        kw_df.to_excel(xw, sheet_name="키워드", index=False)
        wb = xw.book

        # ---- 감성 요약
        ws = wb["감성 요약"]
        ws["A1"] = "마켓컬리 후기 감성 분석"
        ws["A1"].font = Font(size=16, bold=True, color="1E2A4A")
        start, end = s["period"]
        ws["A2"] = f"{product}  |  후기 {s['total']}건  |  {start:%Y-%m-%d} ~ {end:%Y-%m-%d}"
        ws["A2"].font = Font(color="6B7280")
        _style_header(ws, 4, 5)
        for i, label in enumerate(LABELS, start=5):
            for c in range(1, 6):
                cell = ws.cell(row=i, column=c)
                cell.border = BORDER
                cell.fill = PatternFill("solid", fgColor=ROW_FILL[label])
                cell.alignment = Alignment(horizontal="center")
            ws.cell(row=i, column=1).font = Font(bold=True, color=HEX[label])
        for col, w in zip("ABCDE", [12, 10, 10, 13, 15]):
            ws.column_dimensions[col].width = w

        pie = PieChart()
        pie.title = "긍정 / 부정 비율"
        pie.add_data(Reference(ws, min_col=2, min_row=4, max_row=7), titles_from_data=True)
        pie.set_categories(Reference(ws, min_col=1, min_row=5, max_row=7))
        for idx, label in enumerate(LABELS):
            pt = DataPoint(idx=idx)
            pt.graphicalProperties.solidFill = HEX[label]
            pt.graphicalProperties.line.solidFill = "FFFFFF"
            pie.series[0].dPt.append(pt)
        pie.dataLabels = DataLabelList()
        pie.dataLabels.showPercent = True
        pie.dataLabels.showCatName = True
        pie.height, pie.width = 9, 12
        ws.add_chart(pie, "G2")

        # ---- 후기 데이터
        ws = wb["후기 데이터"]
        ncols = data.shape[1]
        _style_header(ws, 1, ncols)
        widths = {"감성": 8, "감성점수": 10, "긍정점수": 10, "부정점수": 10, "작성일": 18,
                  "작성자": 10, "등급": 8, "유형": 8, "좋아요": 8, "이미지수": 9,
                  "글자수": 8, "긍정어": 24, "부정어": 20, "내용": 90}
        for i, col in enumerate(data.columns, start=1):
            ws.column_dimensions[get_column_letter(i)].width = widths.get(col, 12)
        content_col = list(data.columns).index("내용") + 1
        date_col = list(data.columns).index("작성일") + 1
        for r, label in enumerate(data["감성"], start=2):
            fill = PatternFill("solid", fgColor=ROW_FILL.get(label, "FFFFFF"))
            for c in range(1, ncols + 1):
                cell = ws.cell(row=r, column=c)
                cell.fill = fill
                cell.border = BORDER
                cell.alignment = Alignment(vertical="top", wrap_text=(c == content_col))
            ws.cell(row=r, column=1).font = Font(bold=True, color=HEX.get(label, "000000"))
            ws.cell(row=r, column=date_col).number_format = "yyyy-mm-dd hh:mm"
        ws.freeze_panes = "B2"
        ws.auto_filter.ref = ws.dimensions

        # ---- 키워드
        ws = wb["키워드"]
        _style_header(ws, 1, 4)
        for col, w in zip("ABCD", [18, 10, 18, 10]):
            ws.column_dimensions[col].width = w
        for r in range(2, n + 2):
            ws.cell(row=r, column=1).font = Font(color=HEX["긍정"], bold=True)
            ws.cell(row=r, column=3).font = Font(color=HEX["부정"], bold=True)
