param(
  [int]$Port = 4173,
  [string]$HostAddr = "127.0.0.1"
)

$ErrorActionPreference = "Stop"
$url = "http://${HostAddr}:${Port}/"

try {
  $resp = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 5
} catch {
  Write-Output "DOCTOR FAIL: Could not reach $url ($($_.Exception.Message))"
  exit 1
}

if ($resp.StatusCode -ne 200) {
  Write-Output "DOCTOR FAIL: Expected HTTP 200 from $url, got $($resp.StatusCode)"
  exit 1
}

$body = [string]$resp.Content
if ($body -notmatch '<div id="root">' -or $body -notmatch 'Stylush') {
  Write-Output "DOCTOR FAIL: Response from $url does not contain Stylush root markup"
  exit 1
}

$sha = (git rev-parse --short HEAD 2>$null)
if (-not $sha) { $sha = "unknown" }

Write-Output "DOCTOR PASS: $url (commit $sha)"
exit 0
