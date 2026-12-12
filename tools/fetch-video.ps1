# =====================================================================
#  fetch-video.ps1
#  Downloads free stock b-roll footage for the Wolf Territory project
#  from two no-attribution-required sources:
#
#    * Coverr  - Coverr License: free for commercial & personal use,
#                no attribution required.  (https://coverr.co/license)
#    * Mixkit  - Mixkit Free Stock Video License: free to use, no
#                attribution required.  (https://mixkit.co/license/)
#
#  Usage:  powershell -NoProfile -ExecutionPolicy Bypass -File tools\fetch-video.ps1
#          powershell ... -File tools\fetch-video.ps1 -MaxClips 40
# =====================================================================

param(
    [int]$MaxClips = 28,
    [string]$Quality = '720p'
)

$ErrorActionPreference = 'Continue'
$ProgressPreference    = 'SilentlyContinue'

$projectRoot = (Get-Location).Path
$root        = Join-Path $projectRoot 'assets'
$logFile     = Join-Path $projectRoot 'tools\_log-video.txt'
$manifest    = Join-Path $projectRoot 'tools\_manifest-video.json'

$UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36'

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

# Verify a downloaded file really is an MP4 (ISO-BMFF 'ftyp' box).
function Test-Mp4 {
    param([string]$Path)
    if (-not (Test-Path $Path)) { return $false }
    $fi = New-Object System.IO.FileInfo($Path)
    if ($fi.Length -lt 4096) { return $false }
    try {
        $fs = [System.IO.File]::OpenRead($Path)
        $buf = New-Object byte[] 12
        $fs.Read($buf, 0, 12) | Out-Null
        $fs.Close()
        $tag = [System.Text.Encoding]::ASCII.GetString($buf, 4, 4)
        return ($tag -eq 'ftyp')
    } catch { return $false }
}

function Test-Image {
    param([string]$Path)
    if (-not (Test-Path $Path)) { return $false }
    if ((Get-Item $Path).Length -lt 1024) { return $false }
    try {
        $fs = [System.IO.File]::OpenRead($Path)
        $buf = New-Object byte[] 4
        $fs.Read($buf, 0, 4) | Out-Null
        $fs.Close()
        # JPEG FFD8FF  |  PNG 89504E47
        if ($buf[0] -eq 0xFF -and $buf[1] -eq 0xD8) { return $true }
        if ($buf[0] -eq 0x89 -and $buf[1] -eq 0x50) { return $true }
        return $false
    } catch { return $false }
}

function Download-Url {
    param([string]$Url, [string]$Destination)
    curl.exe -sL --fail --max-time 300 -A $UA -o $Destination $Url 2>$null
    return (Test-Path $Destination)
}

