"""마켓컬리 후기 감성 분석기 (PyQt6 + pandas + matplotlib)

실행:  python main.py
"""
from __future__ import annotations

import sys

import matplotlib
matplotlib.use("QtAgg")
import matplotlib.pyplot as plt
from matplotlib.backends.backend_qtagg import FigureCanvasQTAgg as FigureCanvas
from matplotlib.figure import Figure

import pandas as pd
from PyQt6.QtCore import QAbstractTableModel, QModelIndex, Qt, QThread, pyqtSignal
from PyQt6.QtGui import QColor, QFont
from PyQt6.QtWidgets import (
    QApplication, QButtonGroup, QComboBox, QFileDialog, QFrame,
    QGraphicsDropShadowEffect, QHBoxLayout, QHeaderView, QLabel, QLineEdit,
    QMainWindow, QMessageBox, QProgressBar, QPushButton, QSpinBox, QSplitter,
    QTableView, QTabWidget, QVBoxLayout, QWidget,
)

from analyzer import LABELS, analyze, summary
from collector import fetch_reviews
from exporter import save_excel

DEFAULT_URL = "https://www.kurly.com/goods/5048681"

# ---------------------------------------------------------------- 테마
BG = "#0E1223"
CARD = "#171C33"
CARD2 = "#1F2544"
LINE = "#2A3157"
TEXT = "#E7EAF6"
MUTED = "#8A93B8"
ACCENT1, ACCENT2 = "#8B5CF6", "#3B82F6"
COLORS = {"긍정": "#4F8CFF", "부정": "#FF5C7A", "중립": "#8A93B8"}
ROW_BG = {"긍정": QColor("#172548"), "부정": QColor("#341B2D"), "중립": QColor("#1C2138")}
ICONS = {"긍정": "😊", "부정": "😞", "중립": "😐"}

for font in ("Malgun Gothic", "AppleGothic", "NanumGothic"):
    if any(font == f.name for f in matplotlib.font_manager.fontManager.ttflist):
        plt.rcParams["font.family"] = font
        break
plt.rcParams.update({
    "axes.unicode_minus": False,
    "text.color": TEXT, "axes.labelcolor": MUTED,
    "xtick.color": MUTED, "ytick.color": MUTED, "axes.edgecolor": LINE,
})

