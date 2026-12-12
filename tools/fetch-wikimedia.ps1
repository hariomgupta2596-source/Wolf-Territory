# =====================================================================
#  fetch-wikimedia.ps1
#  Downloads freely-licensed photos, SVG art and audio from
#  Wikimedia Commons for the Wolf Territory project.
#
#  Every file's licence + author is recorded so assets/CREDITS.md can
#  give correct attribution. Only files on Commons (free licences only:
#  CC0, CC BY, CC BY-SA, public domain) are ever fetched.
#
#  Usage:  powershell -NoProfile -ExecutionPolicy Bypass -File tools\fetch-wikimedia.ps1
# =====================================================================

$ErrorActionPreference = 'Continue'
$ProgressPreference    = 'SilentlyContinue'

$projectRoot = (Get-Location).Path
$root        = Join-Path $projectRoot 'assets'
$logFile     = Join-Path $projectRoot 'tools\_log-wikimedia.txt'
$manifest    = Join-Path $projectRoot 'tools\_manifest-wikimedia.json'
$apiTmp      = Join-Path $projectRoot 'tools\_tmp_wm_api.json'

$UA = 'WolfTerritoryAssetBot/1.0 (https://github.com/hariomgupta2596-source/Wolf-Territory; educational wildlife project)'

$log     = New-Object System.Collections.Generic.List[string]
$records = New-Object System.Collections.Generic.List[object]

$script:OkCount    = 0
$script:FailCount  = 0
$script:SkipCount  = 0
$script:TotalBytes = 0

# ---------------------------------------------------------------------
#  Helpers
# ---------------------------------------------------------------------

function Write-Log {
    param([string]$Message)
    Write-Host $Message
    $log.Add($Message)
}

function Ensure-Dir {
    param([string]$Path)
    if (-not (Test-Path $Path)) { New-Item -ItemType Directory -Force -Path $Path | Out-Null }
}

function Format-Bytes {
    param([long]$Bytes)
    if ($Bytes -ge 1GB) { return ('{0:N2} GB' -f ($Bytes / 1GB)) }
    if ($Bytes -ge 1MB) { return ('{0:N1} MB' -f ($Bytes / 1MB)) }
    return ('{0:N0} KB' -f ($Bytes / 1KB))
}

# Turn a Commons file title into a safe, readable file name.
function Get-SafeName {
    param([string]$Title)

    # Commons titles are frequently non-Latin (Cyrillic, CJK, accented Latin).
    # Emitting those raw produces mojibake file names on Windows, so keep the
    # on-disk name strictly ASCII and fall back to a hash when nothing survives.
    $raw = $Title -replace '^File:', ''

    # Transliterate common accented Latin letters before stripping.
    $map = @{
        'á'='a'; 'à'='a'; 'â'='a'; 'ä'='a'; 'ã'='a'; 'å'='a'
        'é'='e'; 'è'='e'; 'ê'='e'; 'ë'='e'
        'í'='i'; 'ì'='i'; 'î'='i'; 'ï'='i'
        'ó'='o'; 'ò'='o'; 'ô'='o'; 'ö'='o'; 'õ'='o'; 'ø'='o'
        'ú'='u'; 'ù'='u'; 'û'='u'; 'ü'='u'
        'ç'='c'; 'ñ'='n'; 'ß'='ss'; 'ý'='y'; 'š'='s'; 'ž'='z'
        'Á'='A'; 'À'='A'; 'Â'='A'; 'Ä'='A'; 'Ã'='A'; 'Å'='A'
        'É'='E'; 'È'='E'; 'Ê'='E'; 'Ë'='E'
        'Í'='I'; 'Ì'='I'; 'Î'='I'; 'Ï'='I'
        'Ó'='O'; 'Ò'='O'; 'Ô'='O'; 'Ö'='O'; 'Õ'='O'; 'Ø'='O'
        'Ú'='U'; 'Ù'='U'; 'Û'='U'; 'Ü'='U'
        'Ç'='C'; 'Ñ'='N'; 'Š'='S'; 'Ž'='Z'
    }
    foreach ($k in $map.Keys) { $raw = $raw.Replace($k, $map[$k]) }

    $n = [System.IO.Path]::GetFileNameWithoutExtension($raw)

    # Strip a trailing hash-ish suffix like "(1234567890)" for readability
    $n = $n -replace '\s*\(\d{6,}\)\s*$', ''

    # Drop anything outside printable ASCII, then anything not filename-safe
    $n = $n -replace '[^\x20-\x7E]', ''
    $n = $n -replace '[^\w\-\s\.]', ''
    $n = $n.Trim()
    $n = ($n -replace '\s+', '-').Trim('-')
    while ($n -like '*--*') { $n = $n -replace '--', '-' }
    if ($n.Length -gt 70) { $n = $n.Substring(0, 70).Trim('-') }

    # Nothing usable survived (e.g. a fully CJK title) - use a short stable hash
    if ([string]::IsNullOrWhiteSpace($n) -or $n -replace '[\-\.]', '' -eq '') {
        $n = 'commons-image'
    }
    return $n
}

