---
title: 帳號、群組與 sudo
date: 2026-12-16
tags:
  - Linux
  - 帳號
  - 權限
  - 網工班
draft: false
---

> Linux 系統管理課程 DAY 5-1、5-2 的重點整理。系列筆記：[[Linux 系統管理/04 權限、延伸屬性與 ACL|上一篇]]｜[[Linux 系統管理/06 磁碟、檔案系統與 LVM|下一篇：磁碟、檔案系統與 LVM]]｜主題頁：[[主題/Linux 系統管理|Linux 系統管理]]

## 今天學了什麼

DAY 5-1 學帳號和群組的種類、記錄在哪些檔案，以及新增、修改、刪除帳號和群組。DAY 5-2 學查詢誰登入過系統、用 `su` 切換身分，以及用 `sudo` 只授權特定指令給別人。

## 重點整理（DAY 5-1）

### 1. 帳號的種類

| 種類 | UID | 說明 |
| --- | --- | --- |
| 超級使用者 root | 0 | 什麼都能做，盡量不要直接用 |
| 系統帳號 | 1～999 | 給服務用（網頁、郵件伺服器），不能登入 |
| 一般使用者 | 1000 以上 | 家目錄在 `/home/帳號` |

提示符號 `#` 表示 root、`$` 表示一般使用者。

**群組**：每個帳號一定有一個**主要群組**（建立檔案時用的群組，通常和帳號同名），另外可以加入很多**次要群組**。

```bash
id user         # 看 UID、主要群組、所有群組
groups user     # 只看加入了哪些群組
```

### 2. 帳號和群組記錄在哪裡

| 檔案 | 內容 | 誰能讀 |
| --- | --- | --- |
| `/etc/passwd` | 帳號資訊 | 所有人 |
| `/etc/shadow` | 密碼雜湊和期限 | 只有 root |
| `/etc/group` | 群組和成員 | 所有人 |
| `/etc/gshadow` | 群組密碼和管理員 | 只有 root |

`/etc/passwd` 一行一個帳號，用 `:` 分成 7 欄：

```
root:x:0:0:root:/root:/bin/bash
帳號:密碼:UID:GID:說明:家目錄:登入 Shell
```

密碼欄寫 `x` 表示真正的密碼在 `/etc/shadow`。`/etc/shadow` 有 9 欄，記錄密碼雜湊、上次修改日期、幾天要換、到期前幾天提醒、過期後寬限幾天等；密碼欄開頭是 `!` 表示帳號被鎖住。

### 3. 管理帳號

```bash
useradd -m -s /bin/bash user2   # 建立帳號、建家目錄、指定 bash
passwd user2                    # 設定密碼
passwd -e user3                 # 下次登入強制改密碼
usermod -L user4                # 鎖定帳號（-U 解鎖）
usermod -l user5 usera          # 改帳號名稱
usermod -aG group1 user2        # 加入次要群組（-a 不能漏，不然會蓋掉原本的群組）
userdel -r user6                # 刪除帳號和家目錄
chsh user2                      # 改登入 Shell
```

`useradd` 不加 `-m` 在 Ubuntu 不會建家目錄，Shell 也會是 `/bin/sh`，所以建帳號習慣加 `-m -s /bin/bash`。建家目錄時會把 `/etc/skel/` 裡的檔案（`.bashrc` 等）複製過去，預設值可以用 `useradd -D` 查。

### 4. 管理群組

```bash
groupadd group1                   # 建立群組
groupmod -n newname group1        # 改名
gpasswd -a user1 group1           # 加入一個成員
gpasswd -d user2 group1           # 移除成員
gpasswd -M user3,user4 group2     # 直接指定全部成員
gpasswd -A user1 group3           # 指定 user1 為群組管理員
groupdel group4                   # 刪除群組
```

- 群組管理員不用 root 權限，就能自己加減成員。
- `newgrp group1` 可以暫時把目前的主要群組換成 group1，之後建立的檔案就會屬於 group1，`exit` 回原本的。
- 新版 Ubuntu 移除了 `groupmems`，改用 `gpasswd` 或 `usermod`。

