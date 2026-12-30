param([string]$Action = "get", [int]$Value = 50)
$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

if ($Action -eq "set") {
    $level = [Math]::Max(0, [Math]::Min(100, $Value))
    $methods = Get-CimInstance -Namespace root/WMI -ClassName WmiMonitorBrightnessMethods -ErrorAction Stop
    foreach ($m in $methods) {
        Invoke-CimMethod -InputObject $m -MethodName WmiSetBrightness -Arguments @{ Timeout = 1; Brightness = [byte]$level } | Out-Null
    }
}

$b = Get-CimInstance -Namespace root/WMI -ClassName WmiMonitorBrightness -ErrorAction Stop | Select-Object -First 1
if (-not $b) { throw "No brightness control found." }

[pscustomobject]@{ value = [int]$b.CurrentBrightness; available = $true } | ConvertTo-Json -Compress
