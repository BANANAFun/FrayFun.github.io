# -*- coding: utf-8 -*-
# ============================================================================
#  tools/sfx_plan.py — строит audio/sfx_plan.json (где и с какой громкостью звучат SFX и подложки)
#  из списка планов (кадры) и пословных таймингов audio/shots.json.
#  Если тайминги озвучки поменялись — просто перезапустите этот скрипт и mix.py.
#
#  ПОРЯДОК ЗАПУСКА (Windows, из папки zimniy_vozduh):
#     python -X utf8 tools/sfx.py
#     python -X utf8 tools/sfx_plan.py     <- этот скрипт
#     python -X utf8 mix.py
#     python -X utf8 compose.py
#     python -X utf8 final.py
#
#  Формат audio/sfx_plan.json:
#    {"events": [[имя, время_с, громкость], ...],
#     "beds":   [{"name": имя, "start": с, "end": с, "vol": громкость, "fade": с}, ...]}
#  Имя = файл public/<имя>.wav. Подложки (beds) зацикливаются и плавно входят/выходят.
# ============================================================================
import os, json

P = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SH = json.load(open(os.path.join(P, "audio", "shots.json"), encoding="utf-8"))
FPS = SH["fps"]
TOT = SH["total"] / FPS

# план: (имя, первый кадр, последний кадр, тип подложки)   кадры 1-based
SHOTS = [
    ("A_parenHook", 1, 131, "kitchen"),
    ("B_dedCU", 132, 205, "kitchen"),
    ("C_window", 206, 236, "window"),
    ("D_townUp", 237, 369, "winter"),
    ("E_mug", 370, 403, "kitchen"),
    ("F_lowSun", 404, 514, "winter"),
    ("G_lid", 515, 641, "winter"),
    ("H_roofs", 642, 798, "winter"),
    ("I_parenWin", 799, 850, "kitchen"),
    ("J1_stack", 851, 901, "winter"),
    ("J2_houses", 902, 959, "winter"),
    ("K_car", 960, 1061, "winter"),
    ("L_timelapse", 1062, 1175, "winter"),
    ("M_parenDoubt", 1176, 1223, "kitchen"),
    ("N_summer", 1224, 1379, "summer"),
    ("O_wind", 1380, 1485, "storm"),
    ("P_parenGym", 1486, 1559, "kitchen"),
    ("Q1_dedPhone", 1560, 1592, "kitchen"),
    ("Q2_phoneCU", 1593, 1699, "kitchen"),
    ("R_catSleep", 1700, 1800, "kitchen"),
]


def fs(frame):            # начало кадра (1-based) -> секунды
    return (frame - 1) / FPS


def shot(name):
    for s in SHOTS:
        if s[0] == name: return fs(s[1]), fs(s[2] + 1)
    raise KeyError(name)


def word(line_i, prefix):
    """время начала слова (по префиксу, без учёта регистра) в строке line_i"""
    for l in SH["lines"]:
        if l["i"] == line_i:
            for w in l["words"]:
                if w["w"].lower().strip(".,!?:;—-«»\"").startswith(prefix.lower()):
                    return w["s"]
    raise KeyError(f"слово '{prefix}' не найдено в строке {line_i}")


ev = []
def E(name, t, vol):
    ev.append([name, round(max(0.0, t), 3), vol])

# --- переходы / визуальные акценты
E("whoosh_b", shot("C_window")[0] - 0.25, 0.22)          # взгляд в окно
E("whoosh_a", shot("D_townUp")[0] + 0.15, 0.30)          # камера над городом, тёплый воздух поднимается
E("pop", shot("D_townUp")[0] + 0.9, 0.18)                # появляются стрелки
E("whoosh_b", shot("E_mug")[0] - 0.2, 0.18)              # пар над чаем
# F: холодный синий слой на слове «снег»
E("whoosh_b", word(4, "снег") - 0.1, 0.32)
# G: оранжевый тёплый слой на «сверху», крышка падает на «крышка», касание через ~10 кадров
E("whoosh_a", word(4, "сверху") - 0.05, 0.28)
t_lid = word(4, "крышка")
t_land = t_lid + 10 / FPS
E("riser", t_land - 1.6, 0.30)                           # riser длиной 1.6 с заканчивается в момент удара
E("whoosh_a", t_lid - 0.05, 0.38)                        # свист падения
E("glass_clang", t_land, 0.62)                           # большой удар стеклянной крышки + отскок
# H: дым стелется, кот на крыше щурится и чихает
E("whoosh_b", shot("H_roofs")[0] + 0.1, 0.16)
E("cat_sneeze", word(5, "стелется") + 0.35, 0.55)
# I: парень у окна удивлён
E("pop", shot("I_parenWin")[0] + 0.12, 0.22)
# K: холодная машина заводится на «дымит» (стартер 0.85 с -> схватывает на слове)
t_car = word(7, "дымит")
E("engine_start", t_car - 0.75, 0.42)
E("exhaust_puff", t_car + 0.12, 0.45)
E("pop", t_car + 0.3, 0.14)                              # серый кот вздрагивает
# L: таймлапс дня и ночи
E("timelapse_swoosh", shot("L_timelapse")[0] - 0.05, 0.42)
# N: лето
E("whoosh_b", shot("N_summer")[0] - 0.25, 0.25)
# O: порыв ветра + метель; крышку срывает на «срывает»
E("wind_gust", shot("O_wind")[0] - 0.3, 0.45)
t_rip = word(11, "срывает")
E("wind_gust", t_rip - 0.6, 0.55)
E("whoosh_a", t_rip + 0.05, 0.40)                        # крышка улетает
# Q2: уведомление на телефоне
E("notification_ding", shot("Q2_phoneCU")[0] + 0.05, 0.38)

# --- подложки: склеиваем подряд идущие планы одного типа
BED_KIND = {               # тип -> [(файл, громкость)]
    "kitchen": [("room_tone", 0.45), ("clock_tick", 0.15)],
    "window": [("wind_ambience", 0.30), ("room_tone", 0.30)],
    "winter": [("wind_ambience", 0.42)],
    "summer": [("summer_ambience", 0.50)],
    "storm": [("wind_ambience", 0.70)],
}
segs = []
for name, a, b, kind in SHOTS:
    t0, t1 = fs(a), min(TOT, fs(b + 1))
    if segs and segs[-1][2] == kind and abs(segs[-1][1] - t0) < 1e-6:
        segs[-1][1] = t1
    else:
        segs.append([t0, t1, kind])
beds = []
XF = 0.25
for t0, t1, kind in segs:
    for f, v in BED_KIND[kind]:
        beds.append({"name": f, "start": round(max(0, t0 - XF / 2), 3), "end": round(min(TOT, t1 + XF / 2), 3), "vol": v, "fade": XF})
# мурчание спящего кота в последнем плане
r0, r1 = shot("R_catSleep")
beds.append({"name": "purr", "start": round(r0, 3), "end": round(min(TOT, r1), 3), "vol": 0.55, "fade": 0.4})

ev.sort(key=lambda e: e[1])
out = {"events": ev, "beds": beds}
path = os.path.join(P, "audio", "sfx_plan.json")
with open(path, "w", encoding="utf-8") as f:
    json.dump(out, f, ensure_ascii=False, indent=1)
for e in ev: print(f"  {e[1]:7.3f}  {e[0]:18s} vol {e[2]}")
print(f"  beds: {len(beds)}")
print("SFX_PLAN_OK", path)
