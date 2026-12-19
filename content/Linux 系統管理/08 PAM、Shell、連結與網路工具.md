---
title: PAM、Shell、連結與網路工具
date: 2026-12-16
tags:
  - Linux
  - 網路
  - 指令
  - 網工班
draft: false
---

> Linux 系統管理課程 DAY 8-1、8-2 的重點整理。系列筆記：[[Linux 系統管理/07 開機流程、系統設定與程序管理|上一篇]]｜[[Linux 系統管理/09 排程、同步與網路服務|下一篇：排程、同步與網路服務]]｜主題頁：[[主題/Linux 系統管理|Linux 系統管理]]

## 今天學了什麼

DAY 8-1 學登入驗證機制 PAM、Shell 的設定檔、別名、硬連結和軟連結、傳訊息給其他使用者、`/dev/null` 這類特殊檔案，以及登出後工作還能繼續跑的 screen。DAY 8-2 學各種網路工具：連線、下載、測試、查詢、抓封包、掃描和監看流量。

## 重點整理（DAY 8-1）

### 1. PAM：統一的登入驗證

很多程式都需要驗證身分（login、ssh、su、sudo），與其每個程式自己寫，不如都交給 **PAM**。程式問 PAM「這個人可以進來嗎？」，PAM 依設定一關一關檢查，最後回答成功或失敗。

設定檔在 `/etc/pam.d/`，每個程式一個檔，每行四欄：

```
類別      控制旗標    模組                參數
auth     optional   pam_faildelay.so    delay=3000000
```

| 類別 | 檢查什麼 |
| --- | --- |
| `auth` | 你是誰（密碼對不對） |
| `account` | 帳號能不能用（過期、限制時段） |
| `session` | 登入前後要做的事（記錄、掛載家目錄） |
| `password` | 改密碼時的規則（長度、複雜度） |

| 控制旗標 | 成功時 | 失敗時 |
| --- | --- | --- |
| `required` | 繼續檢查 | 最後一定失敗，但會繼續跑完（不讓人知道是哪關失敗） |
| `requisite` | 繼續檢查 | **馬上**失敗結束 |
| `sufficient` | **馬上**成功結束（前面沒有 required 失敗的話） | 繼續檢查 |
| `optional` | 通常不影響結果 | 通常不影響結果 |
| `include` | 把另一個設定檔的規則整個拿進來 | |

常見模組：`pam_unix.so`（檢查 `/etc/shadow` 密碼）、`pam_pwquality.so`（密碼複雜度）、`pam_faillock.so`（輸錯太多次鎖帳號）、`pam_nologin.so`（有 `/etc/nologin` 時禁止一般使用者登入）。

### 2. Shell 的設定檔

登入方式不同，讀的設定檔也不同：

| 情況 | 例子 | 讀哪些設定檔 |
| --- | --- | --- |
| **Login shell**（完整登入） | 從登入畫面、`su - user` | `/etc/profile` → `~/.bash_profile` 或 `~/.profile` |
| **Non-login shell** | `su user`、在桌面開終端機 | `/etc/bash.bashrc` → `~/.bashrc` |

所以自訂的別名、環境變數通常寫在 `~/.bashrc`，而且 `~/.profile` 裡也會去讀 `~/.bashrc`。

### 3. 別名 alias

```bash
alias cls='clear'   # 建立
alias               # 列出全部
unalias cls         # 刪除
```

直接打的別名重新登入就不見了，要永久保留就寫進 `~/.bashrc`。別名的優先順序比一般指令高，例如 CentOS 的 `rm` 其實是 `rm -i` 的別名，所以 root 刪檔才會一直問。

### 4. 硬連結與軟連結

```bash
ln  原檔 硬連結名稱      # 硬連結
ln -s 原檔 軟連結名稱    # 軟連結（符號連結）
ls -li                  # 第一欄是 inode 號碼
```

| | 硬連結 | 軟連結 |
| --- | --- | --- |
| 原理 | 另一個檔名指向**同一個 inode** | 新的小檔案，內容是原檔的**路徑** |
| `ls -li` 看到 | inode 號碼和原檔一樣 | inode 不同，顯示 `-> 原檔` |
| 刪掉原檔後 | **還能讀**（資料還在，直到最後一個檔名被刪） | **失效**（找不到路徑） |
| 跨分割區 | 不行 | 可以 |
| 連結目錄 | 不行 | 可以 |

軟連結就像 Windows 的捷徑，平常用得比較多。

### 5. 傳訊息給其他使用者

```bash
write user        # 傳訊息給 user，Ctrl + D 結束
wall "10 分鐘後關機，請存檔登出"   # 廣播給所有線上使用者
mesg n            # 不接收訊息（root 的訊息還是收得到）
```

