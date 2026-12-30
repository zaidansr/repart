[CmdletBinding()]
param(
    [switch]$Bundle,
    [switch]$UseInstalledSdk
)
$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
Push-Location $repo
try {
    if (-not $UseInstalledSdk) { . "$PSScriptRoot\android-env.ps1" -Quiet }
    $expected = Join-Path $env:ANDROID_HOME 'build-tools\37.0.0'
    if (-not (Test-Path -LiteralPath "$expected\apksigner.bat")) {
        throw 'Android SDK 37 build tools missing. See MOBILE.md.'
    }
    npm.cmd run sync
    if ($LASTEXITCODE) { throw 'Capacitor sync failed.' }
    $tasks = @(':app:assembleDebug')
    if ($Bundle) { $tasks += ':app:bundleRelease' }
    Push-Location android
    try {
        .\gradlew.bat @tasks --console=plain --max-workers=3
        if ($LASTEXITCODE) { throw 'Android build failed.' }
    } finally { Pop-Location }
    $apk = 'android\app\build\outputs\apk\debug\app-debug.apk'
    & "$expected\apksigner.bat" verify --verbose $apk
    if ($LASTEXITCODE) { throw 'Debug APK verification failed.' }
    $artifacts = Join-Path $repo 'release'
    New-Item -ItemType Directory -Force -Path $artifacts | Out-Null
    Copy-Item -LiteralPath $apk -Destination "$artifacts\RePart-test.apk"
    Get-FileHash "$artifacts\RePart-test.apk" | Format-List Path,Hash
    if ($Bundle) {
        $aab = 'android\app\build\outputs\bundle\release\app-release.aab'
        Copy-Item -LiteralPath $aab -Destination "$artifacts\RePart-unsigned.aab"
        Get-FileHash "$artifacts\RePart-unsigned.aab" | Format-List Path,Hash
        Write-Host 'Sign the release bundle with the publisher upload key before submitting to Google Play.'
    }
} finally { Pop-Location }
