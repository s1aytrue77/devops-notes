---
title: NAS 儲存與 LibreNMS 監控
date: 2026-12-17
tags:
  - Linux
  - 儲存
  - 監控
  - 網工班
draft: false
---

> Linux Server 課程 DAY 4-1、4-2 的重點整理。系列筆記：[[Linux Server/03 Nginx 反向代理、fail2ban 與日誌分析|上一篇]]｜[[Linux Server/05 Webmin 與 Clonezilla 備份|下一篇：Webmin 與 Clonezilla 備份]]｜主題頁：[[主題/Linux Server|Linux Server]]

## 今天學了什麼

DAY 4-1 認識儲存和備份的差別、各種儲存架構和 RAID，用 **XigmaNAS** 架一台 NAS，做網路芳鄰（SMB）分享，再用兩顆硬碟做 RAID 1，開 FTP 給特定帳號用。DAY 4-2 用 **LibreNMS** 架監控伺服器，透過 ICMP、SNMP 和 Agent 監看內網的主機和防火牆。

## 重點整理（DAY 4-1）

### 1. 儲存 vs 備份

| | 儲存 | 備份 |
| --- | --- | --- |
| 做什麼 | 把檔案存起來 | 把檔案**複製到另一個地方** |
| 時間 | 隨時 | 固定時間 |
| 目標 | 資料安全 | **能順利還原** |

### 2. 儲存架構

| | DAS | NAS | SAN |
| --- | --- | --- | --- |
| 怎麼接 | 直接接在主機上 | 透過一般網路 | 專用的儲存網路（光纖或 IP） |
| 分享單位 | 給一台主機用 | 檔案（SMB、NFS） | 區塊（像一顆硬碟） |
| 費用 | 低 | 中 | 高 |

儲存方式也可以分成**區塊儲存**（像硬碟）、**檔案儲存**（像資料夾）、**物件儲存**（像 AWS S3）和雲端儲存。

### 3. RAID 磁碟陣列

把很多顆硬碟組合起來，提升速度、容量或容錯能力。

| 種類 | 最少幾顆 | 可用容量 | 壞幾顆還能用 | 特色 |
| --- | --- | --- | --- | --- |
| RAID 0 | 2 | 全部 | 0 | 最快，但壞一顆就全毀 |
| RAID 1 | 2 | 一半 | 1 | 鏡像，兩顆存一樣的資料 |
| RAID 5 | 3 | 少一顆 | 1 | 用同位元檢查，兼顧容量和安全 |
| RAID 6 | 4 | 少兩顆 | 2 | 比 RAID 5 多一組檢查 |
| RAID 10 | 4 | 一半 | 每組各 1 | RAID 1 再組成 RAID 0 |

| 做法 | 效能 | 費用 |
| --- | --- | --- |
| 主機板晶片 | 中 | 低 |
| RAID 卡 | 最好，不吃 CPU | 高 |
| 軟體 RAID（作業系統做） | 較差，吃 CPU | 免費 |

> **RAID 不是備份**。刪錯檔、中毒、檔案被加密勒索，RAID 會把錯誤一起同步過去，還是要另外備份。

### 4. 備份的種類

| 種類 | 備份什麼 | 還原時需要 |
| --- | --- | --- |
| 完整備份 | 全部 | 只要這一份 |
| 差異備份 | 上次**完整備份**後改過的 | 完整 + 最後一次差異 |
| 增量備份 | 上次**任何備份**後改過的 | 完整 + 之後每一次增量 |

另外還要考慮**異地備援**（放在不同地點，防火災、地震），以及備份週期依需求決定。

### 5. XigmaNAS

