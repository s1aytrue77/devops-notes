---
title: while、until 迴圈與函式
date: 2026-12-15
tags:
  - Linux
  - Shell
  - 網工班
draft: false
---

> Shell Script 課程 DAY 3-1 的重點整理。系列筆記：[[Shell Script/04 變數處理、陣列與參數傳遞|上一篇：變數處理、陣列與參數傳遞]]｜[[Shell Script/06 常用指令與排程|下一篇：常用指令與排程]]｜主題頁：[[主題/Shell Script|Shell Script]]

## 今天學了什麼

`for` 適合「次數已知」的迴圈，而 `while`、`until` 適合「條件成立就一直做」的情況，例如選單、讀檔案、監控。這堂也學了 `continue`、`break` 控制迴圈，以及用函式（function）把重複的程式碼包起來，搭配 `return` 和 `local` 變數。

## 重點整理

### 1. while：條件成立就繼續

```bash
while [ 條件 ]
do
    指令
done
```

**範例：累加起始值到終止值**

```bash
#!/bin/bash
read -p "Start: " varStart
read -p "End: " varEnd
i=$varStart
sum=0
while [ $i -le $varEnd ]
do
    sum=$(( sum + i ))
    i=$(( i + 1 ))
done
echo "Number $varStart ~ $varEnd, Summary is $sum"
exit 0
```

**範例：一行一行讀檔案（模擬 nl 指令）**

```bash
#!/bin/bash
read -p "File name: " varFileName
no=1
while read txtLine
do
    echo -e "\t$no $txtLine"
    no=$(( no + 1 ))
done < "$varFileName"
exit 0
```

`done < 檔案` 把檔案接到整個迴圈的輸入，`read` 每次讀一行，讀完了就回傳失敗，迴圈自然結束。

**選單程式**是 while 加 case 最常見的組合：顯示選單 → 讀使用者的選擇 → case 判斷 → 選「離開」時改變條件讓迴圈結束。

### 2. until：條件成立就停止

跟 while 相反，**條件不成立時一直做，成立了才停**：

```bash
until [ 條件 ]
do
    指令
done
```

**範例：監控某個帳號登入**（可以丟到背景執行）

```bash
#!/bin/bash
watchAccount="user"
until who | grep -w "$watchAccount" &> /dev/null
do
    sleep 5
done
echo "WARNING: $watchAccount is Login."
exit 0
```

until 後面不一定要接 `[ ]`，任何指令都可以，看它的 exit code 決定。

### 3. 中斷迴圈：continue 與 break

| 指令 | 作用 |
| --- | --- |
| `continue` | 跳過這一輪剩下的程式，直接進入**下一輪** |
| `break` | 直接**結束整個迴圈**，跳到 `done` 後面繼續執行 |
| `exit n` | 結束整個 Script |
| `return n` | 結束函式，回到呼叫的地方 |

迴圈有兩層時，`continue` 和 `break` 只影響**最內層**的迴圈。要跳出兩層可以寫 `break 2`。

課堂用 `1.22.333.` 的階層列印比較：在內層 for 加 `continue`，點點都不會印出；加 `break`，每行只印一個數字就換行。

### 4. 函式（function）

把重複使用的程式碼包起來，取個名字，之後直接呼叫：

```bash
function FUNTIME()
{
    echo "Now time: $(date)"
}

echo "Check system time..."
FUNTIME          # 呼叫時不用加括號
```

- 函式要**先定義才能呼叫**，所以通常寫在 Script 前面。
- `function` 這個字可以省略，寫成 `FUNTIME() { ... }` 也可以。

### 5. return

`return n` 只能用在函式裡，會立刻結束函式並回傳 exit code（0～255），呼叫後用 `$?` 取得：

```bash
function FUN1()
{
    echo "Amy."
    return 111
    echo "Bob."      # 不會執行
}
FUN1
echo $?              # 111
```

要讓函式「回傳一個值」（例如計算結果），常見做法是在函式裡 `echo` 結果，呼叫時用 `$( )` 接住：`result=$(myAdd 3 5)`。

### 6. 全域變數與 local 變數

- 函式外面的變數是**全域**的，函式裡面可以直接讀取和修改。
- 在函式裡用 `local` 宣告的變數只在函式內有效，就算跟外面的變數同名，也不會影響外面。

```bash
function FUNTEST()
{
    varName="Bob"            # 改到全域的 varName
    local varEnd="exit"      # 只在函式內
    echo "FUN: $varMesg, $varName, $varEnd"
}
varMesg="Hello"; varName="Amy"; varEnd="bye"
echo "ORG: $varMesg, $varName, $varEnd"   # Hello, Amy, bye
FUNTEST                                   # Hello, Bob, exit
echo "FIN: $varMesg, $varName, $varEnd"   # Hello, Bob, bye
```

函式裡的變數**盡量都用 local**，避免不小心改到外面的變數。

### 7. 函式的參數

呼叫函式時後面接的值，在函式裡一樣用 `$1`、`$2`、`$#`、`$@` 取得（`$0` 還是 Script 名稱）：

```bash
function FUNADDER()
{
    [ -z "$2" ] && echo "No second parameter." && return 1
    echo "$1 + $2 = $(( $1 + $2 ))"
}
read -p "Number 1: " n1
read -p "Number 2: " n2
FUNADDER "$n1" "$n2"
```

**範例：用雜湊值驗證密碼**

講義的範例把正確密碼的 MD5 雜湊存在檔案裡，使用者輸入後算出雜湊再比對，這樣 Script 裡不用存明文密碼：

```bash
function md5comp()
{
    local inputHash=$(echo "$1" | md5sum | cut -d " " -f 1)
    local savedHash=$(cut -d " " -f 1 ./password.md5sum)
    [ "$inputHash" == "$savedHash" ] && echo "Confirm Password." || echo "Password do not match."
}
```

> MD5 已經不安全，這裡只是練習概念。實際系統的密碼會用加鹽的慢速雜湊（例如 Linux 的 `/etc/shadow` 用 SHA-512 或 yescrypt）。

## 遇到的問題與解法

- 講義對 `break` 的說明是「回到上層迴圈繼續」，比較精確的說法是「結束目前這層迴圈，從 `done` 後面繼續」。如果外面還有一層迴圈，看起來就像回到上層。
- 講義在函式裡的參數檢查用 `exit 1`，這會結束**整個 Script**，不只是函式。只想結束函式應該用 `return 1`。

## 相關

- [[Shell Script/04 變數處理、陣列與參數傳遞|變數處理、陣列與參數傳遞]]
- [[Shell Script/06 常用指令與排程|常用指令與排程]]
