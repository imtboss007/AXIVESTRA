$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $root

$envPath = Join-Path $root ".env"
$examplePath = Join-Path $root ".env.example"

if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
  throw "Docker Desktop / Docker Compose is required. Install Docker Desktop, start it, then run this script again."
}

if (-not (Test-Path $envPath)) {
  Copy-Item $examplePath $envPath
}

function New-LocalSecret {
  $bytes = New-Object byte[] 48
  $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()\n  try { $rng.GetBytes($bytes) } finally { $rng.Dispose() }
  return [Convert]::ToBase64String($bytes).TrimEnd("=").Replace("+", "-").Replace("/", "_")
}

$lines = [System.Collections.Generic.List[string]]::new()
(Get-Content -LiteralPath $envPath) | ForEach-Object { $lines.Add([string]$_) }

$secretKeys = @(
  "ESTATEFLOW_BRIDGE_TOKEN",
  "ESTATEFLOW_WEBHOOK_TOKEN",
  "AXIVESTRA_DOCUMENT_AGENT_TOKEN"
)

$generated = @{}
foreach ($key in $secretKeys) {
  $found = $false
  for ($i = 0; $i -lt $lines.Count; $i++) {
    if ($lines[$i] -match ("^" + [regex]::Escape($key) + "=(.*)$")) {
      $found = $true
      $current = $Matches[1]
      if ($current.Length -lt 32 -or $current -match "^(replace_|change_me|your_)") {
        $current = New-LocalSecret
        $lines[$i] = "${key}=$current"
        $generated[$key] = $current
      }
      break
    }
  }
  if (-not $found) {
    $current = New-LocalSecret
    $lines.Add("${key}=$current")
    $generated[$key] = $current
  }
}

[System.IO.File]::WriteAllLines($envPath, $lines, [System.Text.UTF8Encoding]::new($false))

Write-Host "Starting AXIVESTRA's local Document Agent, private Ollama model and WhatsApp Hub..." -ForegroundColor Cyan
docker compose up -d --build
if ($LASTEXITCODE -ne 0) {
  throw "Docker Compose failed. Run 'docker compose logs' from this folder for details."
}

Write-Host ""
Write-Host "Local stack start requested. First run downloads Docling dependencies and the local Qwen model." -ForegroundColor Yellow
Write-Host "Agent endpoint: http://127.0.0.1:8765"
Write-Host "Hub endpoint:   http://127.0.0.1:47822"
Write-Host ""
Write-Host "Paste this token into AXIVESTRA > Documents > Document Intelligence Centre > Agent access token:" -ForegroundColor Green
$agentTokenLine = Get-Content -LiteralPath $envPath | Where-Object { $_ -like "AXIVESTRA_DOCUMENT_AGENT_TOKEN=*" } | Select-Object -First 1\n$agentToken = $agentTokenLine -replace "^AXIVESTRA_DOCUMENT_AGENT_TOKEN=", ""\nWrite-Host $agentToken
Write-Host ""
Write-Host "To use WhatsApp linked-device intake, set ESTATEFLOW_GATEWAY_PROVIDER=baileys in this .env and restart the hub. Use your WhatsApp 'Message yourself' chat by default." -ForegroundColor Cyan
Write-Host "Check container status with: docker compose ps"
