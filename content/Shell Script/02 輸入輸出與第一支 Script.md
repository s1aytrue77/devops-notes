---
title: 輸入輸出、引號與第一支 Script
date: 2026-12-15
tags:
  - Linux
  - Shell
  - 網工班
draft: false
---

> Shell Script 課程 DAY 1-2 的重點整理。系列筆記：[[Shell Script/01 bash 基礎與變數|上一篇：bash 基礎與變數]]｜[[Shell Script/03 條件判斷與 for 迴圈|下一篇：條件判斷與 for 迴圈]]｜主題頁：[[主題/Shell Script|Shell Script]]

## 今天學了什麼

每個程式都有一個輸入、兩個輸出，學會把它們「轉向」到檔案或其他地方，是寫 Script 的基本功。這堂也學了三種引號的差別、用 `;`、`&&`、`||` 串指令，最後寫出第一支 Script，並學會用 exit code 判斷程式有沒有成功。

## 重點整理

### 1. 標準輸入與輸出

| 編號 | 名稱 | 預設 |
| --- | --- | --- |
| 0 | 標準輸入 stdin | 鍵盤 |
| 1 | 標準輸出 stdout | 螢幕 |
| 2 | 標準錯誤輸出 stderr | 螢幕 |

正確結果和錯誤訊息都印在螢幕上，但其實是兩條不同的管道，所以可以分開處理。

### 2. 轉向（Redirection）

| 符號 | 作用 |
| --- | --- |
| `>` | 輸出寫入檔案（覆蓋） |
| `>>` | 輸出附加到檔案後面 |
| `2>` | 錯誤訊息寫入檔案 |
| `2>>` | 錯誤訊息附加到檔案 |
| `&>` 或 `> 檔案 2>&1` | 正確和錯誤都寫進同一個檔案 |
| `&>>` | 正確和錯誤都附加到同一個檔案 |
| `<` | 從檔案讀取輸入 |
| `<< END` | Here Document：把接下來直到 `END` 的文字當作輸入 |

```bash
# 找 /etc 裡 5 分鐘內被讀過的檔案，結果和錯誤分開存
find /etc -amin -5 > find_it.txt 2> find_error.txt

# 錯誤訊息直接丟掉
cd /ETC 2> /dev/null

# 用 Here Document 寫一個多行檔案
cat > note.txt << "END"
第一行
第二行
END

# tee：同時顯示在螢幕又存進檔案（-a 是附加）
ls -l /boot | tee boot.txt
```

`/dev/null` 是「黑洞」，丟進去的東西都會消失，常用來隱藏不想看的輸出。

### 3. echo

```bash
echo -n "不換行"
echo -e "第一行\n\t第二行縮排"    # -e 才會解讀跳脫字元
```

常用跳脫字元：`\n` 換行、`\t` Tab、`\a` 嗶聲、`\r` 回到行首、`\c` 停止輸出、`\e` 是 ESC 字元，可以用來上顏色：

```bash
echo -e "\e[31m紅色字\e[0m"   # \e[0m 是恢復預設顏色
```

### 4. 三種引號

| 引號 | 行為 | 例子（`color=Blue`） |
| --- | --- | --- |
| 單引號 `' '` | 完全照字面，**不解讀任何東西** | `echo 'Color is $color'` → `Color is $color` |
| 雙引號 `" "` | 會解讀 `$變數`、`\` 跳脫、反引號 | `echo "Color is $color"` → `Color is Blue` |
| 反引號 `` ` ` `` 或 `$( )` | 裡面當作**指令先執行**，把結果放進來 | `echo "Now is $(date)"` |

建議用 `$( )` 取代反引號，比較好讀，也可以巢狀使用。

變數裡有空格時一定要加引號：`myName=Eric Brooks` 會被當成「設定 myName=Eric 然後執行 Brooks 指令」而出錯，要寫成 `myName="Eric Brooks"`。

### 5. 串接指令

| 符號 | 意思 |
| --- | --- |
| `;` | 依序執行，不管前一個成功或失敗 |
| `&&` | 前一個**成功**才執行下一個 |
| `\|\|` | 前一個**失敗**才執行下一個 |

```bash
date ; cal
ls -l .bashrc && echo "檔案存在"
cat /etc/password || echo "Not exist."
```

判斷技巧：由左往右看，每個指令執行完會有成功或失敗的結果，`&&` 和 `||` 只看「緊鄰左邊那個結果」決定要不要執行右邊。

### 6. 什麼是 Shell Script

- 把一連串指令寫進一個檔案，不用編譯，由 Shell 一行一行直譯執行。
- 可以包含指令、變數、流程控制（`if`、`case`、`for`、`while`）。
- 用途：簡化重複工作（建立帳號、批次處理資料）、簡化複雜工作（統計流量、產生報表）、搭配排程自動執行（備份、監控）。

**一支好的 Script 應該有**：

```bash
#!/bin/bash
# Description: 這支程式做什麼、怎麼用
# Author: 作者
# Version: v1.01 修正了什麼
#          v1.00 第一版

