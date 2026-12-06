# pstack-any 安装与卸载

本文件只管本仓库里的 8 个 skill。安装 = 在宿主技能目录里建指向本包 `skills/` 的链接，不复制正文，不创建 hub 副本。

## 前提

| 平台 | 需要 |
| --- | --- |
| macOS / Linux | bash 3.2+、`grep`、`sed`、`awk`、`ln`、`readlink`、`jq`；`verify init` 另需 `python3` |
| Windows | Node.js ≥ 18；用 `bin\pstack.cmd`（cmd）或 `bin\pstack.ps1`（PowerShell） |

不需要预先安装 hub，也不需要在某个固定目录里运行。clone 到哪，包就在哪。

## 装了什么

| Skill | 路径 |
| --- | --- |
| `pstack-any` | `skills/pstack-any/`（含 `references/playbooks.md`、`references/principles.md`） |
| `pstack-verify` | `skills/pstack-verify/` |
| `why` | `skills/why/` |
| `how` | `skills/how/` |
| `in-your-own-words` | `skills/in-your-own-words/` |
| `teach` | `skills/teach/` |
| `reframe` | `skills/reframe/` |
| `sharpen` | `skills/sharpen/` |

六个理解技能的正文取自上游 pstack，与本包同一 MIT 许可；见 `NOTICE`。

## 装在哪

| Harness | 链接路径 |
| --- | --- |
| claude | `~/.claude/skills/<skill>` |
| codex | `~/.codex/skills/<skill>` |
| pi | `~/.pi/agent/skills/<skill>` |
| agents / eta | `~/.agents/skills/<skill>` |
| codebuddy | `~/.codebuddy/skills/<skill>` |
| opencode | `~/.config/opencode/skill/<skill>` |

每个路径都是指向 `<包目录>/skills/<skill>` 的链接。包目录移动后，重新跑一次 `install` 或 `sync` 即可。

## 首次安装

```bash
git clone https://github.com/ghost-guest/pstack-any ~/pstack-any
cd ~/pstack-any
./bin/pstack install claude
```

装全部六家：

```bash
./bin/pstack install
```

Windows：

```bat
git clone https://github.com/ghost-guest/pstack-any %USERPROFILE%\pstack-any
cd /d %USERPROFILE%\pstack-any
bin\pstack.cmd install claude
```

`install` 会：

1. 检查 8 个 skill 的 `SKILL.md` 都在。
2. 在目标宿主的技能目录里建链接；已存在的链接直接替换，真实目录会先移到 `~/.pstack/replaced/<timestamp>/`。
3. 把 `pstack` 链到 `~/.local/bin`（mac / Linux）；该位置已有非链接文件时不覆盖，只打印提示。

先看不写：

```bash
./bin/pstack install --dry-run
```

装完必须开新会话，宿主才会重新扫描技能目录。

## 升级

本包没有 hub 副本，所以升级就是拉代码 + 重链：

```bash
cd ~/pstack-any
git pull --ff-only
./bin/pstack sync
```

`sync` 只修复已经存在的链接，让它们重新指向当前包；没有链接就不动。校验：

```bash
./bin/pstack status      # 8 个 skill 在六家都应为 ok
./bin/pstack doctor      # 期望 doctor: ok
./bin/pstack sync --dry-run
```

包目录改名或移动后，`sync` 也会把旧链接改到新路径。若宿主的技能目录本身变了（例如 opencode 从 `skill` 改成 `skills`），用 `install` 重建。

## 从某一家摘掉

```bash
./bin/pstack uninstall pi
```

换成 `claude`、`codex`、`agents`、`codebuddy`、`opencode` 即可。只删链接，包文件不动。再执行 `install pi` 可装回。

## 整体卸载

```bash
./bin/pstack uninstall
```

这会摘掉六家的全部链接，不删除包目录。确认不再需要后，再手动删除 clone 下来的目录。

## 验收

```bash
cd ~/pstack-any
./bin/pstack status
./bin/pstack doctor
./bin/pstack route --test --check-paths
./bin/pstack route --playbook --test
./bin/pstack lint
```

期望：

- `status`：8 个 skill × 六家全部 `ok`。
- `doctor`：`doctor: ok`，退出码 0。
- `route --test --check-paths`：`route: 6/6`，且入口引用的 `references/*.md` 全部存在，退出码 0。
- `route --playbook --test`：`playbook-route: 8/8`，退出码 0。
- `lint`：`lint: ok`。

只装一家时，其余五家显示 `-` 是正常的，`doctor` 不会因此失败。

## 生效

六家都在启动时扫描技能目录。装完、升级、移动包目录后，都要开新会话。
