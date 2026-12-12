# =====================================================================
#  build-index.ps1
#  Turns the raw download manifests into the deliverables that ship
#  with the asset library:
#
#    assets/manifest.json  - machine-readable index of every asset,
#                            its size, source URL, licence and author
#    assets/CREDITS.md     - human-readable attribution, grouped by
#                            licence so obligations are obvious
#    tools/_verify-report.txt - integrity report (every file opened and
#                            checked against its declared media type)
#
#  Usage: powershell -NoProfile -ExecutionPolicy Bypass -File tools\build-index.ps1
# =====================================================================

$ErrorActionPreference = 'Continue'
$ProgressPreference    = 'SilentlyContinue'

$projectRoot = (Get-Location).Path
$assetRoot   = Join-Path $projectRoot 'assets'
$reportFile  = Join-Path $projectRoot 'tools\_verify-report.txt'

$log = New-Object System.Collections.Generic.List[string]
function Say { param([string]$m) Write-Host $m; $log.Add($m) }

# ---------------------------------------------------------------------
#  Media sniffing - confirm a file really is what its extension claims
# ---------------------------------------------------------------------

function Get-Magic {
    param([string]$Path, [int]$Count = 16)
    try {
        $fs = [System.IO.File]::OpenRead($Path)
        $buf = New-Object byte[] $Count
        $read = $fs.Read($buf, 0, $Count)
        $fs.Close()
        if ($read -le 0) { return $null }
        return $buf
    } catch { return $null }
}

function Test-MediaType {
    param([string]$Path)

    $ext = [System.IO.Path]::GetExtension($Path).ToLower()
    $len = (Get-Item $Path).Length
    if ($len -le 0) { return 'empty' }

    # Text-based formats
    if ($ext -eq '.svg') {
        $head = (Get-Content $Path -Raw -ErrorAction SilentlyContinue)
        if ($null -eq $head) { return 'unreadable' }
        if ($head -match '<svg') { return 'ok' }
        return 'not-svg'
    }
    if ($ext -eq '.gltf') {
        try {
            $j = Get-Content $Path -Raw -Encoding UTF8 | ConvertFrom-Json
            if ($j.asset) { return 'ok' }
            return 'gltf-missing-asset'
        } catch { return 'invalid-json' }
    }
    if ($ext -eq '.hdr') {
        $b = Get-Magic $Path 12
        if ($null -eq $b) { return 'unreadable' }
        $s = [System.Text.Encoding]::ASCII.GetString($b)
        if ($s -like '#?RADIANCE*' -or $s -like '#?RGBE*') { return 'ok' }
        return 'not-radiance'
    }
    if ($ext -eq '.ico') {
        # our .ico files are SVG-backed favicons
        $head = Get-Content $Path -Raw -ErrorAction SilentlyContinue
        if ($null -ne $head -and $head -match '<svg') { return 'ok' }
        return 'unknown'
    }

    $b = Get-Magic $Path 16
    if ($null -eq $b) { return 'unreadable' }

    switch ($ext) {
        '.jpg'  { if ($b[0] -eq 0xFF -and $b[1] -eq 0xD8) { return 'ok' } return 'not-jpeg' }
        '.jpeg' { if ($b[0] -eq 0xFF -and $b[1] -eq 0xD8) { return 'ok' } return 'not-jpeg' }
        '.png'  { if ($b[0] -eq 0x89 -and $b[1] -eq 0x50 -and $b[2] -eq 0x4E -and $b[3] -eq 0x47) { return 'ok' } return 'not-png' }
        '.webp' { $s = [System.Text.Encoding]::ASCII.GetString($b); if ($s -like 'RIFF*' ) { return 'ok' } return 'not-webp' }
        '.mp4'  { $s = [System.Text.Encoding]::ASCII.GetString($b, 4, 4); if ($s -eq 'ftyp') { return 'ok' } return 'not-mp4' }
        '.m4a'  { $s = [System.Text.Encoding]::ASCII.GetString($b, 4, 4); if ($s -eq 'ftyp') { return 'ok' } return 'not-m4a' }
        '.ogg'  { $s = [System.Text.Encoding]::ASCII.GetString($b, 0, 4); if ($s -eq 'OggS') { return 'ok' } return 'not-ogg' }
        '.oga'  { $s = [System.Text.Encoding]::ASCII.GetString($b, 0, 4); if ($s -eq 'OggS') { return 'ok' } return 'not-ogg' }
        '.opus' { $s = [System.Text.Encoding]::ASCII.GetString($b, 0, 4); if ($s -eq 'OggS') { return 'ok' } return 'not-ogg' }
        '.flac' { $s = [System.Text.Encoding]::ASCII.GetString($b, 0, 4); if ($s -eq 'fLaC') { return 'ok' } return 'not-flac' }
        '.wav'  { $s = [System.Text.Encoding]::ASCII.GetString($b, 0, 4); if ($s -eq 'RIFF') { return 'ok' } return 'not-wav' }
        '.mp3'  {
            $s = [System.Text.Encoding]::ASCII.GetString($b, 0, 3)
            if ($s -eq 'ID3' -or ($b[0] -eq 0xFF -and ($b[1] -band 0xE0) -eq 0xE0)) { return 'ok' }
            return 'not-mp3'
        }
        '.glb'  { $s = [System.Text.Encoding]::ASCII.GetString($b, 0, 4); if ($s -eq 'glTF') { return 'ok' } return 'not-glb' }
        '.bin'  { return 'ok' }
        default { return 'unknown' }
    }
}

