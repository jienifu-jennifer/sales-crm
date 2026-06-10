$port = 8080
$ip = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.IPAddress -like '192.168.*' -or $_.IPAddress -like '10.*' -or $_.IPAddress -like '172.16.*' } | Select-Object -First 1).IPAddress

if (-not $ip) {
    $ip = "127.0.0.1"
}

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://+:$port/")
$listener.Start()

clear
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "    销售作战室 - 本地服务器已启动        " -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "电脑访问: http://localhost:$port" -ForegroundColor Green
Write-Host "手机访问: http://${ip}:$port" -ForegroundColor Yellow
Write-Host ""
Write-Host "请确保手机和电脑连接同一个WiFi" -ForegroundColor Gray
Write-Host "按 Ctrl+C 停止服务器" -ForegroundColor Gray
Write-Host ""

function Get-ContentType($ext) {
    switch ($ext.ToLower()) {
        '.html' { 'text/html; charset=utf-8' }
        '.css'  { 'text/css; charset=utf-8' }
        '.js'   { 'application/javascript; charset=utf-8' }
        '.json' { 'application/json; charset=utf-8' }
        '.png'  { 'image/png' }
        '.jpg'  { 'image/jpeg' }
        '.jpeg' { 'image/jpeg' }
        '.svg'  { 'image/svg+xml' }
        default { 'application/octet-stream' }
    }
}

try {
    while ($listener.IsListening) {
        $task = $listener.GetContextAsync()
        while (-not $task.IsCompleted) {
            Start-Sleep -Milliseconds 100
        }
        $context = $task.Result
        $request = $context.Request
        $response = $context.Response

        $urlPath = $request.Url.LocalPath
        if ($urlPath -eq '/') { $urlPath = '/index.html' }

        $safePath = $urlPath -replace '\.\.', '' -replace '[<>|*?"]', ''
        $filePath = Join-Path $root ($safePath.TrimStart('/') -replace '/', '\')

        if (Test-Path $filePath -PathType Leaf) {
            $ext = [System.IO.Path]::GetExtension($filePath)
            $response.ContentType = Get-ContentType $ext
            $bytes = [System.IO.File]::ReadAllBytes($filePath)
            $response.OutputStream.Write($bytes, 0, $bytes.Length)
            Write-Host "[$(Get-Date -Format 'HH:mm:ss')] 200 $urlPath" -ForegroundColor DarkGray
        } else {
            $response.StatusCode = 404
            $msg = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found: $urlPath")
            $response.OutputStream.Write($msg, 0, $msg.Length)
            Write-Host "[$(Get-Date -Format 'HH:mm:ss')] 404 $urlPath" -ForegroundColor Red
        }
        $response.Close()
    }
} finally {
    $listener.Stop()
    $listener.Close()
    Write-Host "`n服务器已停止" -ForegroundColor Yellow
}
