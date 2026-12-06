# pstack-any 安装与卸载

本包自足：`install` / `sync` / `status` / `doctor` 都不要求预先存在 hub。安装时只把 3 个核心 skill 直接链接到宿主技能目录；6 个理解技能留在包内，由入口按路径读取。

## 装了什么

| 项 | 路径 |
| --- | --- |
| 入口 | `skills/pstack-any/SKILL.md` |
| 验证生成器 | `skills/pstack-verify/SKILL.md` |
| 信号读取器 | `skills/pstack-pulse/SKILL.md` |
| 六个理解技能 | `skills/why`、`how`、`in-your-own-words`、`teach`、`reframe`、`sharpen` |
| bash CLI | `bin/pstack`（macOS / Linux，100755） |
| Node CLI | `bin/pstack.mjs`（Node ≥ 18，跨平台） |
| Windows 薄壳 | `bin/pstack.cmd`、`bin/pstack.ps1` |

## 装在哪

| Harness | 技能目录 |
| --- | --- |
| claude | `~/.claude/skills` |
| codex | `~/.codex/skills` |
| pi | `~/.pi/agent/skills` |
| agents / eta | `~/.agents/skills` |
| codebuddy | `~/.codebuddy/skills` |
| opencode | `~/.config/opencode/skill` |

Windows 上把 `~` 换成 `%USERPROFILE%`，例如 `%USERPROFILE%\.claude\skills`。

## 安装

macOS / Linux：

```bash
./bin/pstack install
```

Windows：

```bat
bin\pstack.cmd install
```

```powershell
powershell -ExecutionPolicy Bypass -File bin\pstack.ps1 install
```

任意平台：

```bash
node bin/pstack.mjs install
```

先看不写：

```bash
./bin/pstack install --dry-run
node bin/pstack.mjs install --dry-run
```

安装会：

1. 验证包内 3 个核心 skill 都存在。
2. 把宿主里已有的同名真实目录移到 `~/.pstack/replaced/`，再建立指向本包 `skills/<name>` 的目录链。
3. 在 POSIX 上把 `pstack` 链接到 `~/.local/bin/pstack`；Windows 上提示把 `bin` 加入 PATH 或直接用 `pstack.cmd`。

Windows 目录链使用 junction，不需要管理员权限；只有 junction 失败时才回退为整目录复制，并输出 `copied instead of junction`。

## Windows

**Windows 未实测。** 没有 Windows 机器；替代验证是在 macOS 上用 Node 跑通全部命令并检查 `win32` 分支。junction、`%USERPROFILE%`、`.cmd` / `.ps1` 的真实行为仍需 Windows 验收。

## 升级

包内文件就是源文件，没有“母本 -> hub 副本”这一步。更新后执行：

```bash
./bin/pstack sync
./bin/pstack doctor
```

`sync` 只修复已有的 pstack 链接，让它们重新指向当前包；不会动其他 skill。

## 从某一家摘掉

下例摘掉 pi；换成 `claude`、`codex`、`agents`、`codebuddy`、`opencode` 即可：

```bash
./bin/pstack uninstall pi
```

只删链接，包内文件不动。重新执行 `install pi` 可装回。

## 整体卸载

```bash
./bin/pstack uninstall
```

六家链接摘掉后，包目录仍在。确认不再需要后，再手动删除包目录。

## 验收

```bash
./bin/pstack status
./bin/pstack doctor
./bin/pstack route --test --check-paths   # 目标技能与入口引用的 references/*.md 都必须存在
node bin/pstack.mjs route --test --check-paths
```

期望：`doctor: ok`；两版 `route` 都是 `route: 6/6` 且退出码 0；`status` 中 3 个核心 skill 在已安装宿主上为 `ok`。

如果同时使用 skillhub 管理本机其他 skill：

```bash
./skillhub doctor
```

期望 `broken=0`、`stray_real_dirs=0`。pstack 的 3 个链接直接指向本包，不再经过 hub 根副本。

## 生效

六家都在启动时扫描 skill 目录，装完或升级后必须开新会话。
