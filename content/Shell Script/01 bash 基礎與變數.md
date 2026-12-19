---
title: bash 基礎、指令類型與變數
date: 2026-12-15
tags:
  - Linux
  - Shell
  - 指令
  - 網工班
draft: false
---

> Shell Script 課程 DAY 1-1 的重點整理。系列筆記：[[Shell Script/02 輸入輸出與第一支 Script|下一篇：輸入輸出與第一支 Script]]｜主題頁：[[主題/Shell Script|Shell Script]]

## 今天學了什麼

寫 Shell Script 之前，要先搞懂 Shell 本身：它是什麼、怎麼設定、指令怎麼被找到和執行，還有變數怎麼建立和使用。最後學了工作控制，讓好幾個工作可以在前景、背景之間切換。

## 重點整理

### 1. Shell 是什麼

- Shell 是一支程式，是**使用者和作業系統核心之間的翻譯**（命令直譯器）。
- 它負責：建立登入後的操作環境、解析你打的指令、把工作交給核心執行、再把結果或錯誤訊息回報給你。
- 文字型 Shell：Windows 的 `cmd.exe`，Unix-like 的 `sh`、`csh`、`ksh`、`zsh`、**`bash`**。圖形型 Shell：Windows 的 `explorer.exe`、Linux 的 GNOME、KDE。

**bash 的由來**：1977 年的 sh（Bourne Shell）是第一個流行的 Shell；1978 年 csh 加入別名和歷史紀錄；1988 年 GNU 推出 **bash（Bourne Again Shell）**，相容 sh，又吸收了 csh、ksh 的優點，現在是大多數 Linux 發行版的預設 Shell。

```bash
echo $SHELL            # 目前用的 Shell
bash --version         # bash 版本
cat /etc/shells        # 系統可用的 Shell
grep root /etc/passwd  # 最後一欄是該帳號預設的 Shell
chsh                   # 更改自己的預設 Shell
```

### 2. 常用快速鍵

| 按鍵 | 功能 |
| --- | --- |
| `Tab` | 自動補齊指令、檔名、路徑 |
| `Ctrl + A`／`Ctrl + E` | 游標移到行首／行尾 |
| `Ctrl + R` | 搜尋以前打過的指令 |
| `Ctrl + U`／`Ctrl + K` | 剪下游標前／後的所有字 |
| `Ctrl + W` | 剪下游標前一個詞 |
| `Ctrl + Y` | 貼上剛剛剪下的內容 |
| `Ctrl + L` | 清除畫面 |
| `Ctrl + C` | 中斷目前的程式 |
| `Ctrl + Z` | 暫停目前的程式，丟到背景 |
| `Ctrl + D` | 空白行時按下會登出 |
| `Ctrl + S`／`Ctrl + Q` | 鎖住／解鎖畫面輸出（畫面卡住時先按 `Ctrl + Q`） |

### 3. 調整 Shell 的功能

```bash
shopt -p              # 列出 bash 的功能開關
shopt -s cdspell      # 開啟 cd 自動修正拼字（cd /eetc 會變 /etc）
shopt -u cdspell      # 關閉
set -o                # 列出 set 的功能
set -o ignoreeof      # Ctrl+D 不會登出
set +o ignoreeof      # 取消
history               # 列出指令紀錄
!!                    # 重新執行上一個指令
!153                  # 執行第 153 筆紀錄
history -c            # 清除記憶體中的紀錄
```

注意 `set` 是用 `-o` 開啟、`+o` 關閉，跟直覺相反。

### 4. 組態檔：Login shell 與 non-login shell

| 類型 | 什麼時候 | 讀取的組態檔 |
| --- | --- | --- |
| Login shell | 從登入畫面登入、`su - 帳號` | `/etc/profile`（再載入 `/etc/profile.d/*`），接著依序找 `~/.bash_profile`、`~/.bash_login`、`~/.profile`，**只讀第一個找到的** |
| non-login shell | 已登入後開新終端機、`su 帳號`（沒有 `-`） | `/etc/bash.bashrc`、`~/.bashrc` |

在 Ubuntu 上，`~/.profile` 裡會再去載入 `~/.bashrc`，所以兩種情況最後通常都會讀到 `.bashrc`。個人設定建議寫在 `~/.bashrc`：

```bash
HISTSIZE=1000
HISTFILESIZE=1000
HISTTIMEFORMAT="<%F %T> "   # history 加上時間
shopt -s checkwinsize       # 視窗大小改變時自動調整
```

### 5. 指令的組成與類型

指令的格式是 **指令 ＋ [選項] ＋ [參數]**。選項分短選項（`-n`）和長選項（`--number`）。

- **內部指令（builtin）**：內建在 bash 裡，例如 `cd`、`echo`、`pwd`、`history`、`jobs`、`type`、`exit`。
- **外部指令**：獨立的執行檔或腳本，例如 `ls`、`cp`、`chmod`、`grep`、`useradd`。

