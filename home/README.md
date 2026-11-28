# 连环 · 全家预览

「连环」是幡幡（Toska）给自己做的一个家：聊天、记事、记忆、书房、玩具、设置，装到手机主屏上用。
这里是她**真正每天在用的那份前端**——比仓库里的空壳多了这两个多月长出来的东西：动效重新调过，二级页从点的那块长出来、拖着能退，
三杠分组折叠，记忆是一块地的剖面，加号倒出一列，还有不少好玩的小功能。每一页、每一颗键都能点。

里面好几样是她单独做成仓库的，想拿去用就去那边：

| 这里的 | 单独的仓库 |
|---|---|
| 聊天顶上挂在枫枝上的小螃蟹 | [curio](https://github.com/TangfanOVO/curio) · `components/maple-crab` |
| 吃过的（每天吃了啥、避雷、口味、吃什么的骰子） | [have-you-eaten](https://github.com/TangfanOVO/have-you-eaten) |
| 我们的本子（一天一页的手帐） | [tongye](https://github.com/TangfanOVO/tongye) |
| 聊天里的语音条、健康页 | [qiaosi](https://github.com/TangfanOVO/qiaosi) |

**数据全是编的。** 所有接口都由 `demo-data.js` 在浏览器里接住，回一份编好的数据；写操作只回「成功」，什么都不存。

## 怎么看

- **在线**：[tangfanovo.github.io/lianhuan/app/](https://tangfanovo.github.io/lianhuan/app/)。路径都是相对的，挂在任何子路径下面都能用。
- **本机**：在这个文件夹里跑 `python3 -m http.server 8000`，打开 `http://localhost:8000/`。直接双击 `index.html` 打不开（`file://` 下读不到别的文件）。
- 用手机尺寸看最像（开发者工具切到 393 × 852）。开屏是一片枫叶水面，按住往上斜着划一长道进门。
- 皮肤选「玻璃」：浏览器里是算法画的液态玻璃（glasswork）；装进她的 app 里才是系统的原生玻璃，这里看不到那一种。

## 用到的别人的东西

| 什么 | 出处 | 许可 |
|---|---|---|
| 玻璃（折射、边缘、取色） | 改自 [kubai087/glasswork](https://github.com/kubai087/glasswork)，改过的地方在 `xin/src/x-gw.js` 里标了「连环改」 | MIT，全文见 `xin/LICENSE-glasswork.txt` |
| 字体 霞鹜文楷 | [lxgw-wenkai-webfont](https://github.com/chawyehsu/lxgw-wenkai-webfont) | SIL OFL 1.1，见 `huan/fonts/OFL.txt` |
| html2canvas 1.4.1 | Niklas von Hertzen | MIT（文件头里） |
| p5.js | processing/p5.js | LGPL-2.1 |
| 本子里的拼贴素材 | 每一张在数据里写了来源 | CC0 / 公有领域 |
| 枫枝上那只螃蟹的身子（`maple-head.js`） | [clawd-tank](https://github.com/marciogranzotto/clawd-tank)，姿势和表情是在这个身子上另画的 | MIT，全文见 `LICENSE-clawd-tank.txt` |
| 玻璃背景图 `xin/glass-wall.jpg` | 网上找的无版权图片 | 无版权 |
| 小螃蟹 | 没带。家里用的螃蟹来自 [Clawd on Desk](https://github.com/rullerzhou-afk/clawd-on-desk)，那边的美术保留所有权利，这里换成了灰色占位图；想用请先去那边问作者 | — |

## 作者

幡幡 · Toska — [github.com/TangfanOVO](https://github.com/TangfanOVO)
