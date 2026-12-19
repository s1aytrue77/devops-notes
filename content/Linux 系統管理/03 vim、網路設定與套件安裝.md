---
title: vim、網路設定與套件安裝
date: 2026-12-16
tags:
  - Linux
  - vim
  - 網路
  - 網工班
draft: false
---

> Linux 系統管理課程 DAY 3-1、3-2 的重點整理。系列筆記：[[Linux 系統管理/02 終端機、目錄與檔案操作|上一篇]]｜[[Linux 系統管理/04 權限、延伸屬性與 ACL|下一篇：權限、延伸屬性與 ACL]]｜主題頁：[[主題/Linux 系統管理|Linux 系統管理]]

## 今天學了什麼

DAY 3-1 學文字編輯器 vim、比較檔案差異、網路測試工具，以及三種管理網路設定的方式（直接下指令、netplan、NetworkManager）。DAY 3-2 學三種安裝套件的方式，以及 apt、yum／dnf 怎麼更新系統。

## 重點整理（DAY 3-1）

### 1. 為什麼要學文字介面的編輯器

Linux 的服務幾乎都靠**文字設定檔（組態檔）**控制，而伺服器和雲端主機通常只有文字終端機可以用，所以一定要會一套文字編輯器。常見的有 **nano**（簡單，畫面下方有提示）和 **vim**（功能強，要記按鍵）。

### 2. vim 的模式

| 模式 | 怎麼進入 | 用途 |
| --- | --- | --- |
| 一般模式 | 開檔預設、任何時候按 `Esc` | 移動游標、刪除、複製、貼上 |
| 編輯模式 | `i`、`a`、`o` | 打字 |
| 命令模式 | `:` | 存檔、離開、設定 |
| 搜尋模式 | `/字串` | 往下找，`n` 下一個、`N` 上一個 |
| 選取模式 | `v`（字元）、`V`（整行）、`Ctrl + v`（區塊） | 圈選後再刪除或複製 |

| 常用操作 | 按鍵 |
| --- | --- |
| 存檔／離開／存檔並離開／不存檔離開 | `:w`／`:q`／`:wq`／`:q!` |
| 刪除一行／複製一行／貼上 | `dd`／`yy`／`p` |
| 復原／重做 | `u`／`Ctrl + r` |
| 跳到第一行／最後一行 | `gg`／`G` |

常用設定可以寫進家目錄的 `~/.vimrc`，每次開 vim 都會套用：

```vim
set nu      " 顯示行號
set ts=4    " Tab 寬度 4
set hls     " 搜尋結果反白
```

### 3. 比較檔案與轉換字元

```bash
diff doc1.a doc1.b        # 比較兩個檔案，a=新增、d=刪除、c=變更
diff -u doc1.a doc1.b     # Git 也在用的統一格式
vimdiff doc1.a doc1.b     # 用 vim 並排、上色比較

echo 'hello' | tr 'a-z' 'A-Z'   # 小寫轉大寫
tr -d '\n' < doc.tr             # 刪除所有換行
dos2unix file                   # Windows 換行（CRLF）轉成 Linux（LF）
```

從 Windows 複製過來的 Script 常常因為換行符號是 `\r\n` 而執行失敗，用 `dos2unix` 轉一下就好。

### 4. 網路測試工具

```bash
ping -c 4 8.8.8.8          # 測試 4 次就停（Linux 的 ping 預設不會停）
tracepath -n 8.8.8.8       # 看經過哪些路由器，-n 不查主機名稱
nslookup google.com        # 查網域對應的 IP（正解），也可以反過來查（反解）
```

### 5. 用指令直接改網路設定

**優點**：馬上生效、不用重啟服務。**缺點**：重開機就不見了，適合臨時測試。

| 用途 | 舊的 net-tools | 新的 iproute2（建議） |
| --- | --- | --- |
| 看 IP | `ifconfig` | `ip address show` |
| 看網卡 | `ifconfig -a` | `ip link show` |
| 看路由 | `route -n` | `ip route show` |
| 關閉／啟用網卡 | `ifconfig ens33 down`／`up` | `ip link set ens33 down`／`up` |
| 加 IP | `ifconfig ens33 192.168.0.10/24` | `ip address add 192.168.0.10/24 dev ens33` |
| 加預設閘道 | `route add default gw 192.168.0.1` | `ip route add default via 192.168.0.1` |

新版 Ubuntu、CentOS 已經沒有預設安裝 net-tools，所以要習慣用 `ip`。DNS 伺服器寫在 `/etc/resolv.conf` 的 `nameserver` 那一行。

### 6. 用網路管理套件改設定（永久）

填好設定檔再套用，重開機也會保留。不同發行版用的工具不同：