```bash
type cd          # cd is a shell builtin
type ls          # 可能顯示 alias，或 /usr/bin/ls
whereis date     # 找出執行檔、說明文件的位置
help echo        # 內部指令的說明
mv --help        # 外部指令的說明
enable -n cd     # 暫時關閉某個內部指令（enable cd 再打開）
```

**bash 找指令的順序**：直接寫路徑的指令 → 別名（alias）→ 函式 → 內部指令 → 依 `$PATH` 裡的目錄由左到右找。所以 `$PATH` 前面的目錄優先，同名的程式會先被找到。

### 6. 路徑與別名

- **絕對路徑**：從 `/` 開始，例如 `/etc/passwd`。
- **相對路徑**：從目前位置開始，`.` 是目前目錄、`..` 是上一層、`~` 是家目錄。
- 寫 Script 建議用絕對路徑，因為執行 Script 的位置不一定是你以為的地方。

```bash
alias df="df -h"   # 建立別名
alias -p           # 列出所有別名
unalias df         # 取消別名
```

### 7. 檔案類型判別

Linux 不靠副檔名判斷檔案，而是看**檔案內容**。`file` 指令會讀檔案開頭的特徵（magic number）來判斷：

```bash
file /bin/bash         # ELF 64-bit LSB executable ...
file /etc/passwd       # ASCII text
file /usr/share/man/man1/man.1.gz   # gzip compressed data
```

### 8. 變數

**三種變數**：

| 種類 | 用途 | 查看方式 |
| --- | --- | --- |
| 環境變數（global） | 給系統、服務使用，**會傳給子程序** | `env`、`printenv` |
| 自訂變數（local） | 自己用，只在目前的 Shell 有效 | `set`（會連環境變數、函式一起列） |
| 特殊變數 | Shell 內部使用 | 例如 `$?`、`$$`、`$#`、`$0` |

```bash
declare -p SHELL    # declare -x SHELL="/bin/bash"   -x 表示環境變數
declare -p BASH     # declare -- BASH="/bin/bash"    -- 表示一般自訂變數
declare -p PPID     # declare -ir PPID="3267"        -i 整數、-r 唯讀
```

**命名習慣**：環境變數用全大寫（`PATH`、`HOME`），自訂變數用小寫或駝峰（`myName`）。可以有數字，但**不能以數字開頭**。

**基本操作**：

```bash
myName="Ada"              # 建立（= 兩邊不能有空格）
declare -x MYNAME="Ben"   # 直接建立成環境變數
echo $myName              # 取值
read myName               # 從鍵盤輸入
myName="$myName Wong"     # 字串累加 → Ada Wong
unset myName              # 刪除（唯讀變數刪不掉）
```

**課堂例題**（`myValue1=100`、`myValue2=200`）：

| 指令 | 結果 | 原因 |
| --- | --- | --- |
| `myValue1=myValue2` | `myValue2` | 沒有 `$`，存的是文字 |
| `myValue1=$myValue2` | `200` | 取了 myValue2 的值 |
| `myValue1=$myValue1+$myValue2` | `100+200` | 變數預設是字串，不會計算 |

要做數學計算得用 `let`、`expr` 或 `$(( ))`，見 [[Shell Script/03 條件判斷與 for 迴圈|條件判斷與 for 迴圈]]。

### 9. 工作控制（Job Control）

讓好幾個工作同時進行，有的在前景、有的在背景：

```bash
find / -name "b*" > ~/list-b.txt &   # 加 & 直接丟到背景執行
# 前景執行中的程式按 Ctrl+Z → 暫停並丟到背景
jobs -l      # 列出背景工作（含 PID）
fg %1        # 把 1 號工作拉回前景
bg %2        # 讓 2 號工作在背景繼續跑
kill %3      # 結束 3 號工作（預設送 -15 TERM）
kill -9 %3   # 強制結束（KILL，程式沒機會善後）
```

`jobs` 裡的 `+` 是預設工作（`fg` 不加編號時的對象），`-` 是下一個。

## 遇到的問題與解法

- 用 `kill -15` 結束背景中**暫停**的 vim，`jobs` 看起來還在。因為程式暫停時收不到訊號，要 `fg` 讓它繼續，才會處理 TERM 訊號並結束。
- 講義的 Login shell 流程圖沒有寫清楚三個家目錄組態檔的優先順序。依 bash 手冊，順序是 `~/.bash_profile` → `~/.bash_login` → `~/.profile`，只會讀第一個存在的。
- `/etc/bash.bashrc` 是 Debian／Ubuntu 才有的檔名，CentOS／Fedora 對應的是 `/etc/bashrc`。

## 相關

- [[Shell Script/02 輸入輸出與第一支 Script|輸入輸出與第一支 Script]]
- [[主題/Linux 系統管理|Linux 系統管理]]