### 5. 實作：部門共用資料夾

```bash
# user1 建立只有 group1 能進去的目錄
mkdir /tmp/group1.dir
chown user1:group1 /tmp/group1.dir
chmod 770 /tmp/group1.dir
```

group1 的成員 user2 可以進去建檔案；不是成員的 user3 會被拒絕。再搭配 [[Linux 系統管理/04 權限、延伸屬性與 ACL|SGID]]（`chmod 2770`），裡面的新檔案就會自動屬於 group1。

## 重點整理（DAY 5-2）

### 6. 查詢誰在線上、誰登入過

| 指令 | 用途 | 資料來源 |
| --- | --- | --- |
| `whoami` | 我現在是誰 | |
| `users`、`who`、`w` | 現在誰在線上，`w` 還會顯示在做什麼 | |
| `last` | 最近的登入紀錄 | `/var/log/wtmp` |
| `lastb` | **登入失敗**的紀錄 | `/var/log/btmp` |
| `lastlog` | 每個帳號最後一次登入 | `/var/log/lastlog` |

`lastb` 很適合檢查有沒有人在暴力破解 SSH 密碼。

### 7. su：切換身分

| 寫法 | 效果 |
| --- | --- |
| `su user2` | 換成 user2，但**環境不變**（還在原本的目錄、用原本的環境變數） |
| `su - user2` | **完整登入** user2，會到 user2 的家目錄、載入 user2 的設定 |
| `su -` | 切換成 root（要輸入 **root 的密碼**） |
| `su - root -c "ls /root"` | 用 root 執行一個指令就回來 |

### 8. sudo：只授權需要的指令

`su` 的問題是：要把 root 的密碼告訴別人，而且拿到就什麼都能做。`sudo` 可以：

- 輸入**自己的**密碼就能執行，不用知道 root 密碼
- 只授權特定指令
- 每次使用都有紀錄

```bash
sudo apt update     # 用 root 權限執行
sudo -l             # 看自己被授權了什麼
```

授權設定在 `/etc/sudoers`，**一定要用 `visudo` 編輯**，它會檢查語法，寫錯不會存，避免把自己鎖在外面。

```
誰     從哪台主機=(用誰的身分)  可以執行什麼
root   ALL=(ALL:ALL)           ALL
%sudo  ALL=(ALL:ALL)           ALL                    # % 開頭是群組
user2  ALL=(root)              /bin/mkdir             # 只能用 root 身分 mkdir
user2  ALL=(root)              /bin/passwd, !/bin/passwd root   # 可以改別人密碼，但不能改 root 的
```

Ubuntu 安裝時建立的第一個帳號會在 `sudo` 群組裡，所以可以直接 `sudo`；後來建立的帳號不在群組裡，會出現 `is not in the sudoers file`。

### 9. 補充：列出所有帳號和群組

```bash
cut -d ":" -f 1 /etc/passwd   # 所有帳號
cut -d ":" -f 1 /etc/group    # 所有群組
compgen -u                    # bash 內建的寫法
```

## 遇到的問題與解法

- 講義把帳號加入群組寫成 `usermod -a user2 -G group1`，雖然能動，但一般寫法是 `usermod -aG group1 user2`，也比較不會看錯。
- `gpasswd` 的語法說明寫成 `passwd [選項] 群組名稱`，少了一個 `g`。
- DAY 5-2 查群組成員的範例寫 `groups -lg group1`，應該是 `groupmems -lg group1`。
- 講義用 `sudo` 時用到的練習密碼都是很短的數字，只適合在虛擬機練習，正式環境要用長密碼。

## 相關

- [[Linux 系統管理/04 權限、延伸屬性與 ACL|權限、延伸屬性與 ACL]]
- [[Linux 系統管理/08 PAM、Shell、連結與網路工具|PAM、Shell、連結與網路工具]]：登入驗證是 PAM 在處理
