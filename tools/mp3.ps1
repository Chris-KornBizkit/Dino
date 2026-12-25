param($in,$out,[int]$kbps=128)
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null=[Windows.Storage.StorageFile,Windows.Storage,ContentType=WindowsRuntime];$null=[Windows.Media.Transcoding.MediaTranscoder,Windows.Media,ContentType=WindowsRuntime];$null=[Windows.Media.MediaProperties.MediaEncodingProfile,Windows.Media,ContentType=WindowsRuntime];$null=[Windows.Media.Transcoding.PrepareTranscodeResult,Windows.Media,ContentType=WindowsRuntime]
$m=[System.WindowsRuntimeSystemExtensions].GetMethods()
$op=$m | ? { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' } | select -First 1
$ap=$m | ? { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncActionWithProgress`1' } | select -First 1
function Wait-Op($o,$t){ $k=$op.MakeGenericMethod($t).Invoke($null,@($o)); $k.Wait() | Out-Null; $k.Result }
$i=Wait-Op ([Windows.Storage.StorageFile]::GetFileFromPathAsync($in)) ([Windows.Storage.StorageFile])
$f=Wait-Op ([Windows.Storage.StorageFolder]::GetFolderFromPathAsync((Split-Path $out))) ([Windows.Storage.StorageFolder])
$o=Wait-Op ($f.CreateFileAsync((Split-Path $out -Leaf),[Windows.Storage.CreationCollisionOption]::ReplaceExisting)) ([Windows.Storage.StorageFile])
$p=[Windows.Media.MediaProperties.MediaEncodingProfile]::CreateMp3([Windows.Media.MediaProperties.AudioEncodingQuality]::High)
$p.Audio.Bitrate=$kbps*1000
$t=New-Object Windows.Media.Transcoding.MediaTranscoder
$r=Wait-Op ($t.PrepareFileTranscodeAsync($i,$o,$p)) ([Windows.Media.Transcoding.PrepareTranscodeResult])
if(-not $r.CanTranscode){ throw $r.FailureReason }
$k=$ap.MakeGenericMethod([double]).Invoke($null,@($r.TranscodeAsync())); $k.Wait() | Out-Null
'{0} {1} bytes' -f $out,(Get-Item $out).Length