STYLE = f"""
* {{ font-family: 'Malgun Gothic'; color: {TEXT}; }}
QMainWindow, #root {{ background: {BG}; }}
#header {{
    border-radius: 18px;
    background: qlineargradient(x1:0, y1:0, x2:1, y2:1,
        stop:0 #6D28D9, stop:0.55 #4F46E5, stop:1 #0EA5E9);
}}
#title {{ font-size: 24px; font-weight: 800; color: white; background: transparent; }}
#subtitle {{ font-size: 12px; color: rgba(255,255,255,0.8); background: transparent; }}
#card {{ background: {CARD}; border: 1px solid {LINE}; border-radius: 16px; }}
#card QLabel {{ background: transparent; }}
#sectionTitle {{ font-size: 14px; font-weight: 700; }}
#kpiValue {{ font-size: 28px; font-weight: 800; }}
#kpiLabel {{ font-size: 12px; color: {MUTED}; }}
#kpiSub {{ font-size: 12px; font-weight: 600; }}
#fieldLabel {{ color: {MUTED}; font-size: 12px; }}
#status {{ color: {MUTED}; font-size: 12px; background: transparent; }}

QLineEdit, QSpinBox, QComboBox {{
    background: {CARD2}; border: 1px solid {LINE}; border-radius: 10px;
    padding: 7px 10px; selection-background-color: {ACCENT1};
}}
QLineEdit:focus, QSpinBox:focus, QComboBox:focus {{ border: 1px solid {ACCENT1}; }}
QComboBox::drop-down {{ border: none; width: 22px; }}
QComboBox QAbstractItemView {{ background: {CARD2}; border: 1px solid {LINE};
    selection-background-color: {ACCENT1}; }}
QSpinBox::up-button, QSpinBox::down-button {{ width: 16px; border: none; }}

QPushButton {{
    background: {CARD2}; border: 1px solid {LINE}; border-radius: 10px;
    padding: 8px 16px; font-weight: 600;
}}
QPushButton:hover {{ border: 1px solid {ACCENT1}; background: #262D52; }}
QPushButton:disabled {{ color: #565E82; border-color: #22284A; }}
#primary {{
    border: none; color: white; font-size: 14px; font-weight: 800; padding: 9px 22px;
    background: qlineargradient(x1:0, y1:0, x2:1, y2:0, stop:0 {ACCENT1}, stop:1 {ACCENT2});
}}
#primary:hover {{ background: qlineargradient(x1:0, y1:0, x2:1, y2:0,
    stop:0 #A78BFA, stop:1 #60A5FA); }}
#primary:disabled {{ background: #34395C; color: #8088AE; }}
#excel {{ border: 1px solid #1F8A55; color: #4ADE80; }}
#excel:hover {{ background: #13361F; }}
#chip {{ border-radius: 14px; padding: 5px 14px; font-size: 12px; }}
#chip:checked {{ border: none; color: white;
    background: qlineargradient(x1:0, y1:0, x2:1, y2:0, stop:0 {ACCENT1}, stop:1 {ACCENT2}); }}

QProgressBar {{ background: {CARD2}; border: none; border-radius: 5px; height: 10px;
    text-align: center; font-size: 10px; color: transparent; }}
QProgressBar::chunk {{ border-radius: 5px;
    background: qlineargradient(x1:0, y1:0, x2:1, y2:0, stop:0 {ACCENT1}, stop:1 #22D3EE); }}

QTabWidget::pane {{ border: none; background: transparent; }}
QTabBar::tab {{ background: transparent; color: {MUTED}; padding: 8px 16px;
    margin-right: 4px; border-bottom: 2px solid transparent; font-weight: 600; }}
QTabBar::tab:selected {{ color: {TEXT}; border-bottom: 2px solid {ACCENT1}; }}
QTabBar::tab:hover {{ color: {TEXT}; }}

QTableView {{ background: {CARD}; border: none; gridline-color: {LINE};
    selection-background-color: #3B3F8F; selection-color: white; }}
QHeaderView::section {{ background: {CARD2}; color: {MUTED}; border: none;
    border-bottom: 1px solid {LINE}; padding: 7px; font-weight: 700; }}
QTableCornerButton::section {{ background: {CARD2}; border: none; }}
QScrollBar:vertical, QScrollBar:horizontal {{ background: transparent; width: 10px; height: 10px; }}
QScrollBar::handle {{ background: #343C6A; border-radius: 5px; min-height: 30px; min-width: 30px; }}
QScrollBar::handle:hover {{ background: {ACCENT1}; }}
QScrollBar::add-line, QScrollBar::sub-line, QScrollBar::add-page, QScrollBar::sub-page {{
    background: none; border: none; width: 0; height: 0; }}
QSplitter::handle {{ background: transparent; }}
QToolTip {{ background: {CARD2}; color: {TEXT}; border: 1px solid {LINE}; padding: 6px; }}
QMessageBox {{ background: {CARD}; }}
"""


def shadow(widget, blur=28, alpha=110):
    eff = QGraphicsDropShadowEffect(widget)
    eff.setBlurRadius(blur)
    eff.setOffset(0, 6)
    eff.setColor(QColor(0, 0, 0, alpha))
    widget.setGraphicsEffect(eff)
    return widget


def card(layout_cls=QVBoxLayout, margins=(16, 14, 16, 14)):
    f = QFrame()
    f.setObjectName("card")
    lay = layout_cls(f)
    lay.setContentsMargins(*margins)
    return shadow(f), lay


# ---------------------------------------------------------------- 수집 스레드
class Worker(QThread):
    progressed = pyqtSignal(int, int)
    finished_ok = pyqtSignal(object)
    failed = pyqtSignal(str)

    def __init__(self, url: str, limit: int, sort_type: str):
        super().__init__()
        self.url, self.limit, self.sort_type = url, limit, sort_type

    def run(self):
        try:
            raw = fetch_reviews(self.url, self.limit, self.sort_type,
                                progress=self.progressed.emit)
            if raw.empty:
                raise RuntimeError("수집된 후기가 없습니다.")
            self.finished_ok.emit(analyze(raw))
        except Exception as e:  # noqa: BLE001
            self.failed.emit(str(e))


