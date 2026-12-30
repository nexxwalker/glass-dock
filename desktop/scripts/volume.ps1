param([string]$Action = "get", [int]$Value = 0)
$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;

[ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")]
public class GDMMDeviceEnumerator { }

[Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface IGDDeviceEnumerator {
    int EnumAudioEndpoints(int dataFlow, int stateMask, out IntPtr devices);
    int GetDefaultAudioEndpoint(int dataFlow, int role, out IGDDevice device);
}

[Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface IGDDevice {
    int Activate(ref Guid iid, int clsCtx, IntPtr activationParams, [MarshalAs(UnmanagedType.Interface)] out IGDAudioEndpointVolume epv);
}

[Guid("5CDF2C82-841E-4546-9722-0CF74078229A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface IGDAudioEndpointVolume {
    int RegisterControlChangeNotify(IntPtr p);
    int UnregisterControlChangeNotify(IntPtr p);
    int GetChannelCount(out int count);
    int SetMasterVolumeLevel(float level, ref Guid ctx);
    int SetMasterVolumeLevelScalar(float level, ref Guid ctx);
    int GetMasterVolumeLevel(out float level);
    int GetMasterVolumeLevelScalar(out float level);
    int SetChannelVolumeLevel(uint ch, float level, ref Guid ctx);
    int SetChannelVolumeLevelScalar(uint ch, float level, ref Guid ctx);
    int GetChannelVolumeLevel(uint ch, out float level);
    int GetChannelVolumeLevelScalar(uint ch, out float level);
    int SetMute([MarshalAs(UnmanagedType.Bool)] bool mute, ref Guid ctx);
    int GetMute([MarshalAs(UnmanagedType.Bool)] out bool mute);
}

public static class GDAudio {
    private static IGDAudioEndpointVolume GetEndpoint() {
        var enumerator = (IGDDeviceEnumerator)(new GDMMDeviceEnumerator());
        IGDDevice device;
        Marshal.ThrowExceptionForHR(enumerator.GetDefaultAudioEndpoint(0, 1, out device));
        Guid iid = typeof(IGDAudioEndpointVolume).GUID;
        IGDAudioEndpointVolume epv;
        Marshal.ThrowExceptionForHR(device.Activate(ref iid, 23, IntPtr.Zero, out epv));
        return epv;
    }
    public static float GetVolume() {
        var epv = GetEndpoint();
        float v;
        Marshal.ThrowExceptionForHR(epv.GetMasterVolumeLevelScalar(out v));
        return v;
    }
    public static void SetVolume(float v) {
        var epv = GetEndpoint();
        Guid ctx = Guid.Empty;
        Marshal.ThrowExceptionForHR(epv.SetMasterVolumeLevelScalar(Math.Max(0f, Math.Min(1f, v)), ref ctx));
    }
    public static bool GetMute() {
        var epv = GetEndpoint();
        bool m;
        Marshal.ThrowExceptionForHR(epv.GetMute(out m));
        return m;
    }
    public static void SetMute(bool m) {
        var epv = GetEndpoint();
        Guid ctx = Guid.Empty;
        Marshal.ThrowExceptionForHR(epv.SetMute(m, ref ctx));
    }
}
"@

if ($Action -eq "set") {
    [GDAudio]::SetVolume([single]([Math]::Max(0, [Math]::Min(100, $Value)) / 100.0))
} elseif ($Action -eq "mute") {
    [GDAudio]::SetMute($Value -ne 0)
}

$vol = [int][Math]::Round([GDAudio]::GetVolume() * 100)
$muted = [bool][GDAudio]::GetMute()
[pscustomobject]@{ volume = $vol; muted = $muted } | ConvertTo-Json -Compress
