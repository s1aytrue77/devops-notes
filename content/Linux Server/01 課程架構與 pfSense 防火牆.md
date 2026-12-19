---
title: 課程架構與 pfSense 防火牆
date: 2026-12-17
tags:
  - Linux
  - 防火牆
  - pfSense
  - 網工班
draft: false
---

> Linux Server 課程 DAY 1-1、1-2 的重點整理。系列筆記：[[Linux Server/02 DHCP 與 DNS 伺服器|下一篇：DHCP 與 DNS 伺服器]]｜主題頁：[[主題/Linux Server|Linux Server]]

## 今天學了什麼

DAY 1-1 先了解系統管理者的工作在做什麼，看懂整門課要蓋出來的網路架構，然後做一台 Ubuntu Server 母機，之後每台伺服器都從它 Clone 出來。DAY 1-2 架設 pfSense 防火牆，當作整個內網的大門，並練習通訊埠轉發、封鎖網站和限速。

> 筆記裡的「外網」IP 改用文件範例專用的 `203.0.113.0/24`，網域用 `example.com`，和上課實際用的不同。

## 重點整理（DAY 1-1）

### 1. 現代系統管理的重點

- **軟體重於硬體**：網路設備、伺服器、工作站都在虛擬化，例如軟體定義網路（SDN）、虛擬機、私有雲。
- **運行不間斷**：升級、備份、還原都不能停機，最好能自動修復。
- **資安**：資料要有本地和異地備份；網路要有防火牆、入侵偵測（IDS）和入侵防禦（IPS）。
- **新選擇**：容器（Docker）讓服務建置更快；公有雲（AWS）讓人不用自己買硬體。

### 2. 管理上常見的問題與做法

問題幾乎都是**使用者先發現**、硬體突然壞掉、不知道問題在網路還是系統，而且解決時間很短。所以管理要做到四件事：

| 做法 | 目的 | 例子 |
| --- | --- | --- |
| 教育 | 預防 | 教使用者資安觀念 |
| 限制 | 排除 | 權限、防火牆阻擋 |
| 監視 | 預測 | 觀察流向和流量 |
| 定期維護 | 確認狀態 | 定期檢查、更新、備份 |

建置前先確認需求和規格、**畫拓樸圖**、準備檢查表，也要知道保固和叫修的方式。

### 3. 整門課的架構

```mermaid
flowchart TB
  NET((外網)) --- FW["防火牆 pfSense<br>.254"]
  FW --- LAN["內網 192.168.100.0/24"]
  LAN --- DHCP["DHCP .11"]
  LAN --- DNS["DNS .21"]
  LAN --- WEB0["反向代理 + fail2ban .30"]
  WEB0 --- WEB1["Web 1 .31"]
  WEB0 --- WEB2["Web 2 .32"]
  LAN --- NAS["NAS 儲存 .51"]
  LAN --- LOG["日誌分析 .61"]
  LAN --- MON["監控 LibreNMS .71"]
  LAN --- CLIENT["Client（DHCP 取得 .100～.199）"]
```

| 天 | 主題 | 用的套件 |
| --- | --- | --- |
| 1 | 防火牆 | pfSense |
| 2 | 分配 IP、名稱解析 | isc-dhcp-server、BIND9 |
| 3 | 網站、入侵防禦、日誌分析 | Nginx、fail2ban、GoAccess |
| 4 | 儲存、監控 | XigmaNAS、LibreNMS |
| 5 | 管理介面、映像檔備份 | Webmin、Clonezilla |

### 4. 實驗環境

虛擬機軟體用 VMware Workstation 或 VirtualBox，用兩種網路模擬內外網：

| 網路 | 用途 | 設定 |
| --- | --- | --- |
| Host-Only | 內網 | 192.168.100.0/24，**關掉**虛擬機軟體內建的 DHCP（之後自己架） |
| Bridged | 外網 | 和實體電腦同一個網段 |

### 5. 伺服器母機

先做一台母機，之後的伺服器都從它 Clone，可以省下重灌和重複設定的時間。

| 項目 | 設定 |
| --- | --- |
| 系統 | Ubuntu Server 24.04 LTS |
| CPU／記憶體／硬碟 | 2 核以上、2GB 以上、200GB |
| 網路 | 安裝時用 NAT，裝好改成 Host-Only |
| 主機名稱 | lsbase |

裝好後要做的事：

```bash
apt install vim
echo -e "set nu\nset ts=4" > ~/.vimrc
apt update ; apt upgrade
```

課堂上為了方便，在 `/etc/ssh/sshd_config` 開了 `PermitRootLogin yes`，讓 root 可以遠端登入。這只適合虛擬機練習，真正的伺服器不要這樣開（見 [[Linux 系統管理/09 排程、同步與網路服務|SSH 伺服器]]）。

## 重點整理（DAY 1-2）

### 6. 防火牆在做什麼

防火牆把網路隔開：擋住外面的攻擊（DoS、漏洞攻擊），保護內部之間的連線，也防止內部資料外洩。

運作原理就是**比對規則，然後採取動作**：

