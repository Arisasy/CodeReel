param(
  [Parameter(Mandatory = $true)]
  [ValidateSet("list", "info", "shot", "record-pw")]
  [string]$Action,
  [string]$Title = "",
  [string]$Process = "",
  [string]$Launch = "",
  [double]$WaitSec = 2.0,
  [string]$Resize = "",
  [string]$Out = "",
  [long]$Hwnd = 0,
  [double]$Duration = 5.0,
  [int]$Fps = 30,
  [string]$StopFile = ""
)

$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing
Add-Type -AssemblyName System.Windows.Forms

$win32Code = @'
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Text;

public class CodeReelWin32 {
  public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);

  [DllImport("user32.dll")] public static extern bool EnumWindows(EnumWindowsProc cb, IntPtr lParam);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr hWnd, IntPtr hWndInsertAfter, int X, int Y, int cx, int cy, uint uFlags);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr hWnd, out RECT lpRect);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetWindowText(IntPtr hWnd, StringBuilder lpString, int nMaxCount);
  [DllImport("user32.dll")] public static extern int GetWindowTextLength(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);
  [DllImport("user32.dll")] public static extern bool PrintWindow(IntPtr hWnd, IntPtr hdcBlt, uint nFlags);
  [DllImport("dwmapi.dll")] public static extern int DwmGetWindowAttribute(IntPtr hwnd, int dwAttribute, out RECT pvAttribute, int cbAttribute);
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();

  [StructLayout(LayoutKind.Sequential)]
  public struct RECT {
    public int Left;
    public int Top;
    public int Right;
    public int Bottom;
  }

  public static RECT GetVisibleBounds(IntPtr hWnd) {
    RECT r;
    int hr = DwmGetWindowAttribute(hWnd, 9, out r, Marshal.SizeOf(typeof(RECT)));
    if (hr == 0 && (r.Right - r.Left) > 0 && (r.Bottom - r.Top) > 0) {
      return r;
    }
    GetWindowRect(hWnd, out r);
    return r;
  }
}
'@

if (-not ("CodeReelWin32" -as [type])) {
  Add-Type -TypeDefinition $win32Code
}
try { [void][CodeReelWin32]::SetProcessDPIAware() } catch {}

function Test-BitmapMostlyBlack {
  param([System.Drawing.Bitmap]$Bmp)
  $w = $Bmp.Width; $h = $Bmp.Height
  if ($w -le 0 -or $h -le 0) { return $true }
  $stepX = [Math]::Max(1, [int]($w / 12))
  $stepY = [Math]::Max(1, [int]($h / 12))
  $nonDark = 0; $total = 0
  for ($y = [int]($stepY / 2); $y -lt $h; $y += $stepY) {
    for ($x = [int]($stepX / 2); $x -lt $w; $x += $stepX) {
      $c = $Bmp.GetPixel($x, $y)
      if ($c.R -gt 6 -or $c.G -gt 6 -or $c.B -gt 6) { $nonDark++ }
      $total++
    }
  }
  return ($total -gt 0 -and $nonDark -eq 0)
}

function Get-VisibleWindows {
  $list = New-Object System.Collections.ArrayList
  $cb = [CodeReelWin32+EnumWindowsProc]{
    param($h, $l)
    if ([CodeReelWin32]::IsWindowVisible($h)) {
      $len = [CodeReelWin32]::GetWindowTextLength($h)
      if ($len -gt 0) {
        $sb = New-Object System.Text.StringBuilder ($len + 1)
        [void][CodeReelWin32]::GetWindowText($h, $sb, $sb.Capacity)
        $t = $sb.ToString().Trim()
        if ($t.Length -gt 0) {
          [uint32]$procId = 0
          [void][CodeReelWin32]::GetWindowThreadProcessId($h, [ref]$procId)
          $pName = ""
          try { $pName = (Get-Process -Id $procId -ErrorAction Stop).ProcessName } catch {}
          $r = [CodeReelWin32]::GetVisibleBounds($h)
          $w = $r.Right - $r.Left
          $hgt = $r.Bottom - $r.Top
          if ($w -ge 80 -and $hgt -ge 60) {
            [void]$list.Add([PSCustomObject]@{
              hwnd = $h.ToInt64()
              pid = [int]$procId
              process = $pName
              title = $t
              left = $r.Left
              top = $r.Top
              width = $w
              height = $hgt
            })
          }
        }
      }
    }
    return $true
  }
  [void][CodeReelWin32]::EnumWindows($cb, [IntPtr]::Zero)
  return $list
}

