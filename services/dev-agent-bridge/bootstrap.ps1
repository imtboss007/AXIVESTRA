$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$secrets = Join-Path $root "secrets"
New-Item -ItemType Directory -Force -Path $secrets | Out-Null

function New-Secret {
  $bytes = New-Object byte[] 32
  [System.Security.Cryptography.RandomNumberGenerator]::Fill($bytes)
  return [Convert]::ToHexString($bytes).ToLowerInvariant()
}

$bridgePath = Join-Path $secrets "dev_bridge_token"
if (-not (Test-Path $bridgePath)) {
  Set-Content -NoNewline -Encoding ascii -Path $bridgePath -Value (New-Secret)
}

$githubPath = Join-Path $secrets "github_token"
if (-not (Test-Path $githubPath)) {
  Set-Content -NoNewline -Encoding ascii -Path $githubPath -Value "PASTE_FINE_GRAINED_GITHUB_TOKEN_HERE"
}

$envPath = Join-Path $root ".env"
$examplePath = Join-Path $root ".env.example"
if (-not (Test-Path $envPath)) {
  Copy-Item $examplePath $envPath
}

Write-Host "Local bridge secret created: $bridgePath"
Write-Host "Replace the placeholder in $githubPath with a fine-grained token limited to this repository."
Write-Host "Required token permissions: Contents (read/write), Pull requests (read/write)."
Write-Host "Do not commit the secrets directory or .env file."
