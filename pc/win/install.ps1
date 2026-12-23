# 兔白日语键盘（电脑版）安装脚本
# 做三件事：把兔白的词库和设置放进输入法的文件夹；没装过小狼毫就装上；让它重新读一遍设置。
param([switch]$Quiet)   # -Quiet 给自动测试用，不弹窗口
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
$title = '兔白日语键盘'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
function Say($text, $icon = 'Information', $buttons = 'OK') {
  if ($Quiet) { Write-Output $text; return 'OK' }
  $top = New-Object System.Windows.Forms.Form -Property @{ TopMost = $true }
  try { [System.Windows.Forms.MessageBox]::Show($top, $text, $title, $buttons, $icon).ToString() } finally { $top.Dispose() }
}
function Weasel {   # 小狼毫装在哪；没装返回空
  foreach ($k in 'HKLM:\SOFTWARE\WOW6432Node\Rime\Weasel', 'HKLM:\SOFTWARE\Rime\Weasel') {
    $r = (Get-ItemProperty $k -ErrorAction SilentlyContinue).WeaselRoot
    if ($r -and (Test-Path (Join-Path $r 'WeaselDeployer.exe'))) { return $r }
  }
}
function Ansi($p) {   # 路径里的字这台电脑认不认得全（日文系统遇到简体字用户名会不认得）
  $e = [Text.Encoding]::GetEncoding([Globalization.CultureInfo]::InstalledUICulture.TextInfo.ANSICodePage)
  try { $a = [int](Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\Nls\CodePage').ACP; $e = [Text.Encoding]::GetEncoding($a) } catch {}
  $e.GetString($e.GetBytes($p)) -eq $p
}
function WaitFor($p) { while (-not $p.WaitForExit(200)) { [System.Windows.Forms.Application]::DoEvents() } }
$tip = '0804:{A3F4CDED-B1E9-41EE-9CA6-7B4D0DE6CB0A}{3D02CAB6-2B8E-4781-BA20-1C9267529467}'   # 小狼毫，挂在中文（简体）下面
function Switchable {   # 按 Win＋空格 能不能找到小狼毫；没有简体中文这个语言就问一声再加
  $list = Get-WinUserLanguageList
  foreach ($l in $list) { if ($l.InputMethodTips -contains $tip) { return $true } }
  $cn = $null
  foreach ($l in $list) { if ($l.LanguageTag -in 'zh-Hans-CN', 'zh-CN') { $cn = $l } }
  if (-not $cn) {
    $t = "小狼毫要放在「中文（简体）」下面，这台电脑的语言列表里没有它。`n`n要现在加上吗？只是多一个输入法选项，电脑显示的语言不会变。"
    if ((Say $t 'Question' 'YesNo') -ne 'Yes') { return $false }
    $new = New-WinUserLanguageList 'zh-Hans-CN'; $cn = $new[0]; $cn.InputMethodTips.Clear(); $cn.InputMethodTips.Add($tip); $list.Add($cn)
  } else { $cn.InputMethodTips.Add($tip) }
  Set-WinUserLanguageList $list -Force
  return $true
}
$petDir = Join-Path $env:LOCALAPPDATA 'TubaiPet'; $petExe = Join-Path $petDir 'TubaiPet.exe'
$wait = $null
try {
  if ([Environment]::OSVersion.Version -lt [Version]'6.3') { [void](Say '这台电脑的 Windows 太旧了，要 Windows 8.1 以上。' 'Error'); exit 2 }
  $root = Weasel
  if (-not $Quiet) {
    $t = "要把「兔白日语键盘」装到这台电脑上。`n`n"
    if (-not $root) { $t += "它要靠一个免费开源的输入法「小狼毫」来运行，会一起装好。`n等一下 Windows 会问「要允许此应用更改你的设备吗」，选「是」。`n`n" }
    $t += '现在开始吗？'
    if ((Say $t 'Question' 'OKCancel') -ne 'OK') { exit 0 }
  }
  # 悬浮球兔白：装过就跟着更新，没装过问一声
  $pet = Test-Path $petExe; $petNew = -not $pet
  if (-not $pet) {
    $t = "要不要在桌面上放一只兔白？`n`n它是一只像素小兔子，肚子里写着日语单词。点它一下，里面有背词、手写、计算器、汇率这些。开机时会自己出来，不想要了在它的设置里关掉就行。`n`n选「否」就只装输入法，以后想要再双击一次安装。"
    $pet = (Say $t 'Question' 'YesNo') -eq 'Yes'
  }
  if (-not $Quiet) {
    $wait = New-Object System.Windows.Forms.Form -Property @{ Text = $title; Width = 420; Height = 130; StartPosition = 'CenterScreen'; TopMost = $true; ControlBox = $false; FormBorderStyle = 'FixedDialog' }
    $lb = New-Object System.Windows.Forms.Label -Property @{ Text = '正在安装，大概要一分钟……'; Dock = 'Fill'; TextAlign = 'MiddleCenter'; Font = (New-Object System.Drawing.Font('Microsoft YaHei UI', 12)) }
    $wait.Controls.Add($lb); $wait.Show(); $wait.Refresh()
  }

  # 设置放在哪
  $key = 'HKCU:\Software\Rime\Weasel'
  $user = (Get-ItemProperty $key -ErrorAction SilentlyContinue).RimeUserDir
  if (-not $user) {
    $user = Join-Path $env:APPDATA 'Rime'
    if (-not (Ansi $user)) {
      $user = Join-Path $env:PUBLIC ('TubaiRime-' + [Security.Principal.WindowsIdentity]::GetCurrent().User.Value.Split('-')[-1])
      if (-not (Test-Path $key)) { New-Item $key -Force | Out-Null }
      Set-ItemProperty $key RimeUserDir $user
      # 这个文件夹在公用的地方，只让自己能看
      New-Item -ItemType Directory -Force $user | Out-Null
      $me = [Security.Principal.WindowsIdentity]::GetCurrent().User.Value
      & "$env:SystemRoot\System32\icacls.exe" $user /inheritance:r /grant "*${me}:(OI)(CI)F" '*S-1-5-18:(OI)(CI)F' '*S-1-5-32-544:(OI)(CI)F' | Out-Null
    }
  }
  New-Item -ItemType Directory -Force $user | Out-Null

  # 正在运行的先停下，换好以后再开
  if ($root) { WaitFor (Start-Process (Join-Path $root 'WeaselServer.exe') '/quit' -PassThru); Start-Sleep -Milliseconds 800 }

  # 词库和规则每次都换成新的；用户自己记住的词在 lua\tubai_user.txt，不动它
  $src = Join-Path $here 'rime'
  New-Item -ItemType Directory -Force (Join-Path $user 'lua') | Out-Null
  Copy-Item (Join-Path $src 'lua\*') (Join-Path $user 'lua') -Recurse -Force
  Copy-Item (Join-Path $src 'tubai.schema.yaml') $user -Force
  # 总设置和外观：没有才放。别人自己配过的不能覆盖
  $mine = $true
  foreach ($f in 'default.custom.yaml', 'weasel.custom.yaml') {
    $to = Join-Path $user $f
    if (-not (Test-Path $to)) { Copy-Item (Join-Path $src $f) $to }
    elseif ((Get-Content $to -Raw -Encoding UTF8) -notmatch 'tubai') { if ($f -like 'default*') { $mine = $false } }
  }

  if (-not $root) {
    $exe = Get-ChildItem $here -Filter 'weasel-*-installer.exe' | Select-Object -First 1
    $sha = (Get-FileHash $exe.FullName -Algorithm SHA256).Hash
    if ($sha -ne '@SHA@') { throw '小狼毫的安装文件不完整，请重新下载一次。' }
    try { $p = Start-Process $exe.FullName '/S' -PassThru -Verb RunAs } catch { [void](Say '没有允许安装，所以停下来了。想装的时候再双击一次就行。' 'Warning'); exit 3 }
    WaitFor $p
    $root = Weasel
    if (-not $root) { throw '小狼毫没有装上。' }
    WaitFor (Start-Process (Join-Path $root 'WeaselServer.exe') '/quit' -PassThru)
  }

  # 重新读设置，再把输入法打开
  WaitFor (Start-Process (Join-Path $root 'WeaselDeployer.exe') '/deploy' -PassThru)
  Start-Process (Join-Path $root 'WeaselServer.exe')
  if (-not (Test-Path (Join-Path $user 'build\tubai.schema.yaml'))) { throw '设置没有生效。' }

  # 兔白放在自己的文件夹里；学到哪、怎么设置也存在那里，更新时不动
  $petOk = $false
  if ($pet) {
    try {
      if (Test-Path $petExe) { WaitFor (Start-Process $petExe '/quit' -PassThru) }
      New-Item -ItemType Directory -Force $petDir | Out-Null
      Copy-Item (Join-Path $here 'pet\*') $petDir -Recurse -Force
      Get-ChildItem $petDir -Recurse -File | Unblock-File   # 不然每次开机 Windows 都会问一遍能不能打开
      Start-Process $petExe '/install'
      $petOk = $true
    } catch {}
  }

  if ($wait) { $wait.Close(); $wait = $null }
  $can = $true; try { $can = Switchable } catch {}
  $t = "装好了。`n`n"
  if ($can) { $t += '按 Win＋空格，换到「小狼毫」，就能打日语了。' } else { $t += '还差一步：在 Windows 的「设置」→「时间和语言」→「语言」里加上「中文（简体，中国）」，再在它的键盘里加上「小狼毫」。' }
  $t += "`n`n打一个 neko 试试：候选直接出来，按 2 选第二个，按空格选第一个。`n按一下 Shift，换成打英文，再按一下换回来。"
  if ($petOk -and $petNew) { $t += "`n`n兔白在屏幕右下角，点它一下试试。" } elseif ($pet -and -not $petOk) { $t += "`n`n桌面上的兔白没有放上去，输入法不受影响。可能是被杀毒软件拦下了。" }
  if (-not $mine) { $t += "`n`n你以前自己配过小狼毫，我没有动那些设置。请在小狼毫图标上点右键，打开「输入法设定」，勾上「兔白日语」。" }
  [void](Say $t)
  exit 0
} catch {
  if ($wait) { $wait.Close() }
  [void](Say ("没有装成功。`n`n" + $_.Exception.Message + "`n`n把这个窗口截图发给作者就行。") 'Error')
  exit 1
}