# ---------------------------------------------------------------- 표 모델
class DataFrameModel(QAbstractTableModel):
    COLUMNS = ["감성", "감성점수", "작성일", "작성자", "좋아요", "내용", "긍정어", "부정어"]

    def __init__(self):
        super().__init__()
        self._df = pd.DataFrame(columns=self.COLUMNS)

    def set_df(self, df: pd.DataFrame):
        self.beginResetModel()
        self._df = df[self.COLUMNS].reset_index(drop=True)
        self.endResetModel()

    def rowCount(self, parent=QModelIndex()):
        return len(self._df)

    def columnCount(self, parent=QModelIndex()):
        return len(self.COLUMNS)

    def data(self, index, role=Qt.ItemDataRole.DisplayRole):
        if not index.isValid():
            return None
        val = self._df.iat[index.row(), index.column()]
        col = self.COLUMNS[index.column()]
        label = self._df.iat[index.row(), 0]
        if role == Qt.ItemDataRole.DisplayRole:
            if col == "감성":
                return f"{ICONS.get(label, '')} {label}"
            if col == "작성일" and pd.notna(val):
                return val.strftime("%Y-%m-%d")
            if col == "내용":
                return str(val).replace("\n", " ")
            if col == "감성점수":
                return f"{val:+.1f}"
            return str(val)
        if role == Qt.ItemDataRole.ToolTipRole and col == "내용":
            return str(val)
        if role == Qt.ItemDataRole.BackgroundRole:
            return ROW_BG.get(label)
        if role == Qt.ItemDataRole.ForegroundRole:
            if col in ("감성", "감성점수"):
                return QColor(COLORS.get(label, TEXT))
            if col == "긍정어":
                return QColor("#7FB0FF")
            if col == "부정어":
                return QColor("#FF8FA3")
        if role == Qt.ItemDataRole.FontRole and col in ("감성", "감성점수"):
            f = QFont("Malgun Gothic", 9)
            f.setBold(True)
            return f
        if role == Qt.ItemDataRole.TextAlignmentRole and col in ("감성", "감성점수", "작성일", "좋아요"):
            return Qt.AlignmentFlag.AlignCenter
        return None

    def headerData(self, section, orientation, role=Qt.ItemDataRole.DisplayRole):
        if role == Qt.ItemDataRole.DisplayRole and orientation == Qt.Orientation.Horizontal:
            return self.COLUMNS[section]
        return None


# ---------------------------------------------------------------- KPI 카드
class KpiCard(QFrame):
    def __init__(self, title: str, color: str, icon: str):
        super().__init__()
        self.setObjectName("card")
        self.setStyleSheet(f"#card {{ border-left: 4px solid {color}; }}")
        lay = QHBoxLayout(self)
        lay.setContentsMargins(18, 12, 18, 12)
        txt = QVBoxLayout()
        self.lbl = QLabel(title)
        self.lbl.setObjectName("kpiLabel")
        self.value = QLabel("—")
        self.value.setObjectName("kpiValue")
        self.value.setStyleSheet(f"color: {color};")
        self.sub = QLabel(" ")
        self.sub.setObjectName("kpiSub")
        self.sub.setStyleSheet(f"color: {color};")
        txt.addWidget(self.lbl)
        txt.addWidget(self.value)
        txt.addWidget(self.sub)
        ico = QLabel(icon)
        ico.setStyleSheet("font-size: 30px; background: transparent;")
        lay.addLayout(txt, 1)
        lay.addWidget(ico, 0, Qt.AlignmentFlag.AlignTop)
        shadow(self)

    def set(self, value: str, sub: str = " "):
        self.value.setText(value)
        self.sub.setText(sub)


