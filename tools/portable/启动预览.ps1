# CreativeLearner 便携版 · 一键启动本地预览
param([switch]$NoUpdate)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path

if (-not $NoUpdate) {
  try { & (Join-Path $root '更新到最新版.ps1') -Quiet } catch { Write-Host "⚠ 更新检查出错（不影响使用）：$($_.Exception.Message)" -ForegroundColor Yellow }
}

$url = 'http://localhost:8000/'
$alive = $false
try { $r = Invoke-WebRequest $url -UseBasicParsing -TimeoutSec 2; if ($r.StatusCode -eq 200) { $alive = $true } } catch { }

if (-not $alive) {
  $node = Join-Path $root 'node\node.exe'
  if (-not (Test-Path $node)) {
    $cmd = Get-Command node -ErrorAction SilentlyContinue
    if ($cmd) { $node = $cmd.Source } else { throw '未找到 node 运行时（node\node.exe）' }
  }
  $env:SITE_ROOT = (Join-Path $root 'site')
  if (-not $env:PORT) { $env:PORT = '8000' }
  $p = Start-Process -FilePath $node -ArgumentList (Join-Path $root 'local-server.js') `
        -WorkingDirectory $root -WindowStyle Hidden -PassThru
  $p.Id | Set-Content (Join-Path $root 'run.pid') -Encoding ASCII
  for ($i = 0; $i -lt 40; $i++) {
    Start-Sleep -Milliseconds 250
    try { $r = Invoke-WebRequest $url -UseBasicParsing -TimeoutSec 2; if ($r.StatusCode -eq 200) { break } } catch { }
  }
}

$v = ''
try { $v = (Get-Content (Join-Path $root 'version.json') -Raw -Encoding UTF8 | ConvertFrom-Json).version } catch { }
Write-Host "CreativeLearner 本地预览已启动：$url  （版本 $v）" -ForegroundColor Green
Write-Host "关闭预览请双击「停止预览.bat」。" -ForegroundColor DarkGray
Start-Process $url
