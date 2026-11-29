# 预置 magpie 需要的 Bun 运行时（国内网络用 npmmirror，比 GitHub 快很多）
#
# magpie 的 plugins 功能需要 Bun。首次启用时会自己从 GitHub 下载，
# 国内网络经常卡住（面板看起来像「一直转圈」）。本脚本把 Bun 直接放到
# magpie 期望的缓存路径，绕开那次下载。
#
# 用法（PowerShell）：
#   .\scripts\fetch-bun.ps1
#   .\scripts\fetch-bun.ps1 -Version 1.4.2

param(
  [string]$Version = '1.4.2'
)

$ErrorActionPreference = 'Stop'

$arch = if ([Environment]::Is64BitOperatingSystem) { 'x64' } else { 'x86' }
$cacheDir = Join-Path $env:USERPROFILE ".cache\magpie\bun\$Version"
$target = Join-Path $cacheDir 'magpie-bun.exe'

if (Test-Path $target) {
  $size = [math]::Round((Get-Item $target).Length / 1MB, 1)
  Write-Host "已存在：$target ($size MB)"
  Write-Host '如需重装，先删除该文件再运行本脚本。'
  exit 0
}

$zip = Join-Path $env:TEMP "bun-$Version.zip"
$tmp = Join-Path $env:TEMP "bun-$Version-extract"

# npmmirror 是国内的二进制镜像，通常比 GitHub 快一个数量级
$urls = @(
  "https://registry.npmmirror.com/-/binary/bun/bun-v$Version/bun-windows-$arch.zip",
  "https://gh-proxy.com/https://github.com/oven-sh/bun/releases/download/bun-v$Version/bun-windows-$arch.zip",
  "https://github.com/oven-sh/bun/releases/download/bun-v$Version/bun-windows-$arch.zip"
)

New-Item -ItemType Directory -Path $cacheDir -Force | Out-Null

$ok = $false
foreach ($url in $urls) {
  Write-Host "下载：$url"
  try {
    curl.exe -L --fail --max-time 900 -o $zip $url
    if ($LASTEXITCODE -eq 0 -and (Test-Path $zip) -and (Get-Item $zip).Length -gt 1MB) {
      $ok = $true
      break
    }
  } catch {
    Write-Warning "失败：$($_.Exception.Message)"
  }
}

if (-not $ok) {
  throw '所有下载源都失败了。请检查网络，或手动下载 bun-windows-x64.zip 解压后把 bun.exe 改名为 magpie-bun.exe 放到上面的缓存路径。'
}

if (Test-Path $tmp) { Remove-Item $tmp -Recurse -Force }
Expand-Archive -Path $zip -DestinationPath $tmp -Force

$exe = Get-ChildItem $tmp -Recurse -Filter 'bun.exe' -File | Select-Object -First 1
if (-not $exe) { throw '压缩包里没有找到 bun.exe' }

Copy-Item $exe.FullName $target -Force
Remove-Item $zip, $tmp -Recurse -Force -ErrorAction SilentlyContinue

$size = [math]::Round((Get-Item $target).Length / 1MB, 1)
Write-Host "完成：$target ($size MB)"
& $target --version
