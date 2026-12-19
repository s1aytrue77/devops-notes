---
title: 磁碟、檔案系統與 LVM
date: 2026-12-16
tags:
  - Linux
  - 儲存
  - 網工班
draft: false
---

> Linux 系統管理課程 DAY 6-1、6-2 的重點整理。系列筆記：[[Linux 系統管理/05 帳號、群組與 sudo|上一篇]]｜[[Linux 系統管理/07 開機流程、系統設定與程序管理|下一篇：開機流程、系統設定與程序管理]]｜主題頁：[[主題/Linux 系統管理|Linux 系統管理]]

## 今天學了什麼

一顆新硬碟要經過三步才能用：**分割 → 格式化 → 掛載**。DAY 6-1 學 MBR 和 GPT、用 fdisk 分割、格式化成各種檔案系統、手動和開機自動掛載。DAY 6-2 學查詢磁碟用量、檢查修復、用 dd 備份，以及能動態調整空間的 **LVM**。

## 重點整理（DAY 6-1）

### 1. 新硬碟要做的三件事

```mermaid
flowchart LR
  A[新硬碟 /dev/sdb] -->|fdisk 分割| B[分割區 /dev/sdb1]
  B -->|mkfs 格式化| C[有檔案系統的分割區]
  C -->|mount 掛載| D[目錄 /mnt/data 可以存檔]
```

### 2. MBR 與 GPT

硬碟的第一個磁區（512 bytes）叫 **MBR**，裡面放：

| 位置 | 大小 | 內容 |
| --- | --- | --- |
| 0～445 | 446 bytes | 開機程式（Boot loader） |
| 446～509 | 64 bytes | 分割表（4 筆 × 16 bytes） |
| 510～511 | 2 bytes | 結尾標記 `55 AA` |

因為分割表只有 4 格，所以 MBR 最多 **4 個主要分割區**，或 **3 個主要 + 1 個延伸分割區**，延伸分割區裡面再切很多個邏輯分割區（從 5 號開始編號，所以會看到 sdb5、sdb6）。

| | MBR | GPT |
| --- | --- | --- |
| 分割區數量 | 4 個主要（或 3 主要 + 延伸） | 128 個 |
| 單一磁碟上限 | 2.2TB | 幾乎沒有上限 |
| 分割表備份 | 沒有 | 硬碟最後面有一份備份，還有 CRC 檢查 |

超過 2TB 的硬碟一定要用 GPT。

### 3. 磁碟的名稱

| 名稱 | 意思 |
| --- | --- |
| `/dev/sda`、`/dev/sdb` | 第一顆、第二顆 SATA／SCSI 硬碟 |
| `/dev/sdb1` | 第二顆硬碟的第 1 個分割區 |
| `/dev/nvme0n1p1` | 第一顆 NVMe 硬碟的第 1 個分割區 |

### 4. 用 fdisk 分割

```bash
lsblk                  # 先看有哪些磁碟
fdisk -l /dev/sdb      # 看分割狀態
fdisk /dev/sdb         # 進入分割
```

進入 fdisk 後的常用指令：`m` 說明、`p` 顯示分割表、`n` 新增、`d` 刪除、`t` 改類型、`a` 設定開機旗標、`w` **寫入並離開**、`q` 不存離開。

> 在按 `w` 之前，所有變更都只在記憶體裡，按錯了可以 `q` 離開重來。

### 5. 檔案系統

格式化就是在分割區上建立**檔案系統**：把空間切成很多 block，並記錄哪些檔案放在哪裡。

| 檔案系統 | 用在哪裡 | 特色 |
| --- | --- | --- |
| **ext4** | Ubuntu 預設 | 穩定，有日誌功能，當機後比較不會壞 |
| **XFS** | CentOS、RHEL 預設 | 擅長大檔案，效能好 |
| Btrfs | 新一代 | 支援快照、寫入時複製 |
| FAT32 | 隨身碟 | 單檔不能超過 4GB |
| exFAT | 大容量隨身碟 | 沒有 4GB 限制 |
| NTFS | Windows | Linux 也能讀寫 |

**ext4 的 inode 和 block**：

- **inode** 記錄檔案的權限、擁有者、時間、大小、資料放在哪些 block（就是 `ls -l` 看到的那些資訊）。
- **block** 放真正的檔案內容。一個 block 只能給一個檔案用，所以 block 越大，小檔案越浪費空間。

```bash
mkfs.ext4 -b 1024 /dev/sdb1          # 格式化成 ext4，block 1KB
mkfs.fat -n "myFAT" /dev/sdb2        # FAT，標籤叫 myFAT
mkfs.ntfs -L "myNTFS" -f /dev/sdb3   # NTFS，快速格式化
lsblk -f                             # 看每個分割區的檔案系統、標籤、UUID
```

### 6. 掛載

Linux 沒有 C 槽、D 槽，分割區要**掛載到一個目錄**才能使用。

```bash
mkdir /mnt/sdb1.ext
mount /dev/sdb1 /mnt/sdb1.ext             # 用裝置名稱掛載
mount -r --label "myFAT" /mnt/sdb2.fat    # 用標籤掛載，唯讀
mount --uuid "UUID值" /mnt/sdb3.ntfs       # 用 UUID 掛載
df -T                                     # 看掛載情形和容量
umount /mnt/sdb1.ext                      # 卸載（不是 unmount）
```

