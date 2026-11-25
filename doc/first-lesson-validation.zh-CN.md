# 浏览器入门课验证 — 2026-11-25

[English](first-lesson-validation.md)

网站保留原有文字播放器，并增加有限的 K/M 听辨课：明确点击开始、分别听完两个示范、六道随机题各含三个 K/M、首次回答后反馈、披露重听、重新开始，以及下载应用继续学习。不创建账号、不申请麦克风、不使用本地存储或遥测，也不向应用传递进度。

## 已执行检查

- 基线：改动前 `python3 tool/build.py --check` 与 `node --check assets/main.js` 通过。
- Red：四个模型行为用例在最初空模型上按预期失败，分别覆盖示范门槛、听完才能作答、有限题目及重新开始。实现后四项通过，并补充重听和无效答案检查。
- `node --test test/first_lesson.test.js`：**6 项通过**。
- `PLAYWRIGHT_MODULE=/path/to/playwright CHROME_PATH=/path/to/chrome node --test test/browser_first_lesson.js`：使用系统 Chrome 和真实 Web Audio，**4 项通过**。覆盖键盘开始、六题答题及反馈/结果/重来、320 px 中文深色页面、两个播放器互斥、无法发声的恢复提示，以及真实 AudioContext 暂停、恢复、重试且不计入未听完声音。
- 浏览器用例使用随机本地端口及独立浏览器上下文，阻断 GitHub Release API 来验证静态下载回退，不使用普通浏览器资料。
- 语言页面由 `python3 tool/build.py --write` 从 `src/index.html` 生成；发布信息同步后用 `--check` 核对。

## 证据边界

结果明确为练习，不是课程合格。每题只接受一次答案，重听题数单独披露。离开页面、启动另一播放器或音频中断都不能将未听完的示范或题目计为已听。

浏览器自动化不代表实体手机、蓝牙耳机或读屏器试用。实际首日及第七日观察使用应用仓库的[新手试用流程](https://github.com/agentx-icu/morsecq/blob/master/doc/testing/BEGINNER_TRIAL.zh-CN.md)及空白本地 CSV；本次没有收集真人结果。正式签名分发状态属于各个发行版本，不由浏览器检查证明。
