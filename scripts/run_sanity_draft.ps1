param(
    [string]$Title = '',
    [string]$ImageUrl = ''
)

$ErrorActionPreference = 'Stop'

$python = 'C:\Users\jsukjin\AppData\Local\Python\bin\python.exe'
$script = Join-Path $PSScriptRoot 'create_sanity_draft.py'
$defaultImageUrl = 'https://pub-e282710badec49c19bb4a9ee383105cd.r2.dev/test/placeholder.jpg'

# Let Python supply the UTF-8 Korean default title. PowerShell 5.1 can decode
# Korean literals in a UTF-8-without-BOM .ps1 incorrectly.
$env:PYTHONUTF8 = '1'
$arguments = @($script, $Title, $(if ($ImageUrl) { $ImageUrl } else { $defaultImageUrl }))
& $python @arguments
if ($LASTEXITCODE -ne 0) {
    throw "Sanity draft creation failed with exit code $LASTEXITCODE"
}

Write-Host 'Draft creation completed.'
