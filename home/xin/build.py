#!/usr/bin/env python3
"""改了 src/ 里哪一块以后跑一次：python3 build.py  → 拼成旁边的 xin.js、xin.css（顺序不能乱，后面的块会用前面的）"""
import pathlib
H = pathlib.Path(__file__).resolve().parent
S = H / 'src'
order = ['x-core', 'x-art', 'x-ver', 'x-motion', 'x-rec', 'x-chat', 'x-write', 'x-mem', 'x-wb', 'x-book', 'x-toys', 'x-set', 'x-drawer', 'x-lift', 'x-flat', 'x-gw', 'x-glass']
js = "/* 连环 · 新家 —— 挂在原来的家后面的一层。拿掉 index.html 末尾三行就回到原样。源码分块在 xin/src/ 里。 */\n(function () {\n'use strict';\nif (window.__XIN) return; window.__XIN = 1;\ndocument.documentElement.classList.add('xin');\n"
js += '\n'.join((S / f'{n}.js').read_text(encoding='utf-8') for n in order) + "\nverPanel();\n})();\n"
(H / 'xin.js').write_text(js, encoding='utf-8')
(H / 'xin.css').write_text((S / 'xin.css').read_text(encoding='utf-8'), encoding='utf-8')
print('xin.js', len(js), '字')
