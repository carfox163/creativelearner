# CreativeLearner 便携版 · 版本对齐与自动升级
# 规则：以云端 release.json 为权威版本；本机版本低 → 自动下载并升级；本机版本高 → 只提示、不降级。
param([switch]$Quiet, [int]$TimeoutSec = 8)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$repo = 'carfox163/creativelearner'
$verFile = Join-Path $root 'version.json'

function Write-Step([string]$msg, [string]$color = 'Gray') {
  if (-not $Quiet) { Write-Host $msg -ForegroundColor $color }
}

function Get-LocalVersion {
  if (-not (Test-Path $verFile)) { return [version]'0.0.0' }
  try { return [version]((Get-Content $verFile -Raw -Encoding UTF8 | ConvertFrom-Json).version) } catch { return [version]'0.0.0' }
}

function Get-RemoteRelease {
  $urls = @(
    "https://api.github.com/repos/$repo/contents/release.json?ref=main",
    "https://raw.githubusercontent.com/$repo/main/release.json",
    "https://cdn.jsdelivr.net/gh/$repo@main/release.json"
  )
  foreach ($u in $urls) {
    try {
      $r = Invoke-WebRequest -Uri $u -UseBasicParsing -TimeoutSec $TimeoutSec `
            -Headers @{ 'User-Agent' = 'CreativeLearner-Updater'; 'Cache-Control' = 'no-cache' }
      $txt = $r.Content
      if ($u -like '*api.github.com*') {
        $o = $txt | ConvertFrom-Json
        $txt = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String(($o.content -replace "[`n`r]", '')))
      }
      $obj = $txt | ConvertFrom-Json
      if ($obj.version -and $obj.download) { Write-Step ("版本源：" + $u); return $obj }
    } catch { }
  }
  return $null
}

$local = Get-LocalVersion
Write-Step "本机版本：$local" 'Cyan'
$remote = Get-RemoteRelease
if (-not $remote) {
  Write-Step '⚠ 连不上版本服务器（API / raw / jsDelivr 都不通），本次跳过更新检查。' 'Yellow'
  exit 0
}
$rv = [version]$remote.version
Write-Step "云端版本：$rv" 'Cyan'

if ($rv -gt $local) {
  Write-Step "发现新版本 $rv（当前 $local），开始升级……" 'Yellow'
  $zip = Join-Path $env:TEMP ("cl-portable-" + $remote.version + ".zip")
  if (Test-Path $zip) { Remove-Item $zip -Force }
  Invoke-WebRequest -Uri $remote.download -OutFile $zip -UseBasicParsing -TimeoutSec 600
  if ($remote.sha256) {
    $h = (Get-FileHash $zip -Algorithm SHA256).Hash.ToLower()
    if ($h -ne $remote.sha256.ToLower()) { throw "下载校验失败：sha256 不一致（$h）" }
  }
  $tmp = Join-Path $env:TEMP ("cl-portable-x-" + $remote.version)
  if (Test-Path $tmp) { Remove-Item $tmp -Recurse -Force }
  Expand-Archive -Path $zip -DestinationPath $tmp -Force
  $pkgRoot = $tmp
  if (-not (Test-Path (Join-Path $pkgRoot 'site'))) {
    $cand = Get-ChildItem $tmp -Directory | Where-Object { Test-Path (Join-Path $_.FullName 'site') } | Select-Object -First 1
    if ($cand) { $pkgRoot = $cand.FullName }
  }
  if (-not (Test-Path (Join-Path $pkgRoot 'site'))) { throw '压缩包结构异常：未找到 site 目录' }

  & (Join-Path $root '停止预览.ps1') -Quiet

  $sitePath = Join-Path $root 'site'
  $bak = Join-Path $root 'site.bak'
  if (Test-Path $bak) { Remove-Item $bak -Recurse -Force }
  if (Test-Path $sitePath) { Move-Item $sitePath $bak }
  Copy-Item (Join-Path $pkgRoot 'site') $sitePath -Recurse -Force
  Copy-Item (Join-Path $pkgRoot 'version.json') $verFile -Force
  foreach ($f in @('local-server.js','启动预览.ps1','停止预览.ps1','更新到最新版.ps1','使用说明.txt','启动预览.bat','停止预览.bat','检查更新.bat')) {
    $src = Join-Path $pkgRoot $f
    if (Test-Path $src) { Copy-Item $src (Join-Path $root $f) -Force }
  }
  Remove-Item $zip -Force -ErrorAction SilentlyContinue
  Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue
  Write-Host ("✅ 已升级到 " + $rv + "（旧版本备份在 site.bak，可删）") -ForegroundColor Green
}
elseif ($rv -lt $local) {
  Write-Step "本机版本（$local）高于云端（$rv），说明本机有尚未发布的改动，不做降级。" 'Yellow'
  Write-Step "如需把本机改动发布为最新版，请让助手打包发布。" 'Yellow'
}
else {
  Write-Step "✅ 已是最新版本（$local）。" 'Green'
}