| 工具 | 用在哪裡 | 設定檔 |
| --- | --- | --- |
| **netplan** | Ubuntu 17.10 以後 | `/etc/netplan/*.yaml` |
| **NetworkManager（nmcli）** | CentOS、RHEL | `/etc/NetworkManager/system-connections/` |
| ifupdown | 舊版 Ubuntu、Debian | `/etc/network/interfaces` |

**netplan 設定固定 IP**（Ubuntu 22.04 以後的寫法）：

```yaml
network:
  version: 2
  ethernets:
    ens33:
      dhcp4: no
      addresses:
        - 192.168.0.10/24
      routes:
        - to: default
          via: 192.168.0.1
      nameservers:
        addresses:
          - 8.8.8.8
```

寫完執行 `netplan apply`。YAML 是用**縮排**表示層級，空格數不對就會出錯，而且不能用 Tab。

**nmcli 設定固定 IP**（CentOS Stream）：

```bash
nmcli connection                                  # 列出連線設定
nmcli connection modify ens160 ipv4.method manual \
  ipv4.addresses 192.168.0.20/24 ipv4.gateway 192.168.0.1 \
  ipv4.dns 8.8.8.8
nmcli connection up ens160                        # 套用
nmcli connection modify ens160 ipv4.method auto \
  ipv4.addresses "" ipv4.gateway "" ipv4.dns ""   # 改回 DHCP
```

不想記指令可以用 `nmtui`，是文字版的選單介面。

## 重點整理（DAY 3-2）

### 7. 什麼是套件

套件（Package）是一個打包好的檔案，裡面有程式、設定檔、函式庫、說明文件。有些套件需要先裝別的套件才能用，這叫**相依性（dependencies）**。

### 8. 三種安裝方式

| 方式 | 怎麼做 | 優點 | 缺點 |
| --- | --- | --- | --- |
| 原始碼編譯 | 下載 tarball → `./configure` → `make` → `make install` | 可以選版本、可以改原始碼 | 要裝編譯工具，耗時耗資源 |
| 預編譯安裝包 | 下載 `.deb` 或 `.rpm` 直接裝 | 不用編譯，可離線安裝 | 缺少的相依套件要自己找 |
| 輔助安裝工具 | `apt install`、`dnf install` | 自動下載、自動處理相依性 | 相依的套件全部都會被裝進來 |

### 9. 兩大套件系統

| | Debian 系（Ubuntu） | Red Hat 系（CentOS） |
| --- | --- | --- |
| 安裝包 | `.deb` | `.rpm` |
| 低階工具 | `dpkg -i`、`dpkg -r`、`dpkg -l` | `rpm -i`、`rpm -e`、`rpm -qa` |
| 高階工具 | `apt` | `yum`（CentOS 8 起是 `dnf`） |
| 套件來源設定 | `/etc/apt/sources.list.d/ubuntu.sources` | `/etc/yum.repos.d/*.repo` |

```bash
# Ubuntu
apt update               # 更新套件清單（安裝前先做）
apt search nsnake        # 搜尋
apt show nsnake          # 看說明
apt install nsnake       # 安裝
apt remove nsnake        # 移除
apt list --upgradable    # 看有哪些可以更新
apt upgrade              # 更新所有套件
apt clean                # 清掉下載快取

# CentOS
dnf check-update
dnf install 套件
dnf remove 套件
dnf upgrade
dnf clean all
```

DNF 是新一代的 YUM，指令幾乎一樣，但速度更快、用的記憶體更少，移除套件時會順便清掉不需要的相依套件。

## 遇到的問題與解法

- 講義「如何在清空後恢復網路」的例子寫 `ip route add 192.168.1.20/24 dev ens33`，但路由要寫**網段**，應該是 `192.168.1.0/24`；寫主機 IP 加 `/24`，`ip` 會回報 prefix 不合。
- 講義說 `dhclient -d` 是「持續於背景執行（預設）」，實際上 `-d` 是讓它**留在前景**執行，背景才是預設。
- ifupdown 的 `dns-nameservers` 多個 DNS 要用**空格**隔開，講義寫成逗號。
- 講義說 `apt autoremove` 會「完整移除套件（組態、相依套件）」。實際上 `autoremove` 是移除**沒有人再需要的相依套件**；要連設定檔一起刪掉是 `apt purge`。

## 相關

- [[網路基礎/05 VLAN 與子網路切割|VLAN 與子網路切割]]：設定 IP 和遮罩前要懂的觀念
- [[封包分析/03 Ping 與 ARP|Ping 與 ARP]]：ping 背後的封包
- [[Shell Script/06 常用指令與排程|常用指令與排程]]：ip 指令速查表
