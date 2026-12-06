# 通用适配页（任何 harness）

这个包只依赖四样东西。任何能读文件、跑命令的 agent 都能用。

## 1. 装

把整个目录放到该 harness 的 skills 目录下，名字 `pstack-any`：

```bash
ln -s /path/to/pstack-any <skills-dir>/pstack-any
```

找不到 skills 目录就跳过安装：直接把 `SKILL.md` 的绝对路径贴进对话，让它读。

## 2. 四样能力

| 能力 | 有就用 | 没有就降级 |
| --- | --- | --- |
| 起子代理 | 原生 spawn / Task / subagent | 主线程顺序执行，证据标准不降，回复里说一次 |
| todo 列表 | 工具的 todo | 把清单写进回复或一个 `TODO.md`，每阶段更新 |
| 读文件 + 跑命令 | 原生 read / shell | 用任意能读能跑的工具；都没有就只做分析并说明未运行 |
| 问用户 | 交互式提问工具 | 普通文字提问；可逆决定不要问，直接做并说明 |

## 3. 三条硬规则

1. 工具缺失不是失败。写 `Skipped in <harness>: <step>.`，按降级列继续。
2. 不要让「读文件」变成资格条件。brief 的第一行必须是可执行的 `Read <绝对路径>/worker.md`。
3. 永远不重复传被 schema 拒绝的字段或 model slug。

## 4. 自检

```bash
node scripts/selfcheck.mjs    # 文件、计数、台账、路由
node scripts/route.mjs --test # 16 条路由用例
```

两项全绿才算装好。
