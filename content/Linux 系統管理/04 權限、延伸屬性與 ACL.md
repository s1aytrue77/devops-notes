---
title: 權限、延伸屬性與 ACL
date: 2026-12-16
tags:
  - Linux
  - 權限
  - 網工班
draft: false
---

> Linux 系統管理課程 DAY 4-1、4-2 的重點整理。系列筆記：[[Linux 系統管理/03 vim、網路設定與套件安裝|上一篇]]｜[[Linux 系統管理/05 帳號、群組與 sudo|下一篇：帳號、群組與 sudo]]｜主題頁：[[主題/Linux 系統管理|Linux 系統管理]]

## 今天學了什麼

Linux 的權限有四層：**基本權限（rwx）**、**延伸屬性**、**特殊權限（SUID、SGID、SBIT）**、**ACL**。後面三種都是用來補基本權限不夠細的地方。最後補充了 SELinux。

| 權限 | 解決什麼問題 |
| --- | --- |
| 基本權限 | 擁有者、群組、其他人各自能不能讀、寫、執行 |
| 延伸屬性 | 連 root 都不能改的鎖定、只能增加不能刪除 |
| 特殊權限 | 執行時暫時變成別的身分、共用目錄 |
| ACL | 要額外開權限給「特定某幾個人或群組」 |

## 重點整理（DAY 4-1）

### 1. 看懂 `ls -l`

```
-rw-r--r--  1  root  root  7  Apr 13 11:48  /etc/hostname
│└┬┘└┬┘└┬┘     └┬─┘  └┬─┘
│ u   g   o    擁有者 群組
檔案種類
```

| 第一個字 | 檔案種類 |
| --- | --- |
| `-` | 一般檔案 |
| `d` | 目錄 |
| `l` | 符號連結 |
| `b`／`c` | 區塊裝置（硬碟）／字元裝置（終端機） |
| `s`／`p` | socket／管線 |

### 2. r、w、x 對檔案和目錄的意思不一樣

| 權限 | 數字 | 對檔案 | 對目錄 |
| --- | --- | --- | --- |
| r | 4 | 讀取內容 | 列出裡面有哪些檔案 |
| w | 2 | 修改內容 | 在裡面**新增、刪除、改名**檔案 |
| x | 1 | 執行 | **進入**目錄（`cd`） |

> 能不能刪除一個檔案，看的是**目錄**有沒有 w，不是檔案本身。

### 3. 修改權限、擁有者、群組

```bash
chmod u-x file          # 擁有者拿掉執行
chmod a+x file          # 所有人加上執行
chmod u=rx,g=r,o= file  # 直接指定
chmod 755 dir           # 數字：7=rwx、5=r-x、5=r-x
chmod 640 file          # 6=rw-、4=r--、0=---
chmod -R 755 dir        # 目錄底下全部套用

chown user file         # 改擁有者
chown user:group file   # 擁有者和群組一起改
chgrp group file        # 只改群組
```

### 4. umask：新檔案的預設權限

新建立的檔案和目錄，權限是「最大值」扣掉 umask：

| | 最大值 | root（umask 0022） | 一般使用者（umask 0002） |
| --- | --- | --- | --- |
| 檔案 | 666 | 644 `rw-r--r--` | 664 `rw-rw-r--` |
| 目錄 | 777 | 755 `rwxr-xr-x` | 775 `rwxrwxr-x` |

檔案的最大值是 666，因為新檔案**預設不給執行權限**，要自己 `chmod +x`。

### 5. 延伸屬性（隱藏權限）

由檔案系統（例如 ext4）提供，`ls -l` 看不到，要用 `lsattr` 查、`chattr` 設定。**連 root 也會被擋住**。

| 屬性 | 效果 |
| --- | --- |
| `a` | 只能**附加**內容，不能覆蓋、刪除、改名（適合日誌檔） |
| `i` | **完全鎖定**，不能改、不能刪、不能改名 |
| `A` | 不更新存取時間 |
| `S` | 修改內容馬上寫入硬碟 |

