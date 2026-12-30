param(
 [ValidateSet('list','remove','dismiss','support','resolve')][string]$Command = 'list',
 [string]$ReportId
)
$ErrorActionPreference = 'Stop'
$keyFile = Join-Path $env:LOCALAPPDATA 'RePart\moderator.xml'
if (-not (Test-Path -LiteralPath $keyFile)) { throw 'No local operator key. Use the CLI setup described in README.md.' }
$oldKey = $env:REPART_MODERATOR
$oldApi = $env:REPART_API
try {
 $credential = Import-Clixml -LiteralPath $keyFile
 $env:REPART_MODERATOR = $credential.GetNetworkCredential().Password
 $env:REPART_API = 'https://repart-board.osmo-acks.workers.dev/v2'
 node (Join-Path $PSScriptRoot 'moderate.mjs') $Command $ReportId
 if ($LASTEXITCODE -ne 0) { throw 'Moderation command failed.' }
} finally {
 $env:REPART_MODERATOR = $oldKey
 $env:REPART_API = $oldApi
}