varServer="example.com"   # 變數名稱要有意義，並註解用途

echo "Hello World!"
exit 0
```

- 第一行 `#!/bin/bash`（shebang）告訴系統要用哪個程式來執行這個檔案。
- 檔名用 `.sh` 結尾、適當縮排、變數用到前先宣告。
- 進階建議：存取變數時加上雙引號、函式裡的變數用 `local`、用 `[[ ]]` 取代 `[ ]`、加上 `set -o nounset`（用到沒定義的變數就停止）和 `set -o errexit`（指令出錯就停止）。

### 7. 執行 Script 的方式

| 方式 | 需要的權限 | 例子 |
| --- | --- | --- |
| 交給 bash 執行 | 只要 `r` | `bash ./hello.sh` |
| 直接執行 | 要 `r` 和 `x` | `chmod +x hello.sh` 後 `./hello.sh` |

直接打 `hello.sh` 會說找不到指令，因為目前目錄不在 `$PATH` 裡，要寫 `./hello.sh`。

### 8. read：從鍵盤讀入

```bash
read myName                              # 讀一行存進 myName
read -p "What's your nickname: " nick    # -p 顯示提示文字
read -sp "Password: " myPass             # -s 輸入時不顯示
read -n 1 -p "按任意鍵..." key           # -n 1 只讀一個字元
read -t 10 -p "10 秒內輸入: " ans        # -t 逾時秒數
```

### 9. Exit Code（結束狀態碼）

每個指令執行完都會回傳一個數字，用 `echo $?` 查看上一個指令的結果：

| 代碼 | 意思 |
| --- | --- |
| 0 | 成功 |
| 1 | 一般錯誤 |
| 2 | 指令用法或語法錯誤 |
| 126 | 找到了但不能執行（沒有執行權限，或不是執行檔） |
| 127 | 找不到指令 |
| 130 | 被 `Ctrl + C` 中斷（128 ＋ 訊號 2） |

Script 裡用 `exit 數字` 自訂回傳值，`exit` 之後的程式碼都不會執行。習慣上成功回 0。

### 10. cat 與 tac

```bash
cat -n 檔案               # 加行號
cat -b 檔案               # 加行號，但空白行不編號
cat a.txt b.txt > c.txt   # 合併檔案
tac 檔案                  # 反過來，從最後一行印到第一行
```

**範例：輸入檔名，存在就印出內容，不存在就提示**

```bash
#!/bin/bash
read -p "Please enter filename: " varFilename
cat "$varFilename" 2> /dev/null || echo "The $varFilename file does not exist!"
exit 0
```

## 遇到的問題與解法

- 講義的寄信範例寫 `mail -s $mailSubject -u $mailAddress`，但 `-u` 在 mail 指令裡是「讀取某個使用者的信箱」，不是收件人。應該寫成 `mail -s "$mailSubject" "$mailAddress"`，主旨有空格時也要加引號。
- 講義說 `\e` 是「將此後啟用跳脫字元」，其實 `\e` 代表 ESC 字元（ASCII 27），最常用來組合終端機的顏色控制碼。
- 在指令列直接打 `echo "Hello World!"` 會出錯，但寫在 Script 裡正常。這是因為互動模式下 `!` 會觸發歷史展開，Script 裡預設沒有開啟這個功能。用單引號 `'Hello World!'` 就不會有問題。

## 相關

- [[Shell Script/01 bash 基礎與變數|bash 基礎與變數]]
- [[Shell Script/03 條件判斷與 for 迴圈|條件判斷與 for 迴圈]]