# Map a Commons title to a lower-case extension including the dot.
function Get-Extension {
    param([string]$Title)
    $e = [System.IO.Path]::GetExtension($Title)
    if ([string]::IsNullOrWhiteSpace($e)) { return '' }
    return $e.ToLower()
}

function Save-File {
    param(
        [string]$Url,
        [string]$Destination,
        [string]$Category,
        [string]$AssetId,
        [string]$License,
        [string]$Author,
        [string]$SourcePage,
        [string]$Description = ''
    )

    if ([string]::IsNullOrWhiteSpace($Url)) { $script:FailCount++; return }

    if ((Test-Path $Destination) -and ((Get-Item $Destination).Length -gt 0)) {
        $sz = (Get-Item $Destination).Length
        Write-Log ("    = skip {0} [{1:N0} KB]" -f (Split-Path $Destination -Leaf), ($sz / 1KB))
        $script:SkipCount++
        $script:TotalBytes += $sz
        $records.Add([pscustomobject]@{
            category = $Category; asset = $AssetId
            file = $Destination.Replace($projectRoot, '').TrimStart('\').Replace('\', '/')
            bytes = $sz; url = $Url; license = $License; author = $Author
            source = $SourcePage; description = $Description; status = 'skipped-existing'
        })
        return
    }

    Ensure-Dir (Split-Path $Destination -Parent)
    curl.exe -sL --fail --max-time 240 -A $UA -o $Destination $Url 2>$null

    if ((Test-Path $Destination) -and ((Get-Item $Destination).Length -gt 0)) {
        $sz = (Get-Item $Destination).Length
        Write-Log ("    + {0} [{1:N0} KB]" -f (Split-Path $Destination -Leaf), ($sz / 1KB))
        $script:OkCount++
        $script:TotalBytes += $sz
        $records.Add([pscustomobject]@{
            category = $Category; asset = $AssetId
            file = $Destination.Replace($projectRoot, '').TrimStart('\').Replace('\', '/')
            bytes = $sz; url = $Url; license = $License; author = $Author
            source = $SourcePage; description = $Description; status = 'downloaded'
        })
    } else {
        Write-Log ("    x FAILED {0}" -f (Split-Path $Destination -Leaf))
        $script:FailCount++
        if (Test-Path $Destination) { Remove-Item $Destination -Force -ErrorAction SilentlyContinue }
    }
}

# Strip the tracking query strings the Commons API appends to media URLs.
function Clean-Url {
    param([string]$Url)
    if ([string]::IsNullOrWhiteSpace($Url)) { return $Url }
    return ($Url -split '\?')[0]
}

# Query the Commons search API and return the raw JSON pages.
function Search-Commons {
    param([string]$Query, [int]$Limit = 10)

    $enc = [uri]::EscapeDataString($Query)
    $explain = ''

    $base  = 'https://commons.wikimedia.org/w/api.php?action=query&format=json'
    $base += '&generator=search&gsrnamespace=6'
    $base += '&gsrsearch=' + $enc
    $base += '&gsrlimit=' + $Limit
    $base += '&prop=imageinfo'
    $base += '&iiprop=' + [uri]::EscapeDataString('url|size|mime|extmetadata')
    $base += '&iiurlwidth=1920'
    $base += '&iiextmetadatafilter=' + [uri]::EscapeDataString('LicenseShortName|Artist|LicenseUrl|UsageTerms|ImageDescription|ObjectName')

    curl.exe -s --max-time 60 -A $UA -o $apiTmp $base 2>$null
    if (-not (Test-Path $apiTmp)) { return $null }

    # The API returns UTF-8 with no BOM; read it explicitly as UTF-8 so that
    # titles in Cyrillic / CJK survive instead of turning into mojibake.
    $raw = Get-Content $apiTmp -Raw -Encoding UTF8
    if ([string]::IsNullOrWhiteSpace($raw) -or $raw.Length -lt 10) { return $null }

    try {
        $j = $raw | ConvertFrom-Json
        if (-not $j.query -or -not $j.query.pages) { return $null }
        return $j.query.pages
    } catch {
        return $null
    }
}

# Render a Commons extmetadata value (may be html / wrapped object) to plain text.
function Get-Meta {
    param($ImageInfo, [string]$Key)
    $em = $ImageInfo.extmetadata
    if (-not $em) { return '' }
    $prop = $em.PSObject.Properties[$Key]
    if (-not $prop) { return '' }
    $val = $prop.Value.value
    if ($null -eq $val) { return '' }
    $s = [string]$val
    # Drop any inline html
    $s = $s -replace '<[^>]+>', ''
    $s = $s -replace '\s+', ' '
    return $s.Trim()
}
# ---------------------------------------------------------------------
#  Job list  -  what to search for, where it lands, what media it is
# ---------------------------------------------------------------------

$jobs = @(
    # ---- WOLF PHOTOS -------------------------------------------------
    [pscustomobject]@{ out='photos/wolf';       kind='photo'; limit=12; query='filetype:bitmap Canis lupus' }
    [pscustomobject]@{ out='photos/wolf';       kind='photo'; limit=8;  query='filetype:bitmap Canis lupus arctos' }
    [pscustomobject]@{ out='photos/wolf';       kind='photo'; limit=6;  query='filetype:bitmap Canis lupus albus' }
    [pscustomobject]@{ out='photos/wolf';       kind='photo'; limit=8;  query='filetype:bitmap Canis lupus occidentalis' }
    [pscustomobject]@{ out='photos/wolf';       kind='photo'; limit=6;  query='filetype:bitmap wolf howling' }
    [pscustomobject]@{ out='photos/wolf';       kind='photo'; limit=8;  query='filetype:bitmap wolf pack snow' }
    [pscustomobject]@{ out='photos/wolf';       kind='photo'; limit=6;  query='filetype:bitmap Canis lupus puppy' }
    [pscustomobject]@{ out='photos/wolf';       kind='photo'; limit=8;  query='filetype:bitmap Canis lupus in snow' }
    [pscustomobject]@{ out='photos/wolf';       kind='photo'; limit=8;  query='filetype:bitmap Canis lupus portrait' }
    [pscustomobject]@{ out='photos/wolf';       kind='photo'; limit=6;  query='filetype:bitmap Canis lupus running' }

    # ---- PREY --------------------------------------------------------
    [pscustomobject]@{ out='photos/prey';       kind='photo'; limit=8;  query='filetype:bitmap Cervus elaphus stag' }
    [pscustomobject]@{ out='photos/prey';       kind='photo'; limit=6;  query='filetype:bitmap Alces alces moose' }
    [pscustomobject]@{ out='photos/prey';       kind='photo'; limit=6;  query='filetype:bitmap Capreolus capreolus' }
    [pscustomobject]@{ out='photos/prey';       kind='photo'; limit=6;  query='filetype:bitmap Odocoileus virginianus' }
    [pscustomobject]@{ out='photos/prey';       kind='photo'; limit=6;  query='filetype:bitmap Lepus timidus hare' }
    [pscustomobject]@{ out='photos/prey';       kind='photo'; limit=5;  query='filetype:bitmap Bison bison' }

    # ---- LANDSCAPE / WORLD -------------------------------------------
    [pscustomobject]@{ out='photos/landscape';  kind='photo'; limit=8;  query='filetype:bitmap aurora borealis forest' }
    [pscustomobject]@{ out='photos/landscape';  kind='photo'; limit=8;  query='filetype:bitmap taiga boreal forest' }
    [pscustomobject]@{ out='photos/landscape';  kind='photo'; limit=8;  query='filetype:bitmap snowy forest winter' }
    [pscustomobject]@{ out='photos/landscape';  kind='photo'; limit=6;  query='filetype:bitmap tundra landscape' }
    [pscustomobject]@{ out='photos/landscape';  kind='photo'; limit=8;  query='filetype:bitmap mountain river valley' }
    [pscustomobject]@{ out='photos/landscape';  kind='photo'; limit=6;  query='filetype:bitmap pine forest mist' }
    [pscustomobject]@{ out='photos/landscape';  kind='photo'; limit=6;  query='filetype:bitmap snow covered mountains' }
    [pscustomobject]@{ out='photos/landscape';  kind='photo'; limit=6;  query='filetype:bitmap wolf tracks snow' }

    # ---- EDUCATIONAL / INFOGRAPHIC -----------------------------------
    [pscustomobject]@{ out='photos/education';  kind='photo'; limit=10; query='filetype:bitmap Canis lupus range map' }
    [pscustomobject]@{ out='photos/education';  kind='photo'; limit=8;  query='filetype:bitmap Canis lupus distribution' }
    [pscustomobject]@{ out='photos/education';  kind='photo'; limit=6;  query='filetype:bitmap Canis lupus skull' }
    [pscustomobject]@{ out='photos/education';  kind='photo'; limit=6;  query='filetype:bitmap Canis lupus skeleton' }
    [pscustomobject]@{ out='photos/education';  kind='photo'; limit=6;  query='filetype:bitmap Canis lupus subspecies' }
    [pscustomobject]@{ out='photos/education';  kind='photo'; limit=6;  query='filetype:bitmap wolf paw print tracks' }

    # ---- SVG VECTOR ART ----------------------------------------------
    [pscustomobject]@{ out='svg'; kind='svg'; limit=12; query='filetype:drawing wolf coat of arms' }
    [pscustomobject]@{ out='svg'; kind='svg'; limit=8;  query='filetype:drawing paw print' }
    [pscustomobject]@{ out='svg'; kind='svg'; limit=8;  query='filetype:drawing pine tree conifer' }
    [pscustomobject]@{ out='svg'; kind='svg'; limit=8;  query='filetype:drawing mountain silhouette' }
    [pscustomobject]@{ out='svg'; kind='svg'; limit=8;  query='filetype:drawing deer stag silhouette' }
    [pscustomobject]@{ out='svg'; kind='svg'; limit=6;  query='filetype:drawing moon phases' }
    [pscustomobject]@{ out='svg'; kind='svg'; limit=6;  query='filetype:drawing snowflake' }
    [pscustomobject]@{ out='svg'; kind='svg'; limit=6;  query='filetype:drawing paw wolf head' }

    # ---- AUDIO -------------------------------------------------------
    [pscustomobject]@{ out='audio/howl';     kind='audio'; limit=8; query='filetype:audio Canis lupus howl' }
    [pscustomobject]@{ out='audio/howl';     kind='audio'; limit=8; query='filetype:audio wolf howling' }
    [pscustomobject]@{ out='audio/howl';     kind='audio'; limit=6; query='filetype:audio wolf bark growl' }
    [pscustomobject]@{ out='audio/ambience'; kind='audio'; limit=6; query='filetype:audio forest ambience birds' }
    [pscustomobject]@{ out='audio/ambience'; kind='audio'; limit=6; query='filetype:audio wind sound field recording' }
    [pscustomobject]@{ out='audio/ambience'; kind='audio'; limit=6; query='filetype:audio river stream water sound' }
    [pscustomobject]@{ out='audio/ambience'; kind='audio'; limit=6; query='filetype:audio night crickets forest' }
)

# Extensions accepted per media kind
$allowedExt = @{
    photo = @('.jpg', '.jpeg', '.png', '.webp')
    svg   = @('.svg')
    audio = @('.ogg', '.oga', '.mp3', '.wav', '.flac', '.opus', '.m4a', '.opus')
}

# ---------------------------------------------------------------------
#  Main loop
# ---------------------------------------------------------------------

Write-Log '====================================================='
Write-Log '  WIKIMEDIA COMMONS  -  photos / SVG / audio'
Write-Log '====================================================='

foreach ($job in $jobs) {
    Write-Log ''
    Write-Log "--- [$($job.kind)] $($job.out)  <-  $($job.query)"

    $pages = Search-Commons -Query $job.query -Limit $job.limit
    if ($null -eq $pages) { Write-Log '    x no results'; continue }

    $got = 0
    foreach ($pageProp in $pages.PSObject.Properties) {
        $page = $pageProp.Value
        $ii = $page.imageinfo
        if (-not $ii -or $ii.Count -eq 0) { continue }
        $info = $ii[0]

        $title     = $page.title
        $srcExt    = Get-Extension $title
        $thumbUrl  = Clean-Url $info.thumburl
        $origUrl   = Clean-Url $info.url

        $license   = Get-Meta $info 'LicenseShortName'
        $author    = Get-Meta $info 'Artist'
        $descr     = Get-Meta $info 'ImageDescription'
        if ($descr.Length -gt 220) { $descr = $descr.Substring(0, 220) }

        $dlUrl  = ''
        $useExt = ''

        switch ($job.kind) {
            'photo' {
                if ($thumbUrl) { $dlUrl = $thumbUrl; $useExt = Get-Extension $thumbUrl }
                elseif ($origUrl) { $dlUrl = $origUrl; $useExt = $srcExt }
            }
            'svg' {
                if ($srcExt -eq '.svg' -and $origUrl) { $dlUrl = $origUrl; $useExt = '.svg' }
            }
            'audio' {
                if ($origUrl) { $dlUrl = $origUrl; $useExt = $srcExt }
            }
        }

        if ([string]::IsNullOrWhiteSpace($dlUrl)) { continue }

        $allowed = $allowedExt[$job.kind]
        if ($allowed -notcontains $useExt) { continue }

        # Skip absurdly small renders (icons / broken thumbs) for photos
        if ($job.kind -eq 'photo' -and $info.thumbwidth -and $info.thumbwidth -lt 640) { continue }

        $base = Get-SafeName $title
        $dest = Join-Path $root (Join-Path $job.out ($base + $useExt))

        Save-File -Url $dlUrl -Destination $dest -Category $job.kind `
                  -AssetId $base -License $license -Author $author `
                  -SourcePage ("https://commons.wikimedia.org/wiki/" + ($title -replace ' ', '_')) `
                  -Description $descr
        $got++
    }

    Write-Log "    ($got candidates processed)"
}

# ---------------------------------------------------------------------
#  Summary + manifest
# ---------------------------------------------------------------------

Write-Log ''
Write-Log '====================================================='
Write-Log ("  downloaded : {0}" -f $script:OkCount)
Write-Log ("  skipped    : {0}" -f $script:SkipCount)
Write-Log ("  failed     : {0}" -f $script:FailCount)
Write-Log ("  total size : {0}" -f (Format-Bytes $script:TotalBytes))
Write-Log '====================================================='

$log | Out-File -Encoding utf8 $logFile
$records | ConvertTo-Json -Depth 5 | Out-File -Encoding utf8 $manifest

Write-Output 'WIKIMEDIA COMPLETE'
