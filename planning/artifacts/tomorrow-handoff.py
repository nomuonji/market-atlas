"""Original visual study for MY-70. Run to regenerate the SVG storyboard.

Pass an output directory to also export the four individual SVG scenes.
No source artwork is reused.
"""
from pathlib import Path
import sys

INK = "#203437"
PAPER = "#fff9ed"
TEAL = "#28756e"
ORANGE = "#e76f43"
MUTED = "#a6bcb1"


def rect(x, y, w, h, fill, radius=0, stroke="none", sw=1):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{radius}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"/>'


def line(x, y, x2, y2, color=INK, sw=2):
    return f'<path d="M{x} {y} L{x2} {y2}" fill="none" stroke="{color}" stroke-width="{sw}" stroke-linecap="round"/>'


def text(x, y, value, size=18, color=INK, weight=500):
    return f'<text x="{x}" y="{y}" font-family="Noto Sans CJK JP, sans-serif" font-size="{size}" font-weight="{weight}" fill="{color}">{value}</text>'


def card(x, y, color, tilt=0):
    return (f'<g transform="rotate({tilt} {x+42} {y+22})">'
            + '<g opacity=".18">' + rect(x+3, y+4, 86, 44, "#253d37", 4) + '</g>'
            + rect(x, y, 86, 44, color, 4, INK, 1.3)
            + line(x+12, y+16, x+63, y+16, INK, 2)
            + line(x+12, y+26, x+48, y+26, INK, 2)
            + '</g>')


def hand(x, y, angle=0):
    return (f'<g transform="translate({x} {y}) rotate({angle})">'
            f'<path d="M0 50 C20 42 29 23 43 18 L80 4 Q91 2 92 11 Q93 17 85 21 L61 34 '
            f'L99 21 Q110 19 112 27 Q114 34 102 39 L75 52 Q95 47 99 54 Q104 62 92 69 '
            f'L53 92 Q39 101 19 99 L0 106 Z" fill="#f3be93" stroke="{INK}" stroke-width="2.4" stroke-linejoin="round"/>'
            + rect(-10, 49, 17, 64, TEAL, 5, INK, 2) + '</g>')


def scene(n):
    s = rect(0, 0, 520, 365, "#dbe8df", 14)
    s += rect(25, 23, 470, 310, "#b0c6b8", 12)
    s += rect(20, 17, 470, 310, PAPER, 12, INK, 2)
    s += rect(20, 17, 470, 55, TEAL, 10)
    s += rect(20, 56, 470, 16, TEAL)
    s += text(48, 54, "月", 25, PAPER, 700) + text(280, 54, "火", 25, PAPER, 700)
    s += line(255, 72, 255, 320, MUTED, 3)
    for y in [121, 174, 227, 280]:
        s += line(39, y, 237, y, "#d9dfd1", 1) + line(271, y, 470, y, "#d9dfd1", 1)
    # The same orange task moves across all four scenes.
    if n == 1:
        s += card(65, 89, ORANGE, -4) + card(74, 147, "#f6cd72", 3)
        s += card(311, 89, "#9bc9bf", 2)
    elif n == 2:
        s += card(74, 147, "#f6cd72", 3) + card(311, 89, "#9bc9bf", 2)
        s += card(201, 88, ORANGE, -8)
        s += line(158, 83, 195, 83, ORANGE, 4) + line(186, 75, 195, 83, ORANGE, 4)
        s += hand(88, 196, -30)
    elif n == 3:
        s += card(74, 147, "#f6cd72", 3)
        # A concealed Tuesday stack is revealed by lifting a flap.
        for i in range(7):
            s += card(311+i*2, 225-i*17, ["#9bc9bf", "#b1d7c4", "#f6cd72"][i % 3], (i%3)-1)
        s += card(411, 105, ORANGE, 7)
        s += f'<path d="M280 77 L453 77 L434 94 L289 103 Z" fill="#fff1d6" stroke="{INK}" stroke-width="2"/>'
        s += hand(377, 14, 22)
    else:
        s += card(74, 147, "#f6cd72", 3)
        for i in range(8):
            s += card(304+(i%3)*3, 244-i*20, ["#9bc9bf", "#f6cd72", "#b1d7c4"][i % 3], (i%3)-2)
        s += card(326, 87, ORANGE, 4)
        s += line(280, 86, 291, 96, ORANGE, 3) + line(470, 83, 461, 96, ORANGE, 3)
        s += line(480, 111, 467, 115, ORANGE, 3)
    return s


