# CreativeLearner 便携版 · 停止本地预览
param([switch]$Quiet)
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$pidFile = Join-Path $root 'run.pid'
if (Test-Path $pidFile) {
  $procId = 0
  [int]::TryParse((Get-Content $pidFile -Raw).Trim(), [ref]$procId) | Out-Null
  if ($procId -gt 0) { Stop-Process -Id $procId -Force -ErrorAction SilentlyContinue }
  Remove-Item $pidFile -Force -ErrorAction SilentlyContinue
}
# 端口兜底：清理仍占用 8000 的 node 进程
try {
  Get-NetTCPConnection -LocalPort 8000 -State Listen -ErrorAction SilentlyContinue | ForEach-Object {
    $p = Get-Process -Id $_.OwningProcess -ErrorAction SilentlyContinue
    if ($p -and $p.ProcessName -like 'node*') { Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue }
  }
} catch { }
if (-not $Quiet) { Write-Host '本地预览已停止。' -ForegroundColor Green }
