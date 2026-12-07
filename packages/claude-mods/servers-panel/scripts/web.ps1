# Tells which listening ports answer HTTP or TLS: all probed at once, a web answer kept per process, a not-web one for 60 s

$PROBE_MS = 800
$RECHECK_S = 60

# A web answer holds for the life of its key; a not-web one only until it is old enough to probe again
function Test-Fresh($answer, $now) {
  $answer.isWeb -or ($now - $answer.at -lt $RECHECK_S)
}

# A wildcard bind is reached on loopback
function Get-ProbeAddress($bound) {
  switch ($bound) { '0.0.0.0' { '127.0.0.1' } '::' { '::1' } default { $bound } }
}

# A probe is done once its connect failed or its answer arrived
function Test-Done($probe) {
  $probe.connect.IsFaulted -or ($probe.isSent -and $probe.client.Available -gt 0)
}

function Test-Web($targets) {
  $answers = @{}
  if (-not $targets) { return $answers }

  $probes = foreach ($target in $targets) {
    $client = New-Object Net.Sockets.TcpClient ([Net.IPAddress]::Parse($target.address).AddressFamily)
    @{ key = $target.key; client = $client; connect = $client.ConnectAsync($target.address, $target.port); isSent = $false }
  }

  # Each request goes out as its connect lands; the wait ends when every probe is done
  $request = [Text.Encoding]::ASCII.GetBytes("HEAD / HTTP/1.0`r`nHost: localhost`r`n`r`n")
  $deadline = [DateTime]::UtcNow.AddMilliseconds($PROBE_MS)
  do {
    Start-Sleep -Milliseconds 25
    foreach ($probe in $probes) {
      if (-not $probe.isSent -and $probe.connect.Status -eq 'RanToCompletion') {
        try { $probe.client.GetStream().Write($request, 0, $request.Length) } catch {}
        $probe.isSent = $true
      }
    }
  } while (@($probes | Where-Object { -not (Test-Done $_) }).Count -and [DateTime]::UtcNow -lt $deadline)

  # An HTTP status line, or a TLS alert record (0x15 0x03) from an HTTPS server
  foreach ($probe in $probes) {
    $head = New-Object byte[] 5
    $read = 0
    try { if ($probe.client.Available -gt 0) { $read = $probe.client.GetStream().Read($head, 0, 5) } } catch {}
    $isHttp = $read -eq 5 -and [Text.Encoding]::ASCII.GetString($head) -eq 'HTTP/'
    $isTls = $read -ge 2 -and $head[0] -eq 0x15 -and $head[1] -eq 0x03
    $answers[$probe.key] = $isHttp -or $isTls
    $probe.client.Close()
  }
  $answers
}

# Probes what the cache doesn't hold fresh, and keeps only the keys still listening
function Get-WebAnswers($targets, $cachePath) {
  $cache = @{}
  if (Test-Path $cachePath) {
    (Get-Content $cachePath -Raw | ConvertFrom-Json).PSObject.Properties | ForEach-Object { $cache[$_.Name] = $_.Value }
  }

  $now = [DateTimeOffset]::UtcNow.ToUnixTimeSeconds()
  $probed = Test-Web @($targets | Where-Object { -not (Test-Fresh $cache[$_.key] $now) })
  $answers = @{}
  foreach ($target in $targets) {
    $answers[$target.key] = if ($probed.ContainsKey($target.key)) { @{ isWeb = $probed[$target.key]; at = $now } } else { $cache[$target.key] }
  }

  # Nothing probed and nothing gone: the file already holds these answers
  if ($probed.Count -or $answers.Count -ne $cache.Count) {
    ConvertTo-Json -InputObject $answers -Compress | Set-Content $cachePath -Encoding UTF8
  }
  $answers
}