def svg(body, width, height):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}">{body}</svg>\n'


def board():
    titles = ["月曜の一枚", "火曜へ移す", "下から山が出る", "火曜が満員"]
    out = rect(0, 0, 1120, 940, "#f5efdf")
    out += text(30, 47, "明日の自分への引き継ぎ", 31, INK, 700)
    out += text(31, 77, "手帳を使う人向けの無音短編 ・ 絵コンテ", 17, TEAL)
    for i, title in enumerate(titles):
        x, y = 30+(i%2)*540, 104+(i//2)*409
        out += f'<g transform="translate({x} {y})">' + scene(i+1)
        out += text(3, 392, f"0{i+1}  {title}", 20, INK, 700) + '</g>'
    out += text(30, 932, "MY-70  /  ORIGINAL VISUAL STUDY", 13, TEAL, 600)
    return svg(out, 1120, 940)


def baseline_scene(n):
    # Same notebook, colors and four panels. The instructions precede the move.
    s = rect(0, 0, 520, 365, "#dbe8df", 14)
    s += rect(25, 23, 470, 310, "#b0c6b8", 12)
    s += rect(20, 17, 470, 310, PAPER, 12, INK, 2)
    s += rect(20, 17, 470, 55, TEAL, 10) + rect(20, 56, 470, 16, TEAL)
    s += text(48, 54, "月", 25, PAPER, 700) + text(280, 54, "火", 25, PAPER, 700)
    s += line(255, 72, 255, 320, MUTED, 3)
    for y in [121, 174, 227, 280]:
        s += line(39, y, 237, y, "#d9dfd1", 1) + line(271, y, 470, y, "#d9dfd1", 1)
    if n in (1, 2):
        s += card(65, 89, ORANGE) + card(65, 146, "#f6cd72") + card(311, 89, "#9bc9bf")
    elif n == 3:
        s += card(65, 146, "#f6cd72") + card(311, 89, "#9bc9bf") + card(208, 151, ORANGE, -5)
    else:
        s += card(65, 146, "#f6cd72") + card(311, 89, "#9bc9bf") + card(311, 146, ORANGE)
    if n == 2:
        s += text(44, 222, "優先順位を確認", 18, TEAL, 700)
    if n == 3:
        s += line(168, 132, 290, 132, ORANGE, 4) + line(280, 122, 290, 132, ORANGE, 4)
    return s


def baseline_board():
    titles = ["予定を見る", "優先順位を確認", "翌日の欄へ移す", "繰り越し完了"]
    out = rect(0, 0, 1120, 940, "#f5efdf")
    out += text(30, 47, "手帳の予定を整理する", 31, INK, 700)
    out += text(31, 77, "同じ画材・4コマの通常案", 17, TEAL)
    for i, title in enumerate(titles):
        x, y = 30+(i%2)*540, 104+(i//2)*409
        out += f'<g transform="translate({x} {y})">' + baseline_scene(i+1)
        out += text(3, 392, f"0{i+1}  {title}", 20, INK, 700) + '</g>'
    return svg(out, 1120, 940)


if __name__ == "__main__":
    Path(__file__).with_name("tomorrow-handoff.svg").write_text(board(), encoding="utf8")
    Path(__file__).with_name("tomorrow-baseline.svg").write_text(baseline_board(), encoding="utf8")
    if len(sys.argv) > 1:
        dest = Path(sys.argv[1])
        dest.mkdir(parents=True, exist_ok=True)
        for n in range(1, 5):
            (dest / f"scene-{n}.svg").write_text(svg(scene(n), 520, 365), encoding="utf8")
