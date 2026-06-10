Set WshShell = CreateObject("WScript.Shell")

scriptPath = WScript.ScriptFullName
folderPath = Left(scriptPath, InStrRev(scriptPath, "\"))
psPath = folderPath & "server.ps1"

WshShell.Run "powershell -ExecutionPolicy Bypass -File " & Chr(34) & psPath & Chr(34), 0, False

MsgBox "服务器已在后台启动！" & vbCrLf & vbCrLf & "请用手机浏览器访问:" & vbCrLf & "http://192.168.31.9:8080" & vbCrLf & vbCrLf & "确保手机和电脑连同一个WiFi", 64, "销售作战室"

Set WshShell = Nothing