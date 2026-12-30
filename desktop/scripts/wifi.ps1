param([string]$Action = "get", [int]$Value = 1)
$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

function Get-WifiAdapter {
    Get-NetAdapter -Physical -ErrorAction SilentlyContinue |
        Where-Object { $_.Name -match 'Wi-?Fi|WLAN|Wireless' -or $_.InterfaceDescription -match 'Wi-?Fi|WLAN|Wireless' } |
        Select-Object -First 1
}

function Write-Result([bool]$available, [bool]$on, [string]$ssid, [string]$name) {
    [pscustomobject]@{ available = $available; on = $on; ssid = $ssid; name = $name } | ConvertTo-Json -Compress
}

$adapter = Get-WifiAdapter
if (-not $adapter) {
    Write-Result $false $false "" ""
    exit 0
}

if ($Action -eq "set") {
    if ($Value -ne 0) {
        Enable-NetAdapter -Name $adapter.Name -Confirm:$false -ErrorAction Stop
    } else {
        Disable-NetAdapter -Name $adapter.Name -Confirm:$false -ErrorAction Stop
    }
    Start-Sleep -Milliseconds 1500
    $adapter = Get-NetAdapter -Name $adapter.Name -ErrorAction SilentlyContinue
    if (-not $adapter) { $adapter = Get-WifiAdapter }
}

$ssid = ""
try {
    $netsh = netsh wlan show interfaces 2>$null
    foreach ($line in $netsh) {
        if ($line -match '^\s*SSID\s*:\s*(.+?)\s*$') { $ssid = $Matches[1]; break }
    }
} catch { }

$on = $false
if ($adapter -and $adapter.Status -eq 'Up') { $on = $true }
$name = ""
if ($adapter) { $name = [string]$adapter.Name }
Write-Result $true $on $ssid $name
