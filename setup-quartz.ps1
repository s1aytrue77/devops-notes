# 把 Quartz v4 框架放進 DevOps 資料夾（不會動到 content/ 裡的文章）
# 前提：已安裝 Node.js 22 以上與 Git
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$tmp  = Join-Path $env:TEMP "quartz-v4-$(Get-Random)"

foreach ($cmd in 'node', 'npm', 'git') {
  if (-not (Get-Command $cmd -ErrorAction SilentlyContinue)) { throw "找不到 $cmd，請先安裝 Node.js 與 Git，並重新開啟 PowerShell。" }
}

Write-Host '下載 Quartz v4...'
git clone --depth 1 --branch v4 https://github.com/jackyzha0/quartz.git $tmp

Write-Host '複製框架檔案（略過 content、docs、.github、.git）...'
robocopy $tmp $root /E /XD (Join-Path $tmp '.git') (Join-Path $tmp '.github') (Join-Path $tmp 'content') (Join-Path $tmp 'docs') /NFL /NDL /NJH /NJS | Out-Null
Remove-Item -Recurse -Force $tmp

Write-Host '套用網站設定（標題、繁體中文）...'
$cfg = Join-Path $root 'quartz.config.ts'
$text = Get-Content $cfg -Raw -Encoding UTF8
$text = $text -replace 'pageTitle: ".*?"', 'pageTitle: "網工班學習歷程"'
$text = $text -replace 'locale: ".*?"', 'locale: "zh-TW"'
Set-Content $cfg $text -Encoding UTF8 -NoNewline

Write-Host '安裝套件 (npm ci)...'
Push-Location $root
npm ci
if (-not (Test-Path '.git')) { git init -b main | Out-Null; Write-Host '已建立本機 git 儲存庫（尚未推到 GitHub）。' }
Pop-Location

Write-Host "`n完成！預覽網站：npx quartz build --serve，然後開 http://localhost:8080"
