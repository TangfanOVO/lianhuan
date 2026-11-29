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
- 皮肤选「玻璃」：浏览器里是算法画的液态玻璃（glasswork）。黑白跟着「外观」那行走：日是白玻璃，夜是黑玻璃，跟随系统就跟着手机的深浅模式换；背景图昼夜各用各的那张。

## 想要系统的原生玻璃

浏览器里只能画玻璃。要系统的 Liquid Glass（iOS 26），得做一个包着这个网页的 iOS app。这份网页已经留好了接原生的那一半，app 那一半要你自己写。路数：

1. app 里放一个 `WKWebView` 加载这个家，用 `WKScriptMessageHandler` 一样注册一座桥。首页里认的名字：`huantab`（底栏）、`huantop`（顶栏）、`huansubtop`（二级页顶栏）、`huandrawer`（三杠）、`huansheet`（底下弹出的单子）、`huanthink`（思考面板）、`huanmodel`（换模型）、`huancomposer`（打字框）、`huanmenu`（长按菜单）、`huantoast`（提示条）、`huanbed`（消息和卡片底下垫的玻璃）、`huanglass` / `huanbedsdr`（玻璃的料、气泡亮度）。
2. 网页看见桥在、皮肤是玻璃，就把自己那一块设成透明：位置照占，点击照样落在它上面。它会不停把位置、字、颜色、开没开报给 app，app 照着在同一个位置画原生控件。
3. app 那边点了哪一颗，就回头调网页里对应的那颗（比如 `window.huanNativeDrawer.tap(i)`），原来的逻辑一样不少。
4. 能换成原生的只有浮在内容上面的控件。消息和卡片在网页自己的滚动内容里，要垫原生玻璃，得把玻璃插进 `WKWebView` 自己的滚动视图最底层、按内容坐标摆（`huanbed` 那一段），难很多。
5. 原生玻璃用深色还是浅色，读页面上的 `data-glasstone`，跟着「外观」那行走。
6. 网页这一半的代码都在 `index.html` 里，搜 `nativebar` `nativedrawer` `nativesheet` `nativebed` 就能找到；没有桥的时候它们什么都不做，浏览器里照常是画的玻璃。

## 工作本怎么用（接后端的人看）

记忆 › 工作本是人和 AI 共用的一本：要做的、收着的、记录。

- **要做的**：`kind` 是 `todo` / `idea`，分「没做完 / 做完了」。做完了 `POST /api/workbook/<id>`，带 `{status}`，再写一句做成了什么。
- **收着的**：`kind` 是 `resource`，收别人家的仓库、文献、作业。每条多三项：`ref_type`（仓库 / 文献 / 作业 / 别的）、`ref_status`（没看 / 看过 / 用了）、`credit`（用了的话，原创是谁、哪儿来的，一行字）。后端在 `GET /api/workbook` 里带上这三项、在 `POST /api/workbook/<id>` 里收下它们就行；后端还没有的时候，前端先记在这台设备上。
- **记录**：按天排，工作本里记下的，加上聊天里每一轮动过的工具。
- 演示里「收着的」那几条，就是这份前端真用到的东西，跟下面这张表对得上。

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