function Find-TargetWindow {
  param([string]$TitleFilter, [string]$ProcFilter, [long]$ExplicitHwnd)
  $wins = Get-VisibleWindows
  if ($ExplicitHwnd -gt 0) {
    $exact = $wins | Where-Object { $_.hwnd -eq $ExplicitHwnd } | Select-Object -First 1
    if ($exact) { return $exact }
  }
  $cleanProc = $ProcFilter -replace '\.exe$', ''
  foreach ($w in $wins) {
    $titleOk = (-not $TitleFilter) -or ($w.title.IndexOf($TitleFilter, [System.StringComparison]::OrdinalIgnoreCase) -ge 0)
    $procOk = (-not $cleanProc) -or ($w.process.IndexOf($cleanProc, [System.StringComparison]::OrdinalIgnoreCase) -ge 0)
    if ($titleOk -and $procOk) {
      return $w
    }
  }
  return $null
}

function Prepare-Window {
  param([string]$TitleFilter, [string]$ProcFilter, [string]$LaunchCmd, [double]$WaitSeconds, [string]$ResizeSpec, [long]$ExplicitHwnd)
  if ($LaunchCmd) {
    Start-Process -FilePath "cmd.exe" -ArgumentList "/c start `"`" $LaunchCmd" -WindowStyle Hidden | Out-Null
  }

  $deadline = (Get-Date).AddSeconds([Math]::Max(1.0, $WaitSeconds + $(if ($LaunchCmd) { 6.0 } else { 1.0 })))
  $target = $null
  while ((Get-Date) -lt $deadline) {
    $target = Find-TargetWindow -TitleFilter $TitleFilter -ProcFilter $ProcFilter -ExplicitHwnd $ExplicitHwnd
    if ($target) { break }
    Start-Sleep -Milliseconds 250
  }

  if (-not $target) {
    throw "No visible window matched (title='$TitleFilter', process='$ProcFilter'). Run 'node bin/cli.mjs capture list' to inspect visible windows."
  }

  $ptr = [IntPtr]$target.hwnd
  if ([CodeReelWin32]::IsIconic($ptr)) {
    [void][CodeReelWin32]::ShowWindow($ptr, 9) # SW_RESTORE
    Start-Sleep -Milliseconds 300
  }

  if ($ResizeSpec -match '^(\d+)x(\d+)$') {
    $rw = [int]$Matches[1]
    $rh = [int]$Matches[2]
    $screen = [System.Windows.Forms.Screen]::PrimaryScreen.WorkingArea
    $rx = [Math]::Max($screen.Left, $screen.Left + [int](($screen.Width - $rw) / 2))
    $ry = [Math]::Max($screen.Top, $screen.Top + [int](($screen.Height - $rh) / 2))
    [void][CodeReelWin32]::SetWindowPos($ptr, [IntPtr]::Zero, $rx, $ry, $rw, $rh, 0x0040)
    Start-Sleep -Milliseconds 350
  }

  try { [void][CodeReelWin32]::SetForegroundWindow($ptr) } catch {}
  if ($WaitSeconds -gt 0 -and -not $LaunchCmd) {
    Start-Sleep -Milliseconds ([int]([Math]::Min($WaitSeconds, 1.5) * 1000))
  } elseif ($LaunchCmd) {
    Start-Sleep -Milliseconds ([int]([Math]::Max(0.5, $WaitSeconds) * 1000))
  }

  $vis = [CodeReelWin32]::GetVisibleBounds($ptr)
  $full = New-Object CodeReelWin32+RECT
  [void][CodeReelWin32]::GetWindowRect($ptr, [ref]$full)

  $screenBounds = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
  $clampedLeft = [Math]::Max($screenBounds.Left, $vis.Left)
  $clampedTop = [Math]::Max($screenBounds.Top, $vis.Top)
  $rawW = [Math]::Min($screenBounds.Right, $vis.Right) - $clampedLeft
  $rawH = [Math]::Min($screenBounds.Bottom, $vis.Bottom) - $clampedTop
  if ($rawW -le 0 -or $rawH -le 0) {
    $clampedLeft = $vis.Left
    $clampedTop = $vis.Top
    $rawW = $vis.Right - $vis.Left
    $rawH = $vis.Bottom - $vis.Top
  }
  $evenW = [Math]::Max(2, ($rawW - ($rawW % 2)))
  $evenH = [Math]::Max(2, ($rawH - ($rawH % 2)))

  return [PSCustomObject]@{
    hwnd = $target.hwnd
    pid = $target.pid
    process = $target.process
    title = $target.title
    left = $clampedLeft
    top = $clampedTop
    width = $evenW
    height = $evenH
    fullLeft = $full.Left
    fullTop = $full.Top
    fullWidth = ($full.Right - $full.Left)
    fullHeight = ($full.Bottom - $full.Top)
    cropOffsetX = [Math]::Max(0, $vis.Left - $full.Left)
    cropOffsetY = [Math]::Max(0, $vis.Top - $full.Top)
  }
}

function Capture-WindowBitmap {
  param($Info)
  $ptr = [IntPtr]$Info.hwnd
  $fw = [Math]::Max(2, [int]$Info.fullWidth)
  $fh = [Math]::Max(2, [int]$Info.fullHeight)
  $fullBmp = New-Object System.Drawing.Bitmap($fw, $fh, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($fullBmp)
  $hdc = $g.GetHdc()
  $ok = [CodeReelWin32]::PrintWindow($ptr, $hdc, 2) # PW_RENDERFULLCONTENT
  if (-not $ok) {
    $ok = [CodeReelWin32]::PrintWindow($ptr, $hdc, 0)
  }
  $g.ReleaseHdc($hdc)
  $g.Dispose()

  $cw = [Math]::Min([int]$Info.width, [Math]::Max(2, $fw - [int]$Info.cropOffsetX))
  $ch = [Math]::Min([int]$Info.height, [Math]::Max(2, $fh - [int]$Info.cropOffsetY))
  $cw = $cw - ($cw % 2)
  $ch = $ch - ($ch % 2)
  $cropRect = New-Object System.Drawing.Rectangle([int]$Info.cropOffsetX, [int]$Info.cropOffsetY, $cw, $ch)
  $cropped = $fullBmp.Clone($cropRect, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $fullBmp.Dispose()

  if ($ok -and -not (Test-BitmapMostlyBlack -Bmp $cropped)) {
    return @{ bitmap = $cropped; method = "printwindow" }
  }

  # Fallback to CopyFromScreen for DirectX / exclusive GPU windows on interactive desktop
  try {
    $screenBmp = New-Object System.Drawing.Bitmap([int]$Info.width, [int]$Info.height, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $sg = [System.Drawing.Graphics]::FromImage($screenBmp)
    $sg.CopyFromScreen([int]$Info.left, [int]$Info.top, 0, 0, $screenBmp.Size, [System.Drawing.CopyPixelOperation]::SourceCopy)
    $sg.Dispose()
    if (-not (Test-BitmapMostlyBlack -Bmp $screenBmp)) {
      $cropped.Dispose()
      return @{ bitmap = $screenBmp; method = "screen" }
    }
    $screenBmp.Dispose()
  } catch {}

  return @{ bitmap = $cropped; method = "printwindow" }
}

if ($Action -eq "list") {
  $wins = Get-VisibleWindows
  Write-Output (ConvertTo-Json -InputObject @($wins) -Depth 4 -Compress)
  exit 0
}

if ($Action -eq "info") {
  $info = Prepare-Window -TitleFilter $Title -ProcFilter $Process -LaunchCmd $Launch -WaitSeconds $WaitSec -ResizeSpec $Resize -ExplicitHwnd $Hwnd
  Write-Output (ConvertTo-Json -InputObject $info -Depth 4 -Compress)
  exit 0
}

if ($Action -eq "shot") {
  if (-not $Out) { throw "Missing -Out path for shot." }
  $info = Prepare-Window -TitleFilter $Title -ProcFilter $Process -LaunchCmd $Launch -WaitSeconds $WaitSec -ResizeSpec $Resize -ExplicitHwnd $Hwnd
  $dir = Split-Path -Parent $Out
  if ($dir -and -not (Test-Path $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
  $res = Capture-WindowBitmap -Info $info
  $res.bitmap.Save($Out, [System.Drawing.Imaging.ImageFormat]::Png)
  $outW = $res.bitmap.Width
  $outH = $res.bitmap.Height
  $res.bitmap.Dispose()
  Write-Output (ConvertTo-Json -InputObject ([PSCustomObject]@{
    ok = $true
    out = (Resolve-Path $Out).Path
    title = $info.title
    process = $info.process
    width = $outW
    height = $outH
    method = $res.method
  }) -Depth 4 -Compress)
  exit 0
}

if ($Action -eq "record-pw") {
  if (-not $Out) { throw "Missing -Out path for record-pw." }
  $info = Prepare-Window -TitleFilter $Title -ProcFilter $Process -LaunchCmd "" -WaitSeconds 0.1 -ResizeSpec "" -ExplicitHwnd $Hwnd
  $dir = Split-Path -Parent $Out
  if ($dir -and -not (Test-Path $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }

  $ptr = [IntPtr]$info.hwnd
  $fw = [Math]::Max(2, [int]$info.fullWidth)
  $fh = [Math]::Max(2, [int]$info.fullHeight)
  $w = [Math]::Min([int]$info.width, [Math]::Max(2, $fw - [int]$info.cropOffsetX))
  $h = [Math]::Min([int]$info.height, [Math]::Max(2, $fh - [int]$info.cropOffsetY))
  $w = [Math]::Max(2, $w - ($w % 2))
  $h = [Math]::Max(2, $h - ($h % 2))
  $ox = [int]$info.cropOffsetX
  $oy = [int]$info.cropOffsetY

  $psi = New-Object System.Diagnostics.ProcessStartInfo
  $psi.FileName = "ffmpeg"
  $psi.Arguments = "-y -loglevel error -f rawvideo -pix_fmt bgra -s ${w}x${h} -r ${Fps} -i pipe:0 -c:v libx264 -preset fast -crf 18 -pix_fmt yuv420p -movflags +faststart `"$Out`""
  $psi.UseShellExecute = $false
  $psi.RedirectStandardInput = $true
  $psi.RedirectStandardError = $true
  $psi.CreateNoWindow = $true
  $ff = [System.Diagnostics.Process]::Start($psi)

  $stdin = $ff.StandardInput.BaseStream
  $fullBmp = New-Object System.Drawing.Bitmap($fw, $fh, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $frameBmp = New-Object System.Drawing.Bitmap($w, $h, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $frameG = [System.Drawing.Graphics]::FromImage($frameBmp)
  $srcRect = New-Object System.Drawing.Rectangle($ox, $oy, $w, $h)
  $dstRect = New-Object System.Drawing.Rectangle(0, 0, $w, $h)
  $strideBytes = $w * $h * 4
  $buf = New-Object byte[] $strideBytes

  $sw = [System.Diagnostics.Stopwatch]::StartNew()
  $frameIntervalMs = 1000.0 / [Math]::Max(1, $Fps)
  $writtenFrames = 0
  $maxMs = if ($StopFile) { [double]::PositiveInfinity } else { $Duration * 1000.0 }

  try {
    while ($sw.Elapsed.TotalMilliseconds -lt $maxMs) {
      if ($StopFile -and (Test-Path $StopFile)) { break }
      $g = [System.Drawing.Graphics]::FromImage($fullBmp)
      $hdc = $g.GetHdc()
      [void][CodeReelWin32]::PrintWindow($ptr, $hdc, 2)
      $g.ReleaseHdc($hdc)
      $g.Dispose()

      $frameG.DrawImage($fullBmp, $dstRect, $srcRect, [System.Drawing.GraphicsUnit]::Pixel)
      $bmpData = $frameBmp.LockBits($dstRect, [System.Drawing.Imaging.ImageLockMode]::ReadOnly, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
      [System.Runtime.InteropServices.Marshal]::Copy($bmpData.Scan0, $buf, 0, $strideBytes)
      $frameBmp.UnlockBits($bmpData)

      # Pace frames accurately to real elapsed wall-clock time
      $targetFrames = [Math]::Max($writtenFrames + 1, [int][Math]::Floor($sw.Elapsed.TotalMilliseconds / $frameIntervalMs) + 1)
      $repeatCount = [Math]::Min(6, $targetFrames - $writtenFrames)
      for ($r = 0; $r -lt $repeatCount; $r++) {
        $stdin.Write($buf, 0, $strideBytes)
        $writtenFrames++
      }

      $nextDueMs = $writtenFrames * $frameIntervalMs
      $sleepMs = [int]($nextDueMs - $sw.Elapsed.TotalMilliseconds)
      if ($sleepMs -gt 2) {
        Start-Sleep -Milliseconds ([Math]::Min($sleepMs, 50))
      }
    }
  } finally {
    $frameG.Dispose()
    $frameBmp.Dispose()
    $fullBmp.Dispose()
    try { $stdin.Flush(); $stdin.Close() } catch {}
    $ff.WaitForExit(15000) | Out-Null
  }

  if ($ff.ExitCode -ne 0) {
    $err = $ff.StandardError.ReadToEnd()
    throw "ffmpeg printwindow pipe failed (exit $($ff.ExitCode)): $err"
  }

  Write-Output (ConvertTo-Json -InputObject ([PSCustomObject]@{
    ok = $true
    out = (Resolve-Path $Out).Path
    width = $w
    height = $h
    fps = $Fps
    frames = $writtenFrames
    method = "printwindow"
  }) -Depth 4 -Compress)
  exit 0
}
