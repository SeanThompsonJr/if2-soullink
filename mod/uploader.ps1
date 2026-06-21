# Soul-Link uploader (fallback for when in-game HTTP isn't available).
#
# Watches the game's soullink_party.json and POSTs it to the tracker whenever
# it changes. Run this in a PowerShell window while you play.
#
#   powershell -ExecutionPolicy Bypass -File uploader.ps1 `
#       -SaveFile "C:\path\to\game\Saves\soullink_party.json" `
#       -SiteUrl  "https://your-app.onrender.com/api/sync"

param(
    [Parameter(Mandatory = $true)] [string]$SaveFile,
    [Parameter(Mandatory = $true)] [string]$SiteUrl
)

Write-Host "Watching $SaveFile -> $SiteUrl"
$last = ""

while ($true) {
    if (Test-Path $SaveFile) {
        try {
            $json = Get-Content -Raw -Path $SaveFile
            if ($json -and $json -ne $last) {
                $resp = Invoke-RestMethod -Uri $SiteUrl -Method Post -ContentType "application/json" -Body $json
                Write-Host ("[{0}] synced: {1}" -f (Get-Date -Format T), ($resp | ConvertTo-Json -Compress))
                $last = $json
            }
        }
        catch {
            Write-Host ("[{0}] upload failed: {1}" -f (Get-Date -Format T), $_.Exception.Message)
        }
    }
    Start-Sleep -Seconds 2
}