- 免費、開源的 NAS 系統，以 FreeBSD 為基礎，前身是 NAS4Free（2018 年改名）。
- 2005 年的 FreeNAS 後來分成三條路：FreeNAS（現在的 TrueNAS）、openmediavault（改用 Debian）、NAS4Free → XigmaNAS。
- 支援 SMB（Windows 網路芳鄰）、NFS、AFP、FTP、SFTP、iSCSI、Rsync 等分享方式。
- 支援 UFS、ZFS、EXT、NTFS，軟體 RAID 0／1／5，S.M.A.R.T. 硬碟健康監控。
- 全部用網頁管理，需求：64 位元 CPU、記憶體 2GB 以上。

### 6. 架設 NAS

1. 新虛擬機（不用母機）：系統碟 200GB，另外加兩顆 320GB 之後做 RAID。
2. 光碟開機，選 `Install 'Full' OS/GPT on HDD/SSD + DATA/SWAP`，剩下的空間給 DATA 分割區。
3. 在 Console 設定網路：192.168.100.51/24，閘道 192.168.100.254。
4. 從內網連 `http://192.168.100.51` 登入網頁介面，**先改預設密碼**，再設時區和 NTP。

### 7. 實作：網路芳鄰分享

1. `Disks / Management`：把硬碟納入管理，開 S.M.A.R.T. 監控。
2. `Disks / Mount Point`：建立掛載點 smbArea。
3. `Services / CIFS/SMB / Shares`：新增分享，路徑 `/mnt/smbArea`。
4. `Services / CIFS/SMB`：啟用服務，工作群組 WORKGROUP。

```bash
apt install smbclient
smbclient //192.168.100.51/Shares
smb: \> mkdir test.dir
smb: \> dir
```

Windows 可以直接在檔案總管輸入 `\\192.168.100.51` 開啟。

### 8. 實作：RAID 1 + FTP

1. `Access / Users & Groups`：建立帳號 amy（加入 ftp 群組）和 bob（**不加入** ftp 群組）。
2. 關機加兩顆硬碟，開機後在 `Disks / Management` 把兩顆設成 Software RAID。
3. `Disks / Software RAID`：選兩顆建立 RAID-1，格式化成 UFS。
4. 建立掛載點 ftpArea，群組設 ftp。
5. `Services / FTP`：只允許登入的使用者（禁止匿名），`DefaultRoot /mnt/ftpArea` 把使用者鎖在這個目錄。

```bash
ftp 192.168.100.51    # amy 可以登入、建目錄；bob 會出現 530 Login incorrect
```

FTP 是明文傳輸，密碼會被看到（見 [[封包分析/05 FTP 與 TCP|FTP 與 TCP]]），對外的話應該改用 SFTP。

## 重點整理（DAY 4-2）

### 9. 為什麼要監控

服務會失效的原因很多：硬體壞掉或資源不足、網路瞬間塞車、系統更新出問題、程式 bug。靠人定期檢查很花時間也容易漏掉，而且**系統壞掉時沒辦法自己發現自己壞了**，所以要有一台獨立的監控主機：

- 自動監看指定主機，也能自動發現新主機
- 記錄運作時間、使用率、失效時間
- 出問題自動通知（Email、Slack、Telegram…）

常見套件：Nagios、Zabbix、Prometheus、**LibreNMS**、Cacti、Netdata。

### 10. LibreNMS

用 PHP、MariaDB、SNMP、RRDtool 組成的監控系統，開源、網頁操作，也有手機 App。

| 監測方式 | 能知道什麼 |
| --- | --- |
| ICMP | 還活著嗎（ping 得到嗎） |
| **SNMP** | 系統細節：CPU、記憶體、硬碟、網卡流量 |
| Agent | 在對方裝程式，取得特定服務的資訊 |
| Application／Service | 特定服務的狀態 |

**SNMP**（UDP 161）是網路設備和主機最常用的管理協定。v1、v2c 用「**community 字串**」當作密碼，而且是**明文**；v3 才有帳號密碼和加密。

### 11. 安裝 LibreNMS（重點步驟）

