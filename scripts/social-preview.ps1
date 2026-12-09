# Recreate the repository card from the checked-in Run replay screenshot.
Add-Type -AssemblyName System.Drawing
$root = Split-Path -Parent $PSScriptRoot
$source = Join-Path $root 'docs/images/replay.png'
$destination = Join-Path $root 'docs/images/social-preview.png'
$canvas = New-Object System.Drawing.Bitmap(1280, 640)
$graphics = [System.Drawing.Graphics]::FromImage($canvas)
$graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$dark = [System.Drawing.ColorTranslator]::FromHtml('#10192b')
$panel = [System.Drawing.ColorTranslator]::FromHtml('#18253c')
$white = [System.Drawing.ColorTranslator]::FromHtml('#f6f8fc')
$muted = [System.Drawing.ColorTranslator]::FromHtml('#c2cee0')
$mint = [System.Drawing.ColorTranslator]::FromHtml('#55e5c0')
$violet = [System.Drawing.ColorTranslator]::FromHtml('#c4b5fd')
$graphics.Clear($dark)
$graphics.FillRectangle((New-Object System.Drawing.SolidBrush($panel)), 670, 73, 555, 474)
$graphics.FillRectangle((New-Object System.Drawing.SolidBrush($violet)), 70, 76, 28, 8)
$graphics.FillRectangle((New-Object System.Drawing.SolidBrush($mint)), 104, 76, 28, 8)
$brand = New-Object System.Drawing.Font('Segoe UI', 28, [System.Drawing.FontStyle]::Bold)
$headline = New-Object System.Drawing.Font('Segoe UI', 51, [System.Drawing.FontStyle]::Bold)
$body = New-Object System.Drawing.Font('Segoe UI', 21, [System.Drawing.FontStyle]::Regular)
$small = New-Object System.Drawing.Font('Segoe UI', 16, [System.Drawing.FontStyle]::Regular)
$graphics.DrawString('RunDiff', $brand, (New-Object System.Drawing.SolidBrush($white)), 68, 98)
$graphics.DrawString('Is this run', $headline, (New-Object System.Drawing.SolidBrush($white)), 68, 192)
$graphics.DrawString('unusual?', $headline, (New-Object System.Drawing.SolidBrush($white)), 68, 258)
$graphics.DrawString('Compare one GitHub Actions run', $body, (New-Object System.Drawing.SolidBrush($muted)), 72, 370)
$graphics.DrawString('with up to five earlier successes.', $body, (New-Object System.Drawing.SolidBrush($muted)), 72, 405)
$graphics.FillRectangle((New-Object System.Drawing.SolidBrush($mint)), 72, 486, 400, 6)
$graphics.DrawString('Median  |  spread  |  job coverage', $small, (New-Object System.Drawing.SolidBrush($white)), 72, 510)
$graphics.DrawString('No backend. No tokens.', $small, (New-Object System.Drawing.SolidBrush($muted)), 72, 563)
$image = [System.Drawing.Image]::FromFile($source)
$graphics.DrawImage($image, (New-Object System.Drawing.Rectangle(690, 94, 515, 368)), (New-Object System.Drawing.Rectangle(0, 0, $image.Width, $image.Height)), [System.Drawing.GraphicsUnit]::Pixel)
$graphics.FillRectangle((New-Object System.Drawing.SolidBrush($panel)), 690, 462, 515, 64)
$graphics.DrawString('Replay two runs on one clock', $body, (New-Object System.Drawing.SolidBrush($white)), 704, 472)
$canvas.Save($destination, [System.Drawing.Imaging.ImageFormat]::Png)
$image.Dispose()
$graphics.Dispose()
$canvas.Dispose()
Write-Output $destination
