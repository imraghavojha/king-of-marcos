# Serves the game folder to this computer only, and opens the browser. Needs nothing but the PowerShell in Windows.
$url = 'http://localhost:47391/'
$root = [IO.Path]::GetFullPath((Join-Path (Get-Location) 'game')) + '\'
$types = @{ '.html' = 'text/html; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'; '.css' = 'text/css; charset=utf-8'; '.json' = 'application/json'
  '.wasm' = 'application/wasm'; '.svg' = 'image/svg+xml'; '.png' = 'image/png'; '.jpg' = 'image/jpeg'; '.webp' = 'image/webp' }
$server = New-Object Net.HttpListener
$server.Prefixes.Add($url)
try { $server.Start() } catch { Write-Host 'The game is already running.'; Start-Process $url; exit }
Write-Host "King of Marcos is running at $url"
Write-Host 'Close this window to stop.'
Start-Process $url

while ($server.IsListening) {
  $context = $server.GetContext(); $request = $context.Request; $response = $context.Response; $file = $null
  try {
    $name = [Uri]::UnescapeDataString($request.Url.AbsolutePath).TrimStart('/').Replace('/', '\')
    if ($name -eq '') { $name = 'index.html' }
    $path = [IO.Path]::GetFullPath($root + $name)
    if (-not $path.StartsWith($root, [StringComparison]::OrdinalIgnoreCase) -or -not [IO.File]::Exists($path)) { $response.StatusCode = 404; continue }
    $file = [IO.File]::OpenRead($path)
    $start = [long]0; $end = $file.Length - 1
    if ($request.Headers['Range'] -match '^bytes=(\d+)-(\d*)$') {
      $start = [long]$Matches[1]
      if ($Matches[2] -ne '') { $end = [Math]::Min($end, [long]$Matches[2]) }
      if ($start -gt $end) { $response.StatusCode = 416; continue }
      $response.StatusCode = 206
      $response.Headers['Content-Range'] = "bytes $start-$end/$($file.Length)"
    }
    $type = $types[[IO.Path]::GetExtension($path).ToLower()]
    $response.ContentType = $(if ($type) { $type } else { 'application/octet-stream' })
    $response.Headers['Accept-Ranges'] = 'bytes'
    $response.Headers['Cache-Control'] = 'no-cache'
    $response.Headers['Cross-Origin-Opener-Policy'] = 'same-origin'
    $response.Headers['Cross-Origin-Embedder-Policy'] = 'require-corp'
    $response.ContentLength64 = $end - $start + 1
    if ($request.HttpMethod -eq 'HEAD') { continue }
    [void]$file.Seek($start, 'Begin')
    $buffer = New-Object byte[] 262144
    $left = $end - $start + 1
    while ($left -gt 0) {
      $got = $file.Read($buffer, 0, [Math]::Min($left, $buffer.Length))
      if ($got -le 0) { break }
      $response.OutputStream.Write($buffer, 0, $got)
      $left -= $got
    }
  } catch { } finally { if ($file) { $file.Close() }; try { $response.Close() } catch { } }
}