# ---------------------------------------------------------------- 차트
class ChartCanvas(FigureCanvas):
    def __init__(self):
        self.fig = Figure(figsize=(5, 4), facecolor=CARD)
        super().__init__(self.fig)
        self.setStyleSheet("background: transparent;")

    def placeholder(self, text="분석을 시작하면 차트가 표시됩니다"):
        self.fig.clear()
        ax = self.fig.add_subplot(111)
        ax.set_facecolor(CARD)
        ax.text(0.5, 0.5, text, ha="center", va="center", fontsize=11, color=MUTED)
        ax.axis("off")
        self.draw()


# ---------------------------------------------------------------- 메인 창
class MainWindow(QMainWindow):
    def __init__(self):
        super().__init__()
        self.setWindowTitle("Review Insight · 마켓컬리 후기 감성 분석기")
        self.resize(1400, 900)
        self.df: pd.DataFrame | None = None
        self.stats: dict | None = None
        self.product = ""
        self.worker: Worker | None = None

        root = QWidget()
        root.setObjectName("root")
        main = QVBoxLayout(root)
        main.setContentsMargins(20, 18, 20, 14)
        main.setSpacing(14)
        self.setCentralWidget(root)

        main.addWidget(self._build_header())
        main.addWidget(self._build_controls())
        main.addLayout(self._build_kpis())

        body = QSplitter(Qt.Orientation.Horizontal)
        body.setHandleWidth(14)
        body.addWidget(self._build_charts())
        body.addWidget(self._build_table())
        body.setSizes([560, 820])
        main.addWidget(body, 1)

        self.status = QLabel("상품 URL을 확인하고 [분석 시작]을 누르세요.")
        self.status.setObjectName("status")
        main.addWidget(self.status)

        for c in (self.pie_canvas, self.trend_canvas, self.kw_canvas):
            c.placeholder()

    # ------------------------------------------------------------ 레이아웃
    def _build_header(self):
        h = QFrame()
        h.setObjectName("header")
        h.setFixedHeight(92)
        lay = QHBoxLayout(h)
        lay.setContentsMargins(26, 14, 26, 14)
        logo = QLabel("📊")
        logo.setStyleSheet("font-size: 40px; background: transparent;")
        txt = QVBoxLayout()
        t = QLabel("Review Insight")
        t.setObjectName("title")
        st = QLabel("마켓컬리 상품 후기를 수집하고 pandas로 긍정 · 부정 감성을 분석합니다")
        st.setObjectName("subtitle")
        txt.addWidget(t)
        txt.addWidget(st)
        lay.addWidget(logo)
        lay.addSpacing(10)
        lay.addLayout(txt, 1)
        self.product_lbl = QLabel("")
        self.product_lbl.setStyleSheet(
            "background: rgba(255,255,255,0.16); color: white; border-radius: 14px;"
            "padding: 6px 14px; font-weight: 700;")
        self.product_lbl.hide()
        lay.addWidget(self.product_lbl)
        return shadow(h, 36, 140)

    def _build_controls(self):
        box, lay = card(QVBoxLayout)
        row = QHBoxLayout()
        row.setSpacing(10)

        def field(label, w):
            v = QVBoxLayout()
            v.setSpacing(4)
            l = QLabel(label)
            l.setObjectName("fieldLabel")
            v.addWidget(l)
            v.addWidget(w)
            return v

        self.url_edit = QLineEdit(DEFAULT_URL)
        self.url_edit.setPlaceholderText("https://www.kurly.com/goods/상품번호")
        self.count_spin = QSpinBox()
        self.count_spin.setRange(10, 2000)
        self.count_spin.setSingleStep(50)
        self.count_spin.setValue(300)
        self.count_spin.setSuffix(" 건")
        self.count_spin.setMinimumWidth(110)
        self.sort_combo = QComboBox()
        self.sort_combo.addItem("최신순", "RECENTLY")
        self.sort_combo.addItem("추천순", "RECOMMEND")
        self.sort_combo.setMinimumWidth(100)

        self.run_btn = QPushButton("🚀  분석 시작")
        self.run_btn.setObjectName("primary")
        self.run_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        self.run_btn.clicked.connect(self.start)
        self.excel_btn = QPushButton("📗  엑셀 저장")
        self.excel_btn.setObjectName("excel")
        self.excel_btn.clicked.connect(self.save_excel)
        self.csv_btn = QPushButton("📄  CSV 저장")
        self.csv_btn.clicked.connect(self.save_csv)
        for b in (self.excel_btn, self.csv_btn):
            b.setEnabled(False)
            b.setCursor(Qt.CursorShape.PointingHandCursor)

        row.addLayout(field("상품 URL", self.url_edit), 1)
        row.addLayout(field("수집 건수", self.count_spin))
        row.addLayout(field("정렬", self.sort_combo))
        btns = QHBoxLayout()
        btns.setSpacing(8)
        btns.addWidget(self.run_btn)
        btns.addWidget(self.excel_btn)
        btns.addWidget(self.csv_btn)
        row.addLayout(btns)
        row.setAlignment(btns, Qt.AlignmentFlag.AlignBottom)
        lay.addLayout(row)

        self.progress = QProgressBar()
        self.progress.setFixedHeight(8)
        self.progress.setValue(0)
        lay.addSpacing(4)
        lay.addWidget(self.progress)
        return box

    def _build_kpis(self):
        row = QHBoxLayout()
        row.setSpacing(14)
        self.kpi_total = KpiCard("전체 후기", "#A78BFA", "💬")
        self.kpi = {k: KpiCard(f"{k} 후기", COLORS[k], ICONS[k]) for k in LABELS}
        row.addWidget(self.kpi_total)
        for k in LABELS:
            row.addWidget(self.kpi[k])
        return row

    def _build_charts(self):
        box, lay = card(QVBoxLayout, (14, 12, 14, 14))
        title = QLabel("📈  감성 분석 차트")
        title.setObjectName("sectionTitle")
        lay.addWidget(title)
        self.tabs = QTabWidget()
        self.pie_canvas = ChartCanvas()
        self.trend_canvas = ChartCanvas()
        self.kw_canvas = ChartCanvas()
        self.tabs.addTab(self.pie_canvas, "긍정 / 부정 비율")
        self.tabs.addTab(self.trend_canvas, "일자별 추이")
        self.tabs.addTab(self.kw_canvas, "주요 키워드")
        lay.addWidget(self.tabs, 1)
        return box

    def _build_table(self):
        box, lay = card(QVBoxLayout, (14, 12, 14, 14))
        head = QHBoxLayout()
        title = QLabel("📝  후기 목록")
        title.setObjectName("sectionTitle")
        head.addWidget(title)
        head.addStretch(1)
        self.chip_group = QButtonGroup(self)
        self.chip_group.setExclusive(True)
        for i, name in enumerate(["전체"] + LABELS):
            b = QPushButton(name if name == "전체" else f"{ICONS[name]} {name}")
            b.setObjectName("chip")
            b.setCheckable(True)
            b.setChecked(i == 0)
            b.setCursor(Qt.CursorShape.PointingHandCursor)
            b.setProperty("label", name)
            self.chip_group.addButton(b)
            head.addWidget(b)
        self.chip_group.buttonClicked.connect(self.apply_filter)
        lay.addLayout(head)

        self.search_edit = QLineEdit()
        self.search_edit.setPlaceholderText("🔍  후기 내용 검색…")
        self.search_edit.setClearButtonEnabled(True)
        self.search_edit.textChanged.connect(self.apply_filter)
        lay.addWidget(self.search_edit)

        self.model = DataFrameModel()
        self.table = QTableView()
        self.table.setModel(self.model)
        self.table.setShowGrid(False)
        self.table.verticalHeader().setVisible(False)
        self.table.verticalHeader().setDefaultSectionSize(34)
        self.table.setSelectionBehavior(QTableView.SelectionBehavior.SelectRows)
        self.table.setWordWrap(False)
        hdr = self.table.horizontalHeader()
        for i, w in enumerate([82, 74, 92, 70, 60, 420, 140, 110]):
            self.table.setColumnWidth(i, w)
        hdr.setStretchLastSection(True)
        hdr.setDefaultAlignment(Qt.AlignmentFlag.AlignCenter)
        lay.addWidget(self.table, 1)

        self.count_lbl = QLabel("")
        self.count_lbl.setObjectName("status")
        lay.addWidget(self.count_lbl)
        return box

    # ------------------------------------------------------------ 동작
    def start(self):
        self.run_btn.setEnabled(False)
        self.run_btn.setText("⏳  수집 중…")
        self.excel_btn.setEnabled(False)
        self.csv_btn.setEnabled(False)
        limit = self.count_spin.value()
        self.progress.setRange(0, limit)
        self.progress.setValue(0)
        self.status.setText("후기를 수집하는 중…")
        self.worker = Worker(self.url_edit.text(), limit, self.sort_combo.currentData())
        self.worker.progressed.connect(self.on_progress)
        self.worker.finished_ok.connect(self.on_done)
        self.worker.failed.connect(self.on_fail)
        self.worker.start()

    def on_progress(self, n: int, total: int):
        self.progress.setValue(n)
        self.status.setText(f"후기를 수집하는 중… {n} / {total}건")

    def _reset_button(self):
        self.run_btn.setEnabled(True)
        self.run_btn.setText("🚀  분석 시작")

    def on_done(self, df: pd.DataFrame):
        self.df = df
        self.stats = s = summary(df)
        self._reset_button()
        self.excel_btn.setEnabled(True)
        self.csv_btn.setEnabled(True)
        self.progress.setMaximum(len(df))
        self.progress.setValue(len(df))
        self.product = df["상품명"].dropna().iloc[0] if df["상품명"].notna().any() else ""
        self.product_lbl.setText(f"🛒  {self.product}")
        self.product_lbl.setVisible(bool(self.product))
        start, end = s["period"]
        self.status.setText(f"✅  분석 완료 · 후기 {len(df)}건 · {start:%Y-%m-%d} ~ {end:%Y-%m-%d}")

        self.kpi_total.set(f"{s['total']:,}", f"평균 {df['글자수'].mean():.0f}자")
        for k in LABELS:
            self.kpi[k].set(f"{int(s['counts'][k]):,}", f"{s['ratio'][k]}%")

        self.draw_pie(s)
        self.draw_trend(df)
        self.draw_keywords(s)
        self.apply_filter()

    def on_fail(self, msg: str):
        self._reset_button()
        self.status.setText("❌  오류가 발생했습니다.")
        QMessageBox.critical(self, "수집 실패", msg)

    def apply_filter(self, *_):
        if self.df is None:
            return
        view = self.df
        label = self.chip_group.checkedButton().property("label")
        if label != "전체":
            view = view[view["감성"] == label]
        kw = self.search_edit.text().strip()
        if kw:
            view = view[view["내용"].str.contains(kw, case=False, regex=False)]
        self.model.set_df(view)
        self.count_lbl.setText(f"표시 중: {len(view)} / {len(self.df)}건")

    def save_excel(self):
        if self.df is None:
            return
        path, _ = QFileDialog.getSaveFileName(
            self, "엑셀로 저장", "kurly_reviews.xlsx", "Excel 파일 (*.xlsx)")
        if not path:
            return
        try:
            save_excel(self.df, self.stats, path, self.product)
        except PermissionError:
            QMessageBox.warning(self, "저장 실패", "파일이 다른 프로그램(엑셀)에서 열려 있습니다.\n닫은 뒤 다시 시도하세요.")
            return
        self.status.setText(f"📗  엑셀 저장 완료: {path}")

    def save_csv(self):
        if self.df is None:
            return
        path, _ = QFileDialog.getSaveFileName(self, "CSV로 저장", "kurly_reviews.csv", "CSV (*.csv)")
        if path:
            self.df.to_csv(path, index=False, encoding="utf-8-sig")
            self.status.setText(f"📄  CSV 저장 완료: {path}")

    # ------------------------------------------------------------ 차트
    def draw_pie(self, s: dict):
        c = self.pie_canvas
        counts = s["counts"][s["counts"] > 0]
        c.fig.clear()
        ax = c.fig.add_subplot(111)
        ax.set_facecolor(CARD)
        wedges, texts, autotexts = ax.pie(
            counts.values,
            labels=[f"{k}  {v}건" for k, v in counts.items()],
            colors=[COLORS[k] for k in counts.index],
            autopct="%1.1f%%", pctdistance=0.80, labeldistance=1.12,
            startangle=90, counterclock=False,
            wedgeprops={"width": 0.38, "edgecolor": CARD, "linewidth": 3},
            textprops={"fontsize": 11, "color": TEXT},
        )
        for t in autotexts:
            t.set_color("white")
            t.set_fontsize(10)
            t.set_fontweight("bold")
        pos = s["ratio"]["긍정"]
        ax.text(0, 0.10, f"{pos}%", ha="center", va="center",
                fontsize=26, fontweight="bold", color=COLORS["긍정"])
        ax.text(0, -0.16, "긍정 비율", ha="center", va="center", fontsize=11, color=MUTED)
        ax.set_title(f"후기 {s['total']}건 감성 분포", fontsize=13, fontweight="bold",
                     color=TEXT, pad=18)
        ax.axis("equal")
        c.fig.tight_layout()
        c.draw()

    def draw_trend(self, df: pd.DataFrame):
        c = self.trend_canvas
        daily = (df.assign(일자=df["작성일"].dt.date)
                   .pivot_table(index="일자", columns="감성", values="no",
                                aggfunc="count", fill_value=0)
                   .reindex(columns=LABELS, fill_value=0)
                   .sort_index())
        c.fig.clear()
        ax = c.fig.add_subplot(111)
        ax.set_facecolor(CARD)
        x = range(len(daily))
        bottom = [0] * len(daily)
        for k in LABELS:
            ax.bar(x, daily[k], bottom=bottom, color=COLORS[k], label=k, width=0.75)
            bottom = [b + v for b, v in zip(bottom, daily[k])]
        step = max(1, len(daily) // 8)
        ax.set_xticks(list(x)[::step])
        ax.set_xticklabels([d.strftime("%m/%d") for d in daily.index][::step], fontsize=9)
        ax.set_ylabel("후기 수")
        ax.grid(axis="y", color=LINE, linewidth=0.8)
        ax.set_axisbelow(True)
        for sp in ("top", "right", "left"):
            ax.spines[sp].set_visible(False)
        ax.legend(frameon=False, ncol=3, loc="upper left", labelcolor=TEXT)
        ax.set_title("일자별 감성 후기 수", fontsize=13, fontweight="bold", color=TEXT, pad=14)
        c.fig.tight_layout()
        c.draw()

    def draw_keywords(self, s: dict):
        c = self.kw_canvas
        c.fig.clear()
        for i, (key, label) in enumerate([("top_pos", "긍정"), ("top_neg", "부정")]):
            ax = c.fig.add_subplot(1, 2, i + 1)
            ax.set_facecolor(CARD)
            items = s[key][::-1]
            if items:
                words, cnts = zip(*items)
                bars = ax.barh(words, cnts, color=COLORS[label], height=0.62)
                for b, v in zip(bars, cnts):
                    ax.text(b.get_width(), b.get_y() + b.get_height() / 2, f" {v}",
                            va="center", fontsize=9, color=TEXT)
            ax.set_title(f"{label} 키워드", fontsize=12, fontweight="bold", color=COLORS[label])
            ax.tick_params(axis="y", labelsize=10, colors=TEXT)
            ax.tick_params(axis="x", labelsize=8)
            for sp in ("top", "right", "bottom"):
                ax.spines[sp].set_visible(False)
            ax.margins(x=0.25)
        c.fig.tight_layout()
        c.draw()


def main():
    app = QApplication(sys.argv)
    app.setStyle("Fusion")
    app.setFont(QFont("Malgun Gothic", 10))
    app.setStyleSheet(STYLE)
    win = MainWindow()
    win.show()
    sys.exit(app.exec())


if __name__ == "__main__":
    main()