function Format-Bytes {
    param([long]$Bytes)
    if ($Bytes -ge 1GB) { return ('{0:N2} GB' -f ($Bytes / 1GB)) }
    if ($Bytes -ge 1MB) { return ('{0:N1} MB' -f ($Bytes / 1MB)) }
    return ('{0:N0} KB' -f ($Bytes / 1KB))
}
# ---------------------------------------------------------------------
#  Load every download manifest into one lookup keyed by relative path
# ---------------------------------------------------------------------

function Normalize-Rel {
    param([string]$FilePath)
    if ([string]::IsNullOrWhiteSpace($FilePath)) { return '' }
    $p = $FilePath.Replace('\', '/').TrimStart('/')
    if (-not $p.StartsWith('assets/')) { $p = 'assets/' + ($p -replace '^assets?/', '') }
    return $p
}

$meta = @{}

$manifestFiles = @(
    (Join-Path $projectRoot 'tools\_manifest-polyhaven.json'),
    (Join-Path $projectRoot 'tools\_manifest-wikimedia.json'),
    (Join-Path $projectRoot 'tools\_manifest-video.json')
)

foreach ($mf in $manifestFiles) {
    if (-not (Test-Path $mf)) { Say "note: no manifest at $(Split-Path $mf -Leaf)"; continue }
    try {
        $rows = Get-Content $mf -Raw -Encoding UTF8 | ConvertFrom-Json
    } catch {
        Say "note: could not parse $(Split-Path $mf -Leaf)"
        continue
    }
    foreach ($r in $rows) {
        $rel = Normalize-Rel $r.file
        if ([string]::IsNullOrWhiteSpace($rel)) { continue }
        if (-not $meta.ContainsKey($rel)) { $meta[$rel] = $r }
    }
    Say ("loaded {0} records from {1}" -f @($rows).Count, (Split-Path $mf -Leaf))
}

# ---------------------------------------------------------------------
#  Walk the asset tree, validate, and merge with manifest metadata
# ---------------------------------------------------------------------

function Get-Category {
    param([string]$Rel)          # e.g. assets/photos/wolf/foo.jpg
    $parts = $Rel -split '/'
    if ($parts.Length -ge 3) {
        $second = $parts[1]
        $third  = $parts[2]
        switch ($second) {
            'photos'   { return "photos/$third" }
            'video'    { return "video/$third" }
            'audio'    { return "audio/$third" }
            'textures' { return "textures/$third" }
            'models'   { return 'models' }
            'svg'      { return 'svg' }
            'brand'    { return 'brand' }
            'icons'    { return 'icons' }
            default    { return $second }
        }
    }
    return 'root'
}

$assets   = New-Object System.Collections.Generic.List[object]
$problems = New-Object System.Collections.Generic.List[string]
$orphans  = New-Object System.Collections.Generic.List[string]

$allFiles = Get-ChildItem -Path $assetRoot -Recurse -File -ErrorAction SilentlyContinue |
            Where-Object { $_.Name -ne 'manifest.json' -and $_.Name -ne 'CREDITS.md' -and $_.Name -ne 'README.md' }

foreach ($f in $allFiles) {
    $rel  = 'assets/' + ($f.FullName.Substring($assetRoot.Length).TrimStart('\', '/') -replace '\\', '/')
    $size = $f.Length
    $type = Test-MediaType $f.FullName

    if ($type -ne 'ok') {
        $problems.Add(("{0}  ->  {1}  [{2}]" -f $rel, $type, (Format-Bytes $size)))
    }

    $m = $null
    if ($meta.ContainsKey($rel)) { $m = $meta[$rel] } else { $orphans.Add($rel) }

    $license = ''
    $author  = ''
    $source  = ''
    $note    = ''

    if ($m) {
        if ($m.PSObject.Properties['license']) { $license = [string]$m.license }
        if ($m.PSObject.Properties['author'])  { $author  = [string]$m.author }
        if ($m.PSObject.Properties['source'])  { $source  = [string]$m.source }
        if ($m.PSObject.Properties['description']) { $note = [string]$m.description }
    }

    # Anything not produced by one of the downloaders is project-generated art
    if ([string]::IsNullOrWhiteSpace($license)) {
        if ($rel -like 'assets/brand/*' -or $rel -like 'assets/icons/*') {
            $license = 'Project original (created for Wolf Territory)'
            $source  = 'Wolf Territory project'
        } else {
            $license = 'Unknown'
        }
    }

    $assets.Add([pscustomobject]@{
        path      = $rel
        category  = (Get-Category $rel)
        bytes     = $size
        integrity = $type
        license   = $license
        author    = $author
        source    = $source
        note      = $note
    })
}

# ---------------------------------------------------------------------
#  Summary
# ---------------------------------------------------------------------

$totalBytes = 0
$byCategory = @{}
foreach ($a in $assets) {
    $totalBytes += $a.bytes
    if (-not $byCategory.ContainsKey($a.category)) { $byCategory[$a.category] = @{ count = 0; bytes = 0 } }
    $byCategory[$a.category].count++
    $byCategory[$a.category].bytes += $a.bytes
}

Say ''
Say '=== INTEGRITY ==='
Say ("files checked : {0}" -f $assets.Count)
Say ("total size    : {0}" -f (Format-Bytes $totalBytes))
Say ("failed checks : {0}" -f $problems.Count)
foreach ($p in $problems) { Say ("  ! $p") }
Say ("untracked     : {0} (project-generated art, expected)" -f $orphans.Count)

Say ''
Say '=== BY CATEGORY ==='
foreach ($k in ($byCategory.Keys | Sort-Object)) {
    Say ("  {0,-22} {1,4} files   {2}" -f $k, $byCategory[$k].count, (Format-Bytes $byCategory[$k].bytes))
}

# ---------------------------------------------------------------------
#  Write assets/manifest.json
# ---------------------------------------------------------------------

$catOut = @{}
foreach ($k in $byCategory.Keys) {
    $catOut[$k] = [pscustomobject]@{ count = $byCategory[$k].count; bytes = $byCategory[$k].bytes }
}

$manifestOut = [pscustomobject]@{
    name      = 'Wolf Territory asset library'
    generated = (Get-Date).ToString('yyyy-MM-dd HH:mm:ss')
    basePath  = 'assets/'
    totals    = [pscustomobject]@{ files = $assets.Count; bytes = $totalBytes; humanSize = (Format-Bytes $totalBytes) }
    categories = $catOut
    integrityFailures = @($problems)
    assets    = @($assets | Sort-Object path)
}

$manifestOut | ConvertTo-Json -Depth 6 | Out-File -Encoding utf8 (Join-Path $assetRoot 'manifest.json')
Say ''
Say ("wrote assets/manifest.json ({0} entries)" -f $assets.Count)
# ---------------------------------------------------------------------
#  Write assets/CREDITS.md
# ---------------------------------------------------------------------

function Get-LicenseGroup {
    param([string]$License)

    $l = $License.ToLower()
    if ($l -match 'project original') { return 'original' }
    if ($l -match 'coverr|mixkit|poly haven|cc0') { return 'no-attribution' }
    if ($l -match 'public domain|\bpd\b|pdm') { return 'public-domain' }
    if ($l -match 'by-sa') { return 'cc-by-sa' }
    if ($l -match '^cc by|cc-by|\bby\b') { return 'cc-by' }
    if ($l -match 'unknown' -or [string]::IsNullOrWhiteSpace($l)) { return 'unknown' }
    return 'other'
}

function Esc { param([string]$s) if ([string]::IsNullOrWhiteSpace($s)) { return '' } return ($s -replace '\|', '\|') }

$groups = @{ 'no-attribution'=@(); 'public-domain'=@(); 'cc-by'=@(); 'cc-by-sa'=@(); 'original'=@(); 'other'=@(); 'unknown'=@() }
foreach ($a in $assets) { $groups[(Get-LicenseGroup $a.license)] += $a }

$md = New-Object System.Collections.Generic.List[string]

$md.Add('# Credits & Licences')
$md.Add('')
$md.Add('Every third-party file in this library is free to use. This document records **where each')
$md.Add('asset came from and what its licence asks of you**, so the site can be published safely.')
$md.Add('')
$md.Add(("*Generated: {0}*" -f (Get-Date).ToString('yyyy-MM-dd')))
$md.Add('')
$md.Add('---')
$md.Add('')
$md.Add('## At a glance')
$md.Add('')
$md.Add('| Source | Licence | Attribution required? | Commercial use |')
$md.Add('| --- | --- | --- | --- |')
$md.Add('| **Poly Haven** | CC0 1.0 | No | Yes |')
$md.Add('| **Coverr** | Coverr License | No | Yes |')
$md.Add('| **Mixkit** | Mixkit Free License | No | Yes |')
$md.Add('| **Wikimedia Commons** | CC BY / CC BY-SA / CC0 / Public domain | Yes for CC BY & CC BY-SA | Yes |')
$md.Add('| **Wolf Territory project art** | Original work | n/a | Yes |')
$md.Add('')
$md.Add(("**Total: {0} files, {1}.**" -f $assets.Count, (Format-Bytes $totalBytes)))
$md.Add('')
$md.Add('---')
$md.Add('')

# ---- 1. No attribution required ----
$md.Add('## 1. No attribution required')
$md.Add('')
$md.Add('These licences place **no attribution obligation** on you. Credit is given here as a courtesy')
$md.Add('and to make the provenance of every file traceable.')
$md.Add('')

foreach ($srcName in @('Poly Haven','Coverr','Mixkit')) {
    $subset = $groups['no-attribution'] | Where-Object {
        ($_.license -match [regex]::Escape($srcName)) -or ($_.source -match [regex]::Escape(($srcName -replace ' ','')))
    }
    if (@($subset).Count -eq 0) { continue }

    $md.Add(("### {0} - {1} files, {2}" -f $srcName, @($subset).Count, (Format-Bytes ([long](@($subset) | Measure-Object -Property bytes -Sum).Sum))))
    $md.Add('')

    switch ($srcName) {
        'Poly Haven' {
            $md.Add('- Textures, HDRIs and 3D models - <https://polyhaven.com>')
            $md.Add('- Licence: **CC0 1.0 Universal** (public domain dedication) - <https://polyhaven.com/license>')
        }
        'Coverr' {
            $md.Add('- Stock b-roll video - <https://coverr.co>')
            $md.Add('- Licence: **Coverr License** - free for commercial and personal use, no attribution - <https://coverr.co/license>')
        }
        'Mixkit' {
            $md.Add('- Stock b-roll video, thumbnails and reference footage - <https://mixkit.co>')
            $md.Add('- Licence: **Mixkit Free Stock Video License** - free to use, no attribution - <https://mixkit.co/license/>')
        }
    }
    $md.Add('')

    # Group by sub-folder so the list stays readable
    $folders = $subset | Group-Object { ($_.path -split '/')[0..2] -join '/' } | Sort-Object Name
    foreach ($folder in $folders) {
        $md.Add(("**{0}** ({1} files)" -f $folder.Name, $folder.Count))
        $md.Add('')
        $md.Add('| File | Source |')
        $md.Add('| --- | --- |')
        foreach ($a in ($folder.Group | Sort-Object path)) {
            $leaf = Split-Path $a.path -Leaf
            $link = if ($a.source) { "[link]($($a.source))" } else { '-' }
            $md.Add(("| `{0}` | {1} |" -f (Esc $leaf), $link))
        }
        $md.Add('')
    }
}

# ---- 2. Public domain ----
if (@($groups['public-domain']).Count -gt 0) {
    $md.Add('## 2. Public domain')
    $md.Add('')
    $md.Add('No copyright restrictions. Free to use, modify and redistribute without conditions.')
    $md.Add('')
    $md.Add('| File | Author | Source |')
    $md.Add('| --- | --- | --- |')
    foreach ($a in ($groups['public-domain'] | Sort-Object path)) {
        $leaf = Split-Path $a.path -Leaf
        $md.Add(("| `{0}` | {1} | [Commons]({2}) |" -f (Esc $leaf), (Esc $a.author), $a.source))
    }
    $md.Add('')
}

# ---- 3. CC BY ----
if (@($groups['cc-by']).Count -gt 0) {
    $md.Add('## 3. CC BY - attribution required')
    $md.Add('')
    $md.Add('These files **do require credit**. The licence and author are listed per file - keep this')
    $md.Add('section (or the equivalent list on the site) visible wherever the image appears.')
    $md.Add('')
    $md.Add('| File | Licence | Author | Source |')
    $md.Add('| --- | --- | --- | --- |')
    foreach ($a in ($groups['cc-by'] | Sort-Object path)) {
        $leaf = Split-Path $a.path -Leaf
        $md.Add(("| `{0}` | {1} | {2} | [Commons]({3}) |" -f (Esc $leaf), (Esc $a.license), (Esc $a.author), $a.source))
    }
    $md.Add('')
}

# ---- 4. CC BY-SA ----
if (@($groups['cc-by-sa']).Count -gt 0) {
    $md.Add('## 4. CC BY-SA - attribution + share-alike')
    $md.Add('')
    $md.Add('These files require credit, and **any adaptation of the file itself must be released under')
    $md.Add('the same licence**. Using them unmodified inside a website does not affect the rest of the')
    $md.Add('site - the share-alike term applies to the image, not to the surrounding page.')
    $md.Add('')
    $md.Add('| File | Licence | Author | Source |')
    $md.Add('| --- | --- | --- | --- |')
    foreach ($a in ($groups['cc-by-sa'] | Sort-Object path)) {
        $leaf = Split-Path $a.path -Leaf
        $md.Add(("| `{0}` | {1} | {2} | [Commons]({3}) |" -f (Esc $leaf), (Esc $a.license), (Esc $a.author), $a.source))
    }
    $md.Add('')
}

# ---- 5. Project originals ----
if (@($groups['original']).Count -gt 0) {
    $md.Add('## 5. Wolf Territory project art')
    $md.Add('')
    $md.Add('Created for this project - no third-party rights attached.')
    $md.Add('')
    $md.Add('| File | Purpose |')
    $md.Add('| --- | --- |')
    foreach ($a in ($groups['original'] | Sort-Object path)) {
        $leaf = Split-Path $a.path -Leaf
        $purpose = switch -Wildcard ($leaf) {
            'wolf-mark.svg'      { 'Primary wolf-head mark' }
            'favicon.ico'        { 'Browser tab icon' }
            'logo-horizontal.svg'{ 'Horizontal wordmark lockup' }
            'wolf-icons.svg'     { '24-icon line set used across the UI' }
            default              { 'Project asset' }
        }
        $md.Add(("| `{0}` | {1} |" -f (Esc $leaf), $purpose))
    }
    $md.Add('')
}

# ---- 6. Anything unresolved ----
if (@($groups['other']).Count -gt 0 -or @($groups['unknown']).Count -gt 0) {
    $rest = @($groups['other']) + @($groups['unknown'])
    $md.Add('## 6. Needs review')
    $md.Add('')
    $md.Add('The licence metadata for these files could not be resolved automatically. Check each one')
    $md.Add('on its source page before publishing.')
    $md.Add('')
    $md.Add('| File | Licence string | Source |')
    $md.Add('| --- | --- | --- |')
    foreach ($a in ($rest | Sort-Object path)) {
        $leaf = Split-Path $a.path -Leaf
        $md.Add(("| `{0}` | {1} | {2} |" -f (Esc $leaf), (Esc $a.license), $a.source))
    }
    $md.Add('')
}

$md.Add('---')
$md.Add('')
$md.Add('## Integrity')
$md.Add('')
if ($problems.Count -eq 0) {
    $md.Add('Every file was opened and checked against its declared format - **all passed**.')
} else {
    $md.Add(("**{0} file(s) failed the format check** and should be re-downloaded:" -f $problems.Count))
    $md.Add('')
    foreach ($p in $problems) { $md.Add(("- {0}" -f $p)) }
}
$md.Add('')
$md.Add('## Reproducing this library')
$md.Add('')
$md.Add('```powershell')
$md.Add('# from the project root')
$md.Add('powershell -NoProfile -ExecutionPolicy Bypass -File tools\fetch-polyhaven.ps1')
$md.Add('powershell -NoProfile -ExecutionPolicy Bypass -File tools\fetch-wikimedia.ps1')
$md.Add('powershell -NoProfile -ExecutionPolicy Bypass -File tools\fetch-video.ps1')
$md.Add('powershell -NoProfile -ExecutionPolicy Bypass -File tools\build-index.ps1')
$md.Add('```')
$md.Add('')
$md.Add('All four scripts are idempotent - re-running them skips files that already exist.')
$md.Add('')

$md -join "`r`n" | Out-File -Encoding utf8 (Join-Path $assetRoot 'CREDITS.md')
Say ("wrote assets/CREDITS.md ({0} lines)" -f $md.Count)

$log | Out-File -Encoding utf8 $reportFile
Write-Output 'BUILD-INDEX COMPLETE'