```bash
chattr +a log.txt
echo "new" > log.txt     # 失敗：不能覆蓋
echo "add" >> log.txt    # 成功：可以附加
chattr +i important.conf # 鎖起來，root 也刪不掉
chattr -i important.conf # 解鎖
lsattr important.conf
```

## 重點整理（DAY 4-2）

### 6. 特殊權限

在基本權限的 x 位置上多一個標記，用數字表示時是**最前面多一位**：

| 特殊權限 | 數字 | 位置 | 效果 | 系統裡的例子 |
| --- | --- | --- | --- | --- |
| **SUID** | 4 | 擁有者的 x → `s` | 執行時用**檔案擁有者**的身分 | `/usr/bin/passwd`（一般人改密碼要寫入 root 才能寫的 `/etc/shadow`） |
| **SGID** | 2 | 群組的 x → `s` | 用在目錄：裡面新建的檔案**群組自動跟目錄一樣** | 部門共用資料夾 |
| **SBIT** | 1 | 其他人的 x → `t` | 用在目錄：大家都能寫，但**只能刪自己的檔案** | `/tmp` |

```bash
chmod u+s file    # 或 chmod 4755 file
chmod g+s dir     # 或 chmod 2775 dir
chmod o+t dir     # 或 chmod 1777 dir
```

> SUID 很危險：課堂上把 `cat` 加上 SUID，一般使用者就能 `cat /etc/shadow` 看到密碼雜湊。練習完一定要 `chmod u-s` 拿掉。

### 7. ACL：給特定的人額外權限

基本權限只有「一個擁有者、一個群組、其他人」三格。如果要多給**某一個人**讀取權限，ACL 可以做到，而且不影響原本的權限。

```bash
setfacl -m u:user:r-- file      # 給帳號 user 讀取
setfacl -m g:sales:rw- file     # 給群組 sales 讀寫
setfacl -x g:sales file         # 拿掉 sales 這一條
setfacl -b file                 # 拿掉全部 ACL
getfacl file                    # 查看
```

- 有設 ACL 的檔案，`ls -l` 權限最後會多一個 `+`：`-rw-------+`
- **mask** 是 ACL 的上限，`setfacl -m m::--- file` 可以一次把所有 ACL 的權限壓到零，但 ACL 設定還保留著。
- **default ACL**（`setfacl -m d:u:user:rwx dir`）設在目錄上，之後在裡面新建的檔案會自動繼承。

### 8. 補充：SELinux

SELinux 是**強制存取控制（MAC）**，通過基本權限之後還要再過一關，**就算是 root 也可能被擋**。

- 每個檔案、程序、port 都有一個**標籤（context）**，例如 `system_u:object_r:etc_t:s0`，規則決定哪種程序可以碰哪種標籤。
- CentOS、RHEL、Fedora 預設開啟；Ubuntu、Debian 預設關閉（用的是 AppArmor）。

| 模式 | 意思 |
| --- | --- |
| Enforcing | 強制執行，違規就擋下並記錄 |
| Permissive | 不擋，只記錄（除錯用） |
| Disabled | 關閉 |

```bash
getenforce                 # 目前模式
setenforce 0               # 暫時改成 Permissive
ls -Z /etc/passwd          # 看檔案的標籤
ps -eZ | grep sshd         # 看程序的標籤
restorecon -v /etc/passwd  # 把標籤恢復成預設
```

服務明明設定正確卻起不來時，可以查 `/var/log/audit/audit.log` 裡的 `denied`，很可能是 SELinux 擋的。

## 遇到的問題與解法

- 講義 umask 範例用 root 建立 `umask.rootfile`，但輸出寫成 `umask.userfile`，是範例的筆誤。
- 講義寫 `vim /etc/fstable`，正確檔名是 `/etc/fstab`。
- 練習題 8、9 的目錄是 `d------rwx`：如果你是擁有者，Linux 只看擁有者那一格（`---`），**不會**因為其他人有 rwx 就讓你進去。權限是由上往下比對、符合第一個就停，不是加總。

## 相關

- [[Linux 系統管理/05 帳號、群組與 sudo|帳號、群組與 sudo]]：權限要搭配帳號和群組一起用
- [[主題/Kali Linux|Kali Linux（資訊安全實務）]]
