# Local configuration helper. Values are never printed. Empty entry preserves current setting.
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$path = Join-Path $PSScriptRoot '.env'
node scripts/setup-env.mjs
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
$keys = @('GROQ_API_KEY','GOOGLE_CLIENT_ID','GOOGLE_CLIENT_SECRET','INSTAGRAM_CLIENT_ID','INSTAGRAM_CLIENT_SECRET','FACEBOOK_APP_ID','FACEBOOK_APP_SECRET','TIKTOK_CLIENT_KEY','TIKTOK_CLIENT_SECRET','LINKEDIN_CLIENT_ID','LINKEDIN_CLIENT_SECRET','PINTEREST_APP_ID','PINTEREST_APP_SECRET')
Write-Host 'Enter your own developer credentials. Press Enter to keep existing values.'
Write-Host 'Groq: https://console.groq.com/keys. Other portals: SOCIAL-API-SETUP.md.'
$lines = [System.IO.File]::ReadAllLines($path)
foreach ($key in $keys) {
  $secret = Read-Host "$key" -AsSecureString
  $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secret)
  try { $value = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr).Trim() } finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr); $secret.Dispose() }
  if (!$value) { continue }
  if ($value -notmatch '^[A-Za-z0-9._~+/=:-]+$') { Write-Warning "Skipped $key because it contains unsupported characters. Set it manually in .env."; continue }
  $found = $false
  for ($i=0; $i -lt $lines.Length; $i++) { if ($lines[$i] -match "^\s*$key\s*=") { $lines[$i] = "$key=$value"; $found = $true } }
  if (!$found) { $lines += "$key=$value" }
  $value = $null
}
[System.IO.File]::WriteAllLines($path, [string[]]$lines, (New-Object System.Text.UTF8Encoding($false)))
Write-Host 'Saved locally. Do not share your .env file. Restart the application after configuration.'
node scripts/check-integrations.mjs
