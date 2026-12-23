# 安装脚本的走查：用假的系统命令代替真的，只看它按什么顺序做什么。pwsh install_test.ps1 解压后的files目录
param($files, $case)
$T = Join-Path ([IO.Path]::GetTempPath()) ("tb-" + [guid]::NewGuid()); New-Item -ItemType Directory $T | Out-Null
$env:APPDATA = "$T/app"; $env:PUBLIC = "$T/pub"; $env:SystemRoot = $T; $env:LOCALAPPDATA = "$T/local"; $global:T = $T; $global:case = $case; $global:reg = $null; $global:log = @()
if ($case -eq 'uni') { $env:APPDATA = "$T/张语" }
$global:has = $case -in 'pet-yes', 'pet-update', 'pet-bad', 'mine', 'update', 'nolang-yes', 'nolang-no'
$global:W = "$T/weasel"; New-Item -ItemType Directory $global:W | Out-Null; foreach ($x in 'WeaselDeployer.exe', 'WeaselServer.exe') { Set-Content "$global:W/$x" x }
if ($case -in 'mine', 'update') { New-Item -ItemType Directory "$env:APPDATA/Rime/lua" -Force | Out-Null; Set-Content "$env:APPDATA/Rime/default.custom.yaml" $(if ($case -eq 'mine') { "patch:`n  schema_list:`n    - schema: luna_pinyin" } else { "patch:`n  schema_list:`n    - schema: tubai`n    - schema: mine" }); Set-Content "$env:APPDATA/Rime/lua/tubai_user.txt" 'KEEP' }
if ($case -eq 'pet-update') { New-Item -ItemType Directory "$env:LOCALAPPDATA/TubaiPet" -Force | Out-Null; Set-Content "$env:LOCALAPPDATA/TubaiPet/TubaiPet.exe" old; Set-Content "$env:LOCALAPPDATA/TubaiPet/learn.txt" 'KEEP' }
function Log($s) { $global:log += $s }
function Get-ItemProperty($p, $ErrorAction) { if ($p -like 'HKLM*Rime*') { if ($global:has) { [pscustomobject]@{ WeaselRoot = $global:W } } } elseif ($p -like 'HKLM*CodePage') { [pscustomobject]@{ ACP = $(if ($global:case -eq 'uni') { '932' } else { '936' }) } } else { [pscustomobject]@{ RimeUserDir = $global:reg } } }
function Set-ItemProperty($p, $n, $v) { $global:reg = $v; Log "注册表 $n=$v" }
function New-Item { param($Path, $ItemType, [switch]$Force) if ("$Path" -like 'HKCU*') { Log "建 $Path" } else { Microsoft.PowerShell.Management\New-Item -Path $Path -ItemType $ItemType -Force:$Force } }
function Unblock-File { param([Parameter(ValueFromPipeline)]$x) process {} }
function Add-Type { param($AssemblyName) }
function Start-Process { param($f, $a, [switch]$PassThru, $Verb) Log "运行 $(Split-Path -Leaf $f) $a $Verb"
  if ($a -eq '/S') { if ($global:case -eq 'deny') { throw 'x' }; $global:has = $true }
  if ($a -eq '/install' -and $global:case -eq 'pet-bad') { throw 'x' }
  if ($a -eq '/deploy') { $d = if ($global:reg) { $global:reg } else { "$env:APPDATA/Rime" }; Microsoft.PowerShell.Management\New-Item -ItemType Directory "$d/build" -Force | Out-Null; Set-Content "$d/build/tubai.schema.yaml" x }
  $o = [pscustomobject]@{}; $o | Add-Member ScriptMethod WaitForExit { param($n) $true }; if ($PassThru) { $o } }
class Lang { $LanguageTag; [Collections.Generic.List[string]]$InputMethodTips }
function MkLang($t, $i) { $l = [Lang]::new(); $l.LanguageTag = $t; $l.InputMethodTips = [Collections.Generic.List[string]]@($i); $l }
$global:langs = [Collections.Generic.List[object]]::new(); $global:langs.Add((MkLang 'ja' '0411:{jp}')); if ($case -notlike 'nolang*') { $global:langs.Add((MkLang 'zh-Hans-CN' '0804:{A3F4CDED-B1E9-41EE-9CA6-7B4D0DE6CB0A}{3D02CAB6-2B8E-4781-BA20-1C9267529467}')) }
function Get-WinUserLanguageList { , $global:langs }
function New-WinUserLanguageList($t) { $n = [Collections.Generic.List[object]]::new(); $n.Add((MkLang $t '0804:{ms}')); , $n }
function Set-WinUserLanguageList($l, [switch]$Force) { Log ('语言 ' + (($l | ForEach-Object { $_.LanguageTag + '=' + ($_.InputMethodTips -join '+').Substring(0, 9) }) -join ' ')) }
Microsoft.PowerShell.Management\New-Item -ItemType Directory "$T/System32" | Out-Null; Set-Content "$T/System32/icacls.exe" "#!/bin/sh`nexit 0"; chmod +x "$T/System32/icacls.exe"
$s = (Get-Content "$files/install.ps1" -Raw) -replace '\$here = .*', "`$here = '$files'"
$s = $s -replace '\[Security\.Principal\.WindowsIdentity\]::GetCurrent\(\)\.User\.Value', "'S-1-5-21-1-1001'" -replace "\[Version\]'6.3'", "[Version]'1.0'" -replace '\\System32\\icacls', '/System32/icacls'
if ($case -in 'nolang-yes', 'pet-yes', 'pet-bad') { $s = $s -replace "return 'OK' \}", "return `$(if (`$buttons -eq 'YesNo') { 'Yes' } else { 'OK' }) }" }
$s = $s -replace 'Write-Output \$text; ', 'Log ("说：" + $text); ' -replace 'exit (\d)', 'Log "退出 $1"; return'
"==== $case"; & ([scriptblock]::Create($s)) -Quiet; $global:log | ForEach-Object { '  ' + ($_ -replace [regex]::Escape($T), '…' -replace "`n+", ' / ') }
$d = if ($global:reg) { $global:reg } else { "$env:APPDATA/Rime" }
if (Test-Path $d) { '  文件：' + ((Get-ChildItem $d -Recurse -File | ForEach-Object { $_.FullName.Substring($d.Length + 1) }) -join ' '); '  总设置：' + ((Get-Content "$d/default.custom.yaml" -Raw) -replace '\s+', ' '); if (Test-Path "$d/lua/tubai_user.txt") { '  用户词：' + (Get-Content "$d/lua/tubai_user.txt" -Raw).Trim() } }
if (Test-Path "$env:LOCALAPPDATA/TubaiPet") { '  兔白：' + ((Get-ChildItem "$env:LOCALAPPDATA/TubaiPet" -Recurse -File | ForEach-Object { $_.Name + ':' + $_.Length }) -join ' ') }
Remove-Item -Recurse -Force $T