卸載時如果出現 `target is busy`，通常是因為自己還 `cd` 在那個目錄裡。

### 7. 開機自動掛載：/etc/fstab

手動掛載重開機就沒了，要寫進 `/etc/fstab`：

```
# 裝置                  掛載點           類型  選項         dump  檢查順序
/dev/sdb1              /mnt/sdb1.ext   ext4  defaults     0     0
LABEL=myFAT            /mnt/sdb2.fat   vfat  defaults,ro  0     0
UUID=79AE180632C6984F  /mnt/sdb3.ntfs  ntfs  defaults     0     0
```

寫完一定先執行 `mount -a` 測試，沒有錯誤再重開機。**fstab 寫錯可能導致開不了機**。裝置建議用 UUID，因為加減硬碟後 sdb 可能變成 sdc，UUID 不會變。

## 重點整理（DAY 6-2）

### 8. 查詢磁碟和檔案

```bash
blkid                  # 列出所有分割區的 UUID、標籤、類型
df -h                  # 每個掛載點用了多少（看整個分割區）
df -i                  # inode 用了多少（檔案很多很小時，inode 會先用完）
du -sh /etc            # 某個目錄總共多大
stat ~/.bashrc         # 檔案的 inode、權限、三種時間
```

### 9. 檢查與修復

```bash
umount /dev/sdb1
e2fsck -n /dev/sdb1    # 只檢查不修（ext 系列）
e2fsck -p /dev/sdb1    # 自動修復
fsck.fat -a /dev/sdb2  # FAT
ntfsfix /dev/sdb3      # NTFS
```

檢查前要**先卸載**，不然可能越修越壞。

### 10. dd：整顆磁碟或磁區的備份

```bash
dd if=/dev/sda of=~/mbr.backup bs=512 count=1   # 備份 MBR
dd if=~/mbr.backup of=/dev/sda bs=446 count=1   # 只還原開機程式
dd if=/dev/sda of=/dev/sdc bs=10M               # 整顆複製
```

`if` 是來源、`of` 是目的地。**`if` 和 `of` 寫反會直接把資料蓋掉**，執行前一定要再看一次。整台系統備份也可以用國網中心開發的再生龍（Clonezilla）。

### 11. LVM：可以動態調整的空間

傳統分割區切好就很難改大小，空間不夠要關機換硬碟。**LVM** 把很多顆硬碟合成一個大的空間池，再從裡面切需要的大小，之後可以**不關機**加大、縮小、換硬碟。

```mermaid
flowchart LR
  A["/dev/sdb"] --> PV1[PV]
  B["/dev/sdc"] --> PV2[PV]
  PV1 --> VG[VG：myVG1 空間池]
  PV2 --> VG
  VG --> LV[LV：myLV1]
  LV --> M[掛載到 /mnt/lvm.dir1]
```

| 名詞 | 意思 |
| --- | --- |
| **PV**（Physical Volume） | 實體硬碟或分割區 |
| **VG**（Volume Group） | 很多 PV 合成的空間池 |
| **LV**（Logical Volume） | 從 VG 切出來，當成分割區使用 |
| **PE** | VG 的最小單位，預設 4MB |

```bash
# 建立
pvcreate /dev/sdb /dev/sdc
vgcreate myVG1 /dev/sdb /dev/sdc
lvcreate -L 500M -n myLV1 myVG1
mkfs.ext4 /dev/myVG1/myLV1
mount /dev/myVG1/myLV1 /mnt/lvm.dir1

# 調整大小（-r 會連檔案系統一起調整）
lvresize -r -L +500M /dev/myVG1/myLV1   # 加 500MB
lvresize -r -L 3G /dev/myVG1/myLV1      # 直接設成 3GB

# 換硬碟：加入新的 sdd，把 sdb 的資料搬走後移除
pvcreate /dev/sdd
vgextend myVG1 /dev/sdd
pvmove /dev/sdb /dev/sdd
vgreduce myVG1 /dev/sdb
pvremove /dev/sdb
```

查詢用 `pvs`、`vgs`、`lvs`（簡短）或 `pvdisplay`、`vgdisplay`、`lvdisplay`（詳細）。

## 遇到的問題與解法

- 講義的 dd 選項說 `bs` 預設是 1024，實際上 **dd 的 bs 預設是 512 bytes**。
- 講義說 superblock「大小為 1024KB」、inode「大小為 128K、256K」，單位應該是 **bytes**（superblock 1024 bytes，inode 128 或 256 bytes）。
- 講義加大 LV 時只用 `lvresize -L +500MB`，沒有加 `-r`，這樣 LV 變大了但**檔案系統還是原本的大小**，`df` 看不到變化，要再跑 `resize2fs`。加 `-r` 可以一步完成。
- 縮小 LV 有掉資料的風險：ext4 不能在掛載中縮小，XFS 則**完全不能縮小**。縮小前一定要先備份。

## 相關

- [[Linux 系統管理/07 開機流程、系統設定與程序管理|開機流程]]：MBR 的開機程式之後交給誰
- [[主題/VMware|VMware]]：練習時在虛擬機加硬碟
