$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
function Read-Private([string]$Prompt) {
    $secure = Read-Host $Prompt -AsSecureString
    $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
    try { return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) }
    finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }
}
try {
    $env:SIGNAL_STRIPE_SETUP_KEY = Read-Private 'Stripe sandbox secret key (sk_test_...) - if already set, press Enter'
    $env:SIGNAL_STRIPE_SETUP_WEBHOOK = Read-Private 'Webhook signing secret (whsec_...) - if already set, press Enter'
    node scripts/setup-stripe.mjs
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
} finally {
    Remove-Item Env:SIGNAL_STRIPE_SETUP_KEY -ErrorAction SilentlyContinue
    Remove-Item Env:SIGNAL_STRIPE_SETUP_WEBHOOK -ErrorAction SilentlyContinue
}