監控主機 sensor-server：192.168.100.71。安裝步驟很長，建議照[官方文件](https://docs.librenms.org/)做，大致流程是：

```bash
# 1. 裝相依套件：nginx、php-fpm、mariadb、snmp、rrdtool、fping、python3 套件…
apt install nginx-full php-fpm php-mysql php-snmp mariadb-server snmp snmpd rrdtool fping git ...

# 2. 下載程式、建立專用帳號
cd /opt && git clone https://github.com/librenms/librenms.git
useradd -M -r -d /opt/librenms -s /bin/bash librenms
usermod -aG librenms www-data
chown -R librenms:librenms /opt/librenms
setfacl -d -m g::rwx /opt/librenms/{rrd,logs,bootstrap/cache,storage}

# 3. 用 librenms 帳號安裝 PHP 相依套件
su - librenms
./scripts/composer_wrapper.php install --no-dev
exit
```

4. PHP 的 `php.ini`（cli 和 fpm 兩份）設定 `date.timezone = Asia/Taipei`。
5. MariaDB 建立 librenms 資料庫和使用者（密碼自己設一組強的）。
6. 複製一份 PHP-FPM pool 給 librenms 用，`user`、`group` 改成 librenms，`listen` 改成獨立的 sock。
7. Nginx 設定 `root /opt/librenms/html`，PHP 交給上面那個 sock。
8. 設定 snmpd、複製 cron 和 systemd timer（定時收集資料）、logrotate。
9. 瀏覽器開 `http://192.168.100.71/install` 完成四個步驟：檢查環境 → 連資料庫 → 建管理者 → 完成。

### 12. 加入要監看的設備

`Devices / Add Device`，填 IP、選 SNMP 版本 v2c 和 community 字串：

| 設備 | 要先做什麼 |
| --- | --- |
| client2 | 只用 ICMP 就能看存活 |
| pfSense | `Services / SNMP` 開啟 SNMP |
| dhcp-server | 安裝 snmpd，設定 community，重啟服務 |
| 監控主機自己 | 填 localhost |

加完等幾分鐘，儀表板就會出現 CPU、流量等圖表。

**Agent**：安裝 librenms-agent（check_mk_agent），用 systemd socket 啟動，可以收集 SNMP 拿不到的服務資訊。

## 遇到的問題與解法

- 講義帳號範例說 bob「不可登入 FTP」，但建立 bob 時也勾了 ftp 群組，這樣 bob 其實能登入。要讓 bob 登不進去，**不要**把 bob 加入 ftp 群組。測試結果那一頁 bob 登入時的訊息也寫成 `Password required for amy`，是複製時沒改到。
- 講義說 iSCSI 是「經由 TCP/IP-UDP」，iSCSI 是跑在 **TCP**（port 3260）上。
- 講義的範例 MAC 位址 `00:11:22:33:44:55:66` 有 7 組，MAC 只有 6 組（48 位元）。
- 講義的 `usermod -a www-data -G librenms` 參數順序容易看錯，清楚的寫法是 `usermod -aG librenms www-data`。
- 講義初始化最後一頁寫「OpenNMS 系統功能驗證」，應該是 **LibreNMS**（OpenNMS 是另一套軟體）；硬體支援列表的 `Netgeat` 應為 Netgear；網路功能的 `Sample Firewall` 應為 Simple Firewall。
- SNMP 的 community 用 `public` 是大家都知道的預設值，練習可以，正式環境要換掉，並限制只有監控主機能查詢，最好改用 SNMPv3。
- 講義在 SNMP 設定和管理者帳號裡填了老師的聯絡資料和練習密碼，筆記裡都省略了。

## 相關

- [[Linux 系統管理/06 磁碟、檔案系統與 LVM|磁碟、檔案系統與 LVM]]：分割、格式化、掛載
- [[Linux 系統管理/04 權限、延伸屬性與 ACL|權限與 ACL]]：setfacl 的用法
- [[Linux Server/05 Webmin 與 Clonezilla 備份|Clonezilla 備份]]