### 6. 特殊檔案

| 檔案 | 用途 | 例子 |
| --- | --- | --- |
| `/dev/null` | 黑洞，寫進去的東西都消失 | `ls /abc 2> /dev/null` 丟掉錯誤訊息 |
| `/dev/zero` | 無限多個 0 | `dd if=/dev/zero of=file bs=4M count=100` 做出 400MB 的空檔案 |
| `/dev/full` | 永遠是滿的 | 測試程式遇到「硬碟滿了」的反應 |

### 7. screen：登出後工作繼續跑

SSH 斷線時，在那個終端機裡跑的程式通常會一起被結束。用 `screen` 開一個視窗再跑，斷線後可以再接回去：

```bash
screen            # 開新視窗
# 在裡面跑很久的工作，然後按 Ctrl + a 再按 d 離開（工作繼續跑）
screen -ls        # 列出視窗
screen -r         # 接回去
```

`Ctrl + a` 之後的常用按鍵：`c` 開新視窗、`n`／`p` 下一個／上一個、`S` 上下分割、`|` 左右分割、`Tab` 切換分割區。

## 重點整理（DAY 8-2）

### 8. 連線與傳檔

| 工具 | 加密 | 用途 |
| --- | --- | --- |
| `ssh user@主機` | 有 | 遠端登入，也能直接執行一個指令：`ssh user@主機 cat /etc/hostname` |
| `scp` | 有 | 複製檔案：`scp file user@主機:~/`、`scp -r user@主機:~/dir ./` |
| `sftp` | 有 | 互動式傳檔，指令和 ftp 類似 |
| `telnet` | **沒有** | 現在主要拿來測試某個 port 有沒有開 |
| `ftp` | **沒有** | 傳檔，密碼是明文 |
| `wget` | 看網址 | 下載檔案：`wget -c 網址` 可以續傳 |

Windows 要連 Linux 可以用 PuTTY，或 Windows 10 以後內建的 `ssh` 指令。

### 9. 測試與查詢

```bash
ping -c 4 168.95.1.1         # 通不通
tracepath -n 168.95.1.1      # 經過哪些路由器
traceroute -I 168.95.1.1     # 同上，改用 ICMP
host www.yahoo.com           # 查 DNS
nslookup www.google.com 1.1.1.1   # 指定用哪台 DNS 查
whois google.com             # 網域註冊資訊
```

### 10. 看連線和 port

```bash
ss -antp      # 所有 TCP 連線，顯示是哪個程式
ss -anltp     # 只看正在等待連線（LISTEN）的 port
```

| 選項 | 意思 |
| --- | --- |
| `-a` | 全部 |
| `-n` | 不把 port 轉成服務名稱 |
| `-l` | 只看 LISTEN |
| `-t`／`-u` | 只看 TCP／UDP |
| `-p` | 顯示程式和 PID |

`ss` 是 `netstat` 的新版替代，選項幾乎一樣。常看到的狀態：`LISTEN`（等人連）、`ESTABLISHED`（連線中）、`TIME-WAIT`（剛關閉，等一下才會消失）。

### 11. 抓封包、掃描、監看流量

```bash
tcpdump -i ens33 -n udp port 53      # 只抓 DNS 封包
tcpdump -w dump.pcap                 # 存檔，可以用 Wireshark 開
nmap -p 20-80 192.168.0.100          # 掃描某台主機的 port
nmap -sn 192.168.0.1-100             # 找出網段裡有哪些主機
iftop -n -i ens33                    # 即時看誰在用流量
iperf3 -s                            # 測速：一台當伺服器
iperf3 -c 192.168.0.200              # 另一台連過去測
```

> nmap 掃描只能對**自己的主機或有授權的環境**做。未經同意掃描別人的主機，可能違反法律或對方的使用規定。

## 遇到的問題與解法

- 講義 screen 的快速鍵把 `S` 和 `|` 都寫成「水平切割」，其實 `S` 是**上下**分割、`|` 是**左右**分割。
- `wall` 的語法寫成 `wall 使用者帳號 [終端機]`，但 `wall` 是廣播給**所有人**，後面接的是訊息內容（或不接，直接打字）。
- 講義的網路工具範例會掃描或查詢真實的網站和公用 DNS，練習時建議換成自己虛擬機的 IP，尤其是 nmap。

## 相關

- [[封包分析/01 Wireshark 入門|Wireshark 入門]]：tcpdump 存下來的檔案可以用 Wireshark 分析
- [[封包分析/05 FTP 與 TCP|FTP 與 TCP]]：為什麼 ftp、telnet 不安全
- [[封包分析/07 封包實作與網路倫理|封包實作與網路倫理]]
- [[Linux 系統管理/05 帳號、群組與 sudo|帳號、群組與 sudo]]
