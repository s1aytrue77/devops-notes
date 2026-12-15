---
title: 條件判斷、for 迴圈與數值計算
date: 2026-12-15
tags:
  - Linux
  - Shell
  - 網工班
draft: false
---

> Shell Script 課程 DAY 2-1 的重點整理。系列筆記：[[Shell Script/02 輸入輸出與第一支 Script|上一篇：輸入輸出與第一支 Script]]｜[[Shell Script/04 變數處理、陣列與參數傳遞|下一篇：變數處理、陣列與參數傳遞]]｜主題頁：[[主題/Shell Script|Shell Script]]

## 今天學了什麼

Script 要能「判斷」才有用。這堂學了用 `test`（或 `[ ]`）檢查檔案和比較數值，用 `if`、`case` 做分支，用 `for` 跑迴圈，還有 `expr`、`let`、`$(( ))` 三種計算方式，以及除錯模式。

## 重點整理

### 1. test 與 [ ]

`test` 不會印出任何東西，只會用 exit code 告訴你結果：**0 是成立，1 是不成立**。`[ 條件 ]` 是 `test` 的另一種寫法，**中括號內側一定要有空格**。

**檔案檢查**：

| 寫法 | 成立的條件 |
| --- | --- |
| `-e 路徑` | 存在（檔案或目錄都算） |
| `-f 路徑` | 是一般檔案 |
| `-d 路徑` | 是目錄 |
| `-r`／`-w`／`-x 路徑` | 可讀／可寫／可執行 |
| `A -nt B` | A 比 B 新 |
| `A -ot B` | A 比 B 舊 |
| `A -ef B` | A 和 B 是同一個檔案（硬連結） |

**字串檢查**：

| 寫法 | 成立的條件 |
| --- | --- |
| `-z 字串` | 是空字串 |
| `-n 字串` | 不是空字串 |
| `A == B`、`A != B` | 字串相等、不相等 |
| `A \< B`、`A \> B` | 依字典順序比較（要加 `\`，不然會被當成轉向） |

**數字比較**（只能用這組英文縮寫）：

| 寫法 | 意思 |
| --- | --- |
| `-eq` | 等於（equal） |
| `-ne` | 不等於（not equal） |
| `-gt`／`-ge` | 大於／大於等於 |
| `-lt`／`-le` | 小於／小於等於 |

**多個條件**：在 `[ ]` 裡用 `-a`（且）、`-o`（或）；或寫成兩個 `[ ]` 用 `&&`、`||` 串起來。

```bash
[ -f /etc/hosts -a -x /bin/bash ]
[ -f /etc/hosts ] && [ -x /bin/bash ]
echo $?    # 0
```

### 2. if

```bash
if [ 條件 ]
then
    指令
elif [ 條件 ]
then
    指令
else
    指令
fi
```

**範例：包子價格判斷**（15 元以下買 10 個、15～19 元買 5 個、20 元以上不買）

```bash
#!/bin/bash
read -p "Today bun price: " varPrice
if [ "$varPrice" -ge 20 ]; then
    echo "Do not buy."
elif [ "$varPrice" -ge 15 ]; then
    echo "Buy 5 buns."
else
    echo "Buy 10 buns."
fi
exit 0
```

`then` 可以和 `if` 寫在同一行，中間用 `;` 隔開。

### 3. case

一個值要對照很多種可能時，`case` 比一堆 `elif` 清楚：

```bash
case $變數 in
    樣式1 )
        指令
        ;;
    樣式2|樣式3 )
        指令
        ;;
    * )
        其他情況
        ;;
esac
```

樣式可以用萬用字元：`[12345]`、`[[:upper:]]`（大寫字母）、`[[:lower:]]`、`[[:digit:]]`、`1|3|5`（任一個）。

**範例：判斷今天是不是上班日**

```bash
#!/bin/bash
case $(date +%u) in
    [12345] ) echo "Today is $(date +%A), a work day." ;;
    [67] )    echo "Today is $(date +%A), a holiday." ;;
esac
exit 0
```

### 4. 路徑分析

```bash
dirname /etc/network/interfaces    # /etc/network
basename /etc/network/interfaces   # interfaces
```

### 5. 除錯模式

```bash
bash -x ./script.sh   # 每行執行前先印出「展開後」的指令（前面有 +）
bash -v ./script.sh   # 讀到哪行就印出哪行原始碼
set -x                # 在目前的 Shell 或 Script 中間開啟除錯
set +x                # 關閉
```

`-x` 最實用，可以看到變數被換成什麼值，很容易找出錯在哪一行。

### 6. for 迴圈

**寫法一：逐一取出清單裡的值**

```bash
for x in Hubert David Albert Travis
do
    echo "My favorite teacher: $x"
done
```

清單也可以是變數（以空白分開）、`{1..5}`、萬用字元（`*.txt`）或指令結果（`$(ls)`）。

**寫法二：C 語言風格**

```bash
# 印出 1 到 100，每 10 個換一行
for (( x=1 ; x<=100 ; x++ ))
do
    echo -n -e "$x\t"
    (( x % 10 == 0 )) && echo ""
done
```

### 7. 數值計算

bash 的變數預設是字串，要計算得用下面的方法：

| 方法 | 結果在哪 | 例子 |
| --- | --- | --- |
| `expr` | 印在螢幕上 | `expr 4 + 9` → 13（運算子前後要有空格，`*` 要寫成 `\*`） |
| `let` | 存進變數，不印出 | `let myCalc=12/4` → myCalc 是 3 |
| `$(( ))` | 展開成數值，最常用 | `echo $((1+2))`、`sum=$((a+b))` |
| `(( ))` | 只做計算或比較，看 exit code | `(( a > b )) && echo "a 比較大"` |

注意 bash 只能做**整數**運算，`7/2` 會得到 3。要算小數可以用 `bc`：`echo "scale=2; 7/2" | bc`。

### 8. sleep

```bash
sleep 5     # 暫停 5 秒（預設單位是秒）
sleep 2m    # 2 分鐘，h 是小時、d 是天
```

**範例：印 1 到 1000，每 100 個嗶一聲並停 3 秒**

```bash
for (( x=1 ; x<=1000 ; x++ ))
do
    echo -n -e "$x\t"
    (( x % 10 == 0 )) && echo ""
    (( x % 100 == 0 )) && echo -e "\a" && sleep 3
done
```

## 遇到的問題與解法

- 講義在「字串比較」那頁把 `-eq`、`-ne` 也列進去，在「數字比較」那頁把 `<`、`>` 也列進去，這兩個寫反了。在 `test`／`[ ]` 裡，`-eq`、`-lt` 這組是**數字**比較，`==`、`\<` 這組是**字串**比較。所以 `test 99 \< 100` 的結果是 1（不成立），因為字串比較時 "9" 排在 "1" 後面；要比數字得寫 `test 99 -lt 100`。
- 講義說 `(( ))` 計算後「值為 0 回傳 0、值非 0 回傳 1」，剛好相反。`(( ))` 是**結果不是 0 才算成立**，回傳 0；結果是 0 時回傳 1。所以 `(( 5 > 3 ))` 的 exit code 是 0。
- `expr 9 * 8` 會出現語法錯誤，因為 `*` 會先被 Shell 展開成目前目錄的檔名，要寫 `expr 9 \* 8`。
- 變數沒有值時，`[ -z $var ]` 寫法容易出錯，養成加雙引號的習慣：`[ -z "$var" ]`。

## 相關

- [[Shell Script/02 輸入輸出與第一支 Script|輸入輸出與第一支 Script]]
- [[Shell Script/05 while、until 與函式|while、until 與函式]]
