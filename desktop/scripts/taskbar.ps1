param([string]$Action = "show", [int]$Show = 0)
$ErrorActionPreference = "Stop"

Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class GDTaskbar {
    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    public static extern IntPtr FindWindow(string lpClassName, string lpWindowName);
    [DllImport("user32.dll")]
    public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
}
"@

$cmd = 0
if ($Show -ne 0) { $cmd = 5 }
foreach ($cls in @("Shell_TrayWnd", "Shell_SecondaryTrayWnd")) {
    $h = [GDTaskbar]::FindWindow($cls, $null)
    if ($h -ne [IntPtr]::Zero) { [GDTaskbar]::ShowWindow($h, $cmd) | Out-Null }
}