function Save-Mp4 {
    param(
        [string[]]$UrlCandidates,
        [string]$Destination,
        [string]$Category,
        [string]$AssetId,
        [string]$License,
        [string]$SourcePage
    )

    if ((Test-Path $Destination) -and (Test-Mp4 $Destination)) {
        $sz = (Get-Item $Destination).Length
        Write-Log ("    = skip {0} [{1}]" -f (Split-Path $Destination -Leaf), (Format-Bytes $sz))
        $script:SkipCount++
        $script:TotalBytes += $sz
        $records.Add([pscustomobject]@{
            category = $Category; asset = $AssetId
            file = $Destination.Replace($projectRoot, '').TrimStart('\').Replace('\', '/')
            bytes = $sz; url = $UrlCandidates[0]; license = $License
            source = $SourcePage; status = 'skipped-existing'
        })
        return $true
    }

    Ensure-Dir (Split-Path $Destination -Parent)

    foreach ($url in $UrlCandidates) {
        if ([string]::IsNullOrWhiteSpace($url)) { continue }
        if (Test-Path $Destination) { Remove-Item $Destination -Force -ErrorAction SilentlyContinue }
        Download-Url -Url $url -Destination $Destination | Out-Null

        if (Test-Mp4 $Destination) {
            $sz = (Get-Item $Destination).Length
            Write-Log ("    + {0} [{1}]" -f (Split-Path $Destination -Leaf), (Format-Bytes $sz))
            $script:OkCount++
            $script:TotalBytes += $sz
            $records.Add([pscustomobject]@{
                category = $Category; asset = $AssetId
                file = $Destination.Replace($projectRoot, '').TrimStart('\').Replace('\', '/')
                bytes = $sz; url = $url; license = $License
                source = $SourcePage; status = 'downloaded'
            })
            return $true
        }
    }

    Write-Log ("    x FAILED {0}" -f (Split-Path $Destination -Leaf))
    $script:FailCount++
    if (Test-Path $Destination) { Remove-Item $Destination -Force -ErrorAction SilentlyContinue }
    return $false
}

function Save-Thumb {
    param([string[]]$UrlCandidates, [string]$Destination, [string]$Category, [string]$AssetId, [string]$License, [string]$SourcePage)
    if ((Test-Path $Destination) -and (Test-Image $Destination)) {
        $script:TotalBytes += (Get-Item $Destination).Length
        return
    }
    Ensure-Dir (Split-Path $Destination -Parent)
    foreach ($url in $UrlCandidates) {
        if ([string]::IsNullOrWhiteSpace($url)) { continue }
        Download-Url -Url $url -Destination $Destination | Out-Null
        if (Test-Image $Destination) {
            $sz = (Get-Item $Destination).Length
            $script:OkCount++
            $script:TotalBytes += $sz
            $records.Add([pscustomobject]@{
                category = $Category; asset = $AssetId
                file = $Destination.Replace($projectRoot, '').TrimStart('\').Replace('\', '/')
                bytes = $sz; url = $url; license = $License
                source = $SourcePage; status = 'downloaded'
            })
            return
        }
    }
    if (Test-Path $Destination) { Remove-Item $Destination -Force -ErrorAction SilentlyContinue }
}

# ---------------------------------------------------------------------
#  PART A - Coverr
# ---------------------------------------------------------------------

Write-Log '====================================================='
Write-Log '  COVERR  -  free stock b-roll (no attribution needed)'
Write-Log '====================================================='

$coverrSitemap = Join-Path $projectRoot 'tools\_tmp_coverr_videos.xml'
if (-not (Test-Path $coverrSitemap) -or (Get-Item $coverrSitemap).Length -lt 1000) {
    curl.exe -sL --compressed --max-time 90 -A $UA -o $coverrSitemap 'https://coverr.co/sitemap/sitemap_videos.xml' 2>$null
}

$slugs = @()
if (Test-Path $coverrSitemap) {
    $xml = Get-Content $coverrSitemap -Raw
    $locs = [regex]::Matches($xml, '<loc>([^<]+)</loc>') | ForEach-Object { $_.Groups[1].Value }
    foreach ($u in $locs) {
        if ($u -match '/videos/([a-z0-9\-]+)/?$') { $slugs += $Matches[1] }
    }
    $slugs = $slugs | Select-Object -Unique
}
Write-Log ("coverr catalogue: {0} videos" -f $slugs.Count)

# Keyword scoring - the more specific the match, the higher the score.
# Each entry: priority weight + regex
$coverrRanking = @(
    @{ w = 100; rx = 'wolf|wolves' }
    @{ w = 90;  rx = 'aurora|northern-lights' }
    @{ w = 85;  rx = 'snowy-forest|snow-forest|forest-in-snow|winter-forest|forest-snow' }
    @{ w = 80;  rx = 'foggy-forest|misty-forest|forest-in-fog|fog-forest|forest-mist' }
    @{ w = 75;  rx = 'pine-forest|conifer|evergreen-forest|spruce' }
    @{ w = 72;  rx = 'tundra|glacier|iceberg|arctic|frozen' }
    @{ w = 70;  rx = 'mountain-peak|snowy-mountain|mountain-range|mountains-in|snow-capped' }
    @{ w = 68;  rx = 'waterfall|river|stream|rapids|creek' }
    @{ w = 66;  rx = 'storm-cloud|thunderstorm|lightning|stormy' }
    @{ w = 64;  rx = 'milky-way|night-sky|stars|starry|galaxy' }
    @{ w = 62;  rx = 'deer|elk|reindeer|moose|caribou|stag' }
    @{ w = 60;  rx = 'eagle|owl|raven|hawk|bird-of-prey' }
    @{ w = 58;  rx = 'bear|fox|lynx|wildlife|bison|buffalo' }
    @{ w = 56;  rx = 'sunset-in-the-forest|sunrise|dawn-over|forest-sunset' }
    @{ w = 54;  rx = 'campfire|bonfire|camping|tent-in' }
    @{ w = 52;  rx = 'mountain' }
    @{ w = 48;  rx = 'forest' }
    @{ w = 44;  rx = 'lake|fjord|valley|meadow|field-of' }
    @{ w = 40;  rx = 'snow|winter' }
    @{ w = 36;  rx = 'fog|mist|haze' }
    @{ w = 32;  rx = 'nature|landscape|wilderness' }
)

$scored = New-Object System.Collections.Generic.List[object]
foreach ($s in $slugs) {
    $score = 0
    foreach ($r in $coverrRanking) {
        if ($s -match $r.rx) { $score = [Math]::Max($score, $r.w) }
    }
    if ($score -gt 0) {
        $scored.Add([pscustomobject]@{ slug = $s; score = $score })
    }
}

$selected = $scored | Sort-Object -Property @{Expression='score';Descending=$true}, @{Expression='slug';Descending=$false} |
            Select-Object -First $MaxClips

Write-Log ("selected {0} clips (of {1} scored nature/wildlife matches)" -f $selected.Count, $scored.Count)
Write-Log ''

$videoDir = Join-Path $root 'video\coverr'
$thumbDir = Join-Path $root 'video\thumbs'

foreach ($item in $selected) {
    $slug = $item.slug
    Write-Log ("[coverr] {0}  (score {1})" -f $slug, $item.score)

    $dest = Join-Path $videoDir ($slug + '.mp4')
    $candidates = @(
        "https://cdn.coverr.co/videos/$slug/$Quality.mp4",
        "https://cdn.coverr.co/videos/$slug/1080p.mp4",
        "https://cdn.coverr.co/videos/$slug/original.mp4"
    )

    $ok = Save-Mp4 -UrlCandidates $candidates -Destination $dest -Category 'broll-coverr' `
                   -AssetId $slug -License 'Coverr License (free, no attribution)' `
                   -SourcePage "https://coverr.co/videos/$slug"

    if ($ok) {
        $thumbDest = Join-Path $thumbDir ($slug + '.jpg')
        Save-Thumb -UrlCandidates @("https://cdn.coverr.co/videos/$slug/thumbnail?width=960") `
                   -Destination $thumbDest -Category 'thumb-coverr' -AssetId $slug `
                   -License 'Coverr License (free, no attribution)' -SourcePage "https://coverr.co/videos/$slug"
    }
}
# ---------------------------------------------------------------------
#  PART B - Mixkit
# ---------------------------------------------------------------------

Write-Log ''
Write-Log '====================================================='
Write-Log '  MIXKIT  -  free stock b-roll (no attribution needed)'
Write-Log '====================================================='

$mixkitTags = @(
    'wolf', 'forest', 'snow', 'mountain', 'winter', 'nature', 'wildlife',
    'river', 'fog', 'night', 'aurora', 'moon', 'deer', 'animal', 'trees',
    'storm', 'rain', 'sunset', 'sunrise', 'sky', 'clouds', 'lake',
    'eagle', 'bear', 'fox', 'camping', 'campfire', 'waterfall'
)

# Collect (id, slug) pairs from every tag page.
$mixkitFound = @{}
$tagPage = Join-Path $projectRoot 'tools\_tmp_mixkit_tag.html'

foreach ($tag in $mixkitTags) {
    curl.exe -sL --max-time 45 -A $UA -o $tagPage "https://mixkit.co/free-stock-video/$tag/" 2>$null
    if (-not (Test-Path $tagPage)) { continue }

    $html = Get-Content $tagPage -Raw
    if ([string]::IsNullOrWhiteSpace($html) -or $html.Length -lt 5000) { continue }

    # Video cards look like:  /free-stock-video/<slug>-<id>/
    $matches = [regex]::Matches($html, '/free-stock-video/([a-z0-9\-]+)-(\d{2,7})/')
    $n = 0
    foreach ($m in $matches) {
        $slug = $m.Groups[1].Value
        $id   = $m.Groups[2].Value
        if ($id.Length -lt 2) { continue }
        if (-not $mixkitFound.ContainsKey($id)) {
            $mixkitFound[$id] = [pscustomobject]@{ id = $id; slug = $slug; tag = $tag }
            $n++
        }
    }
    Write-Log ("[mixkit] tag '{0}' -> {1} new" -f $tag, $n)
}

Write-Log ''
Write-Log ("mixkit catalogue discovered: {0} videos" -f $mixkitFound.Count)

# Prefer clip slugs that actually describe wilderness / wildlife content.
$mixkitRanking = @(
    @{ w = 100; rx = 'wolf|wolves' }
    @{ w = 90;  rx = 'aurora|northern-light' }
    @{ w = 86;  rx = 'snow|winter|frozen|ice' }
    @{ w = 84;  rx = 'forest|wood|tree|pine|conifer' }
    @{ w = 82;  rx = 'mountain|peak|summit|cliff' }
    @{ w = 80;  rx = 'fog|mist|haze' }
    @{ w = 78;  rx = 'river|stream|waterfall|lake|water' }
    @{ w = 76;  rx = 'night|star|moon|dark' }
    @{ w = 74;  rx = 'deer|elk|moose|reindeer|stag|animal|wildlife' }
    @{ w = 72;  rx = 'eagle|owl|bird|raven|hawk' }
    @{ w = 70;  rx = 'bear|fox|lynx' }
    @{ w = 68;  rx = 'storm|lightning|thunder|rain' }
    @{ w = 66;  rx = 'sunset|sunrise|dawn|dusk|golden' }
    @{ w = 62;  rx = 'camp|fire|tent|hike|trail' }
    @{ w = 58;  rx = 'nature|landscape|valley|meadow|field' }
    @{ w = 54;  rx = 'cloud|sky' }
)

$mixkitScored = New-Object System.Collections.Generic.List[object]
foreach ($k in $mixkitFound.Keys) {
    $v = $mixkitFound[$k]
    $score = 0
    foreach ($r in $mixkitRanking) {
        if ($v.slug -match $r.rx) { $score = [Math]::Max($score, $r.w) }
    }
    if ($score -gt 0) {
        $mixkitScored.Add([pscustomobject]@{ id = $v.id; slug = $v.slug; score = $score; tag = $v.tag })
    }
}

$mixkitSelected = $mixkitScored |
    Sort-Object -Property @{Expression='score';Descending=$true}, @{Expression='slug';Descending=$false} |
    Select-Object -First $MaxClips

Write-Log ("selected {0} mixkit clips (of {1} scored matches)" -f $mixkitSelected.Count, $mixkitScored.Count)
Write-Log ''

$mixkitDir = Join-Path $root 'video\mixkit'

foreach ($item in $mixkitSelected) {
    $id   = $item.id
    $slug = $item.slug
    Write-Log ("[mixkit] {0}-{1}  (score {2})" -f $slug, $id, $item.score)

    $dest = Join-Path $mixkitDir ("$slug-$id.mp4")
    $candidates = @(
        "https://assets.mixkit.co/videos/$id/$id-720.mp4",
        "https://assets.mixkit.co/videos/$id/$id-1080.mp4",
        "https://assets.mixkit.co/videos/$id/$id-360.mp4"
    )

    $ok = Save-Mp4 -UrlCandidates $candidates -Destination $dest -Category 'broll-mixkit' `
                   -AssetId "$slug-$id" -License 'Mixkit Free Stock Video License (free, no attribution)' `
                   -SourcePage "https://mixkit.co/free-stock-video/$slug-$id/"

    if ($ok) {
        $thumbDest = Join-Path $thumbDir ("mixkit-$slug-$id.jpg")
        Save-Thumb -UrlCandidates @("https://assets.mixkit.co/videos/$id/$id-thumb-720-0.jpg") `
                   -Destination $thumbDest -Category 'thumb-mixkit' -AssetId "$slug-$id" `
                   -License 'Mixkit Free Stock Video License (free, no attribution)' `
                   -SourcePage "https://mixkit.co/free-stock-video/$slug-$id/"
    }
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

Write-Output 'VIDEO COMPLETE'
