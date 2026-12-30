<#
.SYNOPSIS
    Configures process-local JAVA_HOME, ANDROID_HOME, ANDROID_SDK_ROOT, and PATH
    for building the RePart Android app using the portable toolchain under
    %LOCALAPPDATA%\RePart\toolchain.

.DESCRIPTION
    Dot-source this script in a PowerShell session:
        . .\tools\android-env.ps1

    Global and user environment variables are not modified.
#>
[CmdletBinding()]
param(
    [switch]$Quiet
)

$toolchainRoot = Join-Path $env:LOCALAPPDATA "RePart\toolchain"
$jdkHome = Join-Path $toolchainRoot "jdk-21"
$sdkHome = Join-Path $toolchainRoot "android-sdk"

if (-not (Test-Path (Join-Path $jdkHome "bin\java.exe"))) {
    Write-Warning "Portable JDK 21 not found at: $jdkHome"
}
if (-not (Test-Path (Join-Path $sdkHome "cmdline-tools\latest\bin\sdkmanager.bat"))) {
    Write-Warning "Portable Android SDK cmdline-tools not found at: $sdkHome"
}

$env:JAVA_HOME = $jdkHome
$env:ANDROID_HOME = $sdkHome
$env:ANDROID_SDK_ROOT = $sdkHome

$prependPaths = @(
    (Join-Path $jdkHome "bin"),
    (Join-Path $sdkHome "cmdline-tools\latest\bin"),
    (Join-Path $sdkHome "platform-tools")
)

$currentParts = @($env:PATH -split ';' | Where-Object { $_ -and ($prependPaths -notcontains $_) })
$env:PATH = (($prependPaths + $currentParts) -join ';')

if (-not $Quiet) {
    Write-Host "RePart Android environment configured (process-local):"
    Write-Host "  JAVA_HOME        = $env:JAVA_HOME"
    Write-Host "  ANDROID_HOME     = $env:ANDROID_HOME"
    Write-Host "  ANDROID_SDK_ROOT = $env:ANDROID_SDK_ROOT"
}
