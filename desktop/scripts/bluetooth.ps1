param([string]$Action = "get", [int]$Value = 1)
$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

function Get-BtRadio {
    $all = @(Get-PnpDevice -Class Bluetooth -ErrorAction SilentlyContinue |
        Where-Object { $_.InstanceId -notmatch '^(BTHENUM|BTHLE|BTHMS)' })
    $ok = $all | Where-Object { $_.Status -eq 'OK' } | Select-Object -First 1
    if ($ok) { return $ok }
    return ($all | Select-Object -First 1)
}

$radio = Get-BtRadio
if (-not $radio) {
    [pscustomobject]@{ available = $false; on = $false } | ConvertTo-Json -Compress
    exit 0
}

if ($Action -eq "set") {
    if ($Value -ne 0) {
        Enable-PnpDevice -InstanceId $radio.InstanceId -Confirm:$false -ErrorAction Stop
    } else {
        Disable-PnpDevice -InstanceId $radio.InstanceId -Confirm:$false -ErrorAction Stop
    }
    Start-Sleep -Milliseconds 1200
    $radio = Get-BtRadio
}

$on = $false
if ($radio -and $radio.Status -eq 'OK') { $on = $true }
[pscustomobject]@{ available = $true; on = $on } | ConvertTo-Json -Compress