- **規則**：MAC、IP、Port、網段、封包狀態、來源和目的、流量、時間
- **動作**：通過、轉送、拒絕、丟棄、修改

| | 軟體式防火牆 | 硬體式防火牆 |
| --- | --- | --- |
| 硬體 | 一般 PC 或伺服器 | 專用設備 |
| 安裝 | 比較麻煩 | 最簡單 |
| 效能 | 較差 | 最好 |
| 花費 | 低 | 中到高 |

Linux 管防火牆的方式，從難到易：直接用 `iptables`、`nft` 改核心參數 → 用 `ufw`（Ubuntu）或 `firewalld`（CentOS）管理 → 用整合好的防火牆系統，例如 **pfSense**、OPNsense。

### 7. pfSense

- 免費、開源的防火牆和路由器系統，以 FreeBSD 為基礎。
- 全部用網頁介面（WebGUI）操作，有中文。
- 內建 NAT、DHCP、DNS、VPN、QoS 頻寬控制、Proxy、黑名單等功能，還能再裝 70 多個套件（Snort、HAProxy、iftop…）。
- 最低需求很低：CPU 500MHz、記憶體 512MB、硬碟 1GB。流量越大 CPU 要越好。

### 8. 架設 pfSense

防火牆主機要**兩張網卡**：

| 網卡 | 介面 | 連到 | IP |
| --- | --- | --- | --- |
| NIC1 | WAN | Bridged（外網） | 203.0.113.150 |
| NIC2 | LAN | Host-Only（內網） | 192.168.100.254/24 |

安裝流程：

1. 用安裝光碟開機，選 Install。
2. 設定 WAN（em0）的 IP、閘道、DNS。
3. 設定 LAN（em1）的 IP，並開啟 DHCP（範圍 .100～.199）。
4. 檔案系統選 ZFS、分割表選 GPT，安裝完重開機。
5. 開機後的 Console 選單可以用 `7` 測試對外網路（ping 8.8.8.8）、`8` 進 Shell。

裝好後從內網連 `http://192.168.100.254` 進網頁介面，跑一次導引設定：主機名稱、DNS、時間伺服器（`time.stdtime.gov.tw`）、時區（Asia/Taipei），然後**一定要改掉預設的管理密碼**。

Client 用母機 Clone，改主機名稱，網路設成 DHCP，就會從 pfSense 拿到 IP 並能上網：

```bash
hostnamectl set-hostname client1
netplan apply
ping -c 1 www.google.com
```

### 9. 實作一：DHCP 綁定固定 IP

`Services / DHCP Server / LAN` 的 Static Mappings，填入 client2 的 **MAC 位址**和想給的 IP（192.168.100.201）。之後 client2 每次都會拿到同一個 IP，這樣才能幫它做通訊埠轉發。

### 10. 實作二：通訊埠轉發（Port Forward）

內網用的是**私有 IP**（RFC 1918 規範的 10.x、172.16～31.x、192.168.x），外面的人連不到。要讓外面連到內網的某台主機，就在防火牆上把某個 port 轉過去。

`Firewall / NAT / Port Forward` 新增規則：

| 欄位 | 值 |
| --- | --- |
| Interface | WAN |
| Protocol | TCP |
| Destination port | 2201 |
| Redirect target IP | 192.168.100.201 |
| Redirect target port | 22（SSH） |

```bash
# client2 裝好 SSH 服務
apt install ssh

# 從外網連防火牆的 2201 port，會被轉到 client2 的 22 port
ssh root@203.0.113.150 -p 2201
```

### 11. 實作三：封鎖特定網站

1. `Firewall / Aliases` 新增一個別名 GameGroup，類型 Host(s)，加入要封鎖的網址。
2. `Firewall / Rules / LAN` 新增規則：Action 選 **Block**、Destination 選 GameGroup。
3. 用 client ping 那些網址，會發現不通。

用別名的好處是：之後要加減網站，只要改別名，不用動規則。

### 12. 補充：流量管制

`Firewall / Traffic Shaper / Wizards` 用精靈設定上下傳頻寬，並把 P2P 和沒分類的流量放到低優先權。用 `speedtest-cli` 測速，可以看到限速前後的差別，`Status / Queues` 可以看即時流量。

## 遇到的問題與解法

- 講義的 SSH 設定檔寫成 `/etc/ssh/sshd_cofig`，正確是 `sshd_config`。
- 講義通訊埠轉發的頁面寫 `RCF 1918`，應該是 **RFC 1918**（私有 IP 位址的規範）。
- 講義的介面路徑有幾個拼字錯誤，例如 `Descripttion` 應為 `Description`、`Status / Queeues` 應為 `Status / Queues`，照著找選單時要注意。
- 講義裡有寫出 pfSense 的預設帳密和練習用密碼，這些只適合在虛擬機練習，裝好就要改掉，也不要寫進筆記。

## 相關

- [[主題/VMware|VMware]]：Host-Only 和 Bridged 網路
- [[Linux 系統管理/03 vim、網路設定與套件安裝|vim、網路設定與套件安裝]]：netplan 設定
- [[網路基礎/05 VLAN 與子網路切割|VLAN 與子網路切割]]
