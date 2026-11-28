import pathlib
S = pathlib.Path('/root/xin/src')
order = ['x-core','x-art','x-motion','x-chat','x-write','x-mem','x-wb','x-toys','x-set']
js = "/* 连环 · 新家 —— 挂在原来的家后面的一层。拿掉 index.html 末尾两行就回到原样。源码分块在 xin/src/ 里。 */\n(function () {\n'use strict';\nif (window.__XIN) return; window.__XIN = 1;\ndocument.documentElement.classList.add('xin');\n"
js += '\n'.join((S/f'{n}.js').read_text() for n in order) + "\n})();\n"
out = pathlib.Path('/root/xin/dist'); out.mkdir(exist_ok=True)
(out/'xin.js').write_text(js); (out/'xin.css').write_text((S/'xin.css').read_text())
print(len(js))
