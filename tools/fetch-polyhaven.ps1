# =====================================================================
#  fetch-polyhaven.ps1
#  Downloads CC0 (public domain) textures, HDRIs and 3D models from
#  Poly Haven (https://polyhaven.com) for the Wolf Territory project.
#
#  License: everything on Poly Haven is CC0 - no attribution required,
#           but credit is given in assets/CREDITS.md out of courtesy.
#
#  Usage:  powershell -NoProfile -ExecutionPolicy Bypass -File tools\fetch-polyhaven.ps1
#          powershell ... -File tools\fetch-polyhaven.ps1 -IncludeHeavyModels
# =====================================================================

param(
    # Also fetch the full-density tree meshes (~263 MB - see the model list below).
    [switch]$IncludeHeavyModels
)

$ErrorActionPreference = 'Continue'
$ProgressPreference    = 'SilentlyContinue'

$root      = Join-Path (Get-Location) 'assets'
$logFile   = Join-Path (Get-Location) 'tools\_log-polyhaven.txt'
$manifest  = Join-Path (Get-Location) 'tools\_manifest-polyhaven.json'
$apiTmp    = Join-Path (Get-Location) 'tools\_tmp_ph_api.json'

$log      = New-Object System.Collections.Generic.List[string]
$records  = New-Object System.Collections.Generic.List[object]

# ---------------------------------------------------------------------
#  Configuration
# ---------------------------------------------------------------------

# PBR maps to fetch per texture (arm = Ambient/Roughness/Metal packed)
$textureMaps = @('Diffuse', 'nor_gl', 'arm')
$texRes      = '1k'

# Curated textures for a northern-wilderness world
$textures = @(
    'forest_floor',
    'forest_ground_04',
    'leaves_forest_ground',
    'brown_mud_leaves_01',
    'grass_path_2',
    'dry_ground_01',
    'rock_ground',
    'rocky_terrain',
    'gray_rocks',
    'rock_boulder_dry',
    'mossy_rock',
    'river_small_rocks',
    'snow_01',
    'snow_field_aerial',
    'pine_bark',
    'bark_brown_01',
    'gravel_ground_01',
    'forest_leaves_02'
)

# HDRIs for sky / image-based lighting  (1k .hdr keeps the repo light)
$hdriRes  = '1k'
$hdris    = @(
    'forest_slope',
    'kloppenheim_02',
    'autumn_forest_01',
    'moonless_golf',
    'satara_night',
    'dikhololo_night',
    'spruit_sunrise',
    'approaching_storm'
)

# 3D models (glTF + textures, 1k) to dress the game world.
# These are lean enough to ship inside the repository.
$modelRes  = '1k'
$modelIds  = @(
    'shrub_01',
    'shrub_02',
    'boulder_01',
    'rock_09',
    'rock_face_01',
    'tree_stump_01',
    'dead_tree_trunk',
    'grass_medium_01'
)

# Poly Haven ships these trees with full-density meshes. Their .bin buffers are
# 41-93 MB each - roughly 263 MB together - which blows past GitHub's per-file
# limit and is unusable in a browser without decimation (see assets/README.md).
# They are opt-in so the default checkout stays small:
#     tools\fetch-polyhaven.ps1 -IncludeHeavyModels
$heavyModelIds = @(
    'pine_tree_01',
    'fir_tree_01',
    'tree_small_02',
    'pine_sapling_medium'
)
if ($IncludeHeavyModels) { $modelIds += $heavyModelIds }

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
    if (-not (Test-Path $Path)) {
        New-Item -ItemType Directory -Force -Path $Path | Out-Null
    }
}

# Safely walk a chain of property names on a PSCustomObject.
# Returns $null when any link in the chain is missing.
function Get-Node {
    param($Object, [string[]]$Path)
    $cur = $Object
    foreach ($key in $Path) {
        if ($null -eq $cur) { return $null }
        $prop = $cur.PSObject.Properties[$key]
        if ($null -eq $prop) { return $null }
        $cur = $prop.Value
    }
    return $cur
}

$script:OkCount   = 0
$script:FailCount = 0
$script:SkipCount = 0
$script:TotalBytes = 0

function Save-File {
    param(
        [string]$Url,
        [string]$Destination,
        [string]$Category,
        [string]$AssetId,
        [string]$License = 'CC0',
        [string]$SourcePage = ''
    )

    if ([string]::IsNullOrWhiteSpace($Url)) {
        Write-Log "    ! no url for $Destination"
        $script:FailCount++
        return
    }

    if ((Test-Path $Destination) -and ((Get-Item $Destination).Length -gt 0)) {
        $sz = (Get-Item $Destination).Length
        Write-Log ("    = skip (exists) {0}  [{1:N0} KB]" -f (Split-Path $Destination -Leaf), ($sz / 1KB))
        $script:SkipCount++
        $script:TotalBytes += $sz
        $records.Add([pscustomobject]@{
            category = $Category; asset = $AssetId; file = $Destination.Replace($root, 'assets').Replace('\', '/')
            bytes = $sz; url = $Url; license = $License; source = $SourcePage; status = 'skipped-existing'
        })
        return
    }

    Ensure-Dir (Split-Path $Destination -Parent)

    # -f forces curl to fail on HTTP >= 400 so partial/HTML error pages never land on disk
    curl.exe -sL --fail --max-time 180 -o $Destination $Url 2>$null

    $ok = (Test-Path $Destination) -and ((Get-Item $Destination).Length -gt 0)
    if ($ok) {
        $sz = (Get-Item $Destination).Length
        Write-Log ("    + {0}  [{1:N0} KB]" -f (Split-Path $Destination -Leaf), ($sz / 1KB))
        $script:OkCount++
        $script:TotalBytes += $sz
        $records.Add([pscustomobject]@{
            category = $Category; asset = $AssetId; file = $Destination.Replace($root, 'assets').Replace('\', '/')
            bytes = $sz; url = $Url; license = $License; source = $SourcePage; status = 'downloaded'
        })
    } else {
        Write-Log ("    x FAILED {0}" -f (Split-Path $Destination -Leaf))
        $script:FailCount++
        if (Test-Path $Destination) { Remove-Item $Destination -Force -ErrorAction SilentlyContinue }
        $records.Add([pscustomobject]@{
            category = $Category; asset = $AssetId; file = $Destination.Replace($root, 'assets').Replace('\', '/')
            bytes = 0; url = $Url; license = $License; source = $SourcePage; status = 'failed'
        })
    }
}

function Get-PhFileTree {
    param([string]$Id, [string]$Type)
    $url = "https://api.polyhaven.com/files/$Id"
    if ($Type) { $url += "?t=$Type" }
    curl.exe -s --max-time 60 -o $apiTmp $url 2>$null
    if (-not (Test-Path $apiTmp)) { return $null }
    $raw = Get-Content $apiTmp -Raw
    if ([string]::IsNullOrWhiteSpace($raw) -or $raw.Length -lt 5) { return $null }
    try { return ($raw | ConvertFrom-Json) } catch { return $null }
}

function Format-Bytes {
    param([long]$Bytes)
    if ($Bytes -ge 1GB) { return ('{0:N2} GB' -f ($Bytes / 1GB)) }
    if ($Bytes -ge 1MB) { return ('{0:N1} MB' -f ($Bytes / 1MB)) }
    return ('{0:N0} KB' -f ($Bytes / 1KB))
}

# ---------------------------------------------------------------------
#  Start
# ---------------------------------------------------------------------

Write-Log '====================================================='
Write-Log '  POLY HAVEN  -  CC0 textures / HDRIs / 3D models'
Write-Log '====================================================='

# ---- Textures -------------------------------------------------------
Write-Log ''
Write-Log "--- Textures ($texRes, maps: $($textureMaps -join ', ')) ---"

foreach ($tex in $textures) {
    Write-Log "[tex] $tex"
    $tree = Get-PhFileTree -Id $tex -Type ''
    if ($null -eq $tree) { Write-Log '    x api tree unavailable'; $script:FailCount++; continue }

    foreach ($map in $textureMaps) {
        $url = Get-Node $tree @($map, $texRes, 'jpg', 'url')
        if (-not $url) { $url = Get-Node $tree @($map, $texRes, 'png', 'url') }
        if (-not $url) { continue }

        $ext  = [System.IO.Path]::GetExtension(($url -split '\?')[0])
        $dest = Join-Path $root ("textures\$tex\$tex`_$($map.ToLower())_$texRes$ext")
        Save-File -Url $url -Destination $dest -Category 'texture' -AssetId $tex `
                  -SourcePage "https://polyhaven.com/a/$tex"
    }
}
# ---- HDRIs ----------------------------------------------------------
Write-Log ''
Write-Log "--- HDRIs ($hdriRes .hdr) ---"

foreach ($hdri in $hdris) {
    Write-Log "[hdri] $hdri"
    $tree = Get-PhFileTree -Id $hdri -Type 'hdris'
    if ($null -eq $tree) { Write-Log '    x api tree unavailable'; $script:FailCount++; continue }

    $url = Get-Node $tree @('hdri', $hdriRes, 'hdr', 'url')
    if (-not $url) { Write-Log '    x no hdr at requested res'; $script:FailCount++; continue }

    $dest = Join-Path $root ("textures\_hdri\$hdri`_$hdriRes.hdr")
    Save-File -Url $url -Destination $dest -Category 'hdri' -AssetId $hdri `
              -SourcePage "https://polyhaven.com/a/$hdri"

    # Tonemapped preview jpg is handy for the website <img> / OG cards
    $prevUrl = Get-Node $tree @('tonemapped', 'url')
    if ($prevUrl) {
        $prevDest = Join-Path $root ("textures\_hdri\$hdri`_preview.jpg")
        Save-File -Url $prevUrl -Destination $prevDest -Category 'hdri-preview' -AssetId $hdri `
                  -SourcePage "https://polyhaven.com/a/$hdri"
    }
}

# ---- 3D models (glTF) -----------------------------------------------
Write-Log ''
Write-Log "--- 3D models (glTF $modelRes) ---"

foreach ($model in $modelIds) {
    Write-Log "[model] $model"
    $tree = Get-PhFileTree -Id $model -Type 'models'
    if ($null -eq $tree) { Write-Log '    x api tree unavailable'; $script:FailCount++; continue }

    $gltfEntry = Get-Node $tree @('gltf', $modelRes, 'gltf')
    if ($null -eq $gltfEntry) {
        Write-Log '    x no gltf at requested res'
        $script:FailCount++
        continue
    }

    $destDir = Join-Path $root "models\$model"

    # The main .gltf file
    if ($gltfEntry.url) {
        $gltfName = Split-Path ($gltfEntry.url -split '\?')[0] -Leaf
        Save-File -Url $gltfEntry.url -Destination (Join-Path $destDir $gltfName) `
                  -Category 'model' -AssetId $model -SourcePage "https://polyhaven.com/a/$model"
    }

    # Every external file the glTF references (bin buffers + texture images)
    $include = $gltfEntry.include
    if ($null -ne $include) {
        $includeProps = $include.PSObject.Properties
        if ($null -ne $includeProps) {
            foreach ($inc in $includeProps) {
                $incUrl = $inc.Value.url
                if (-not $incUrl) { continue }

                # The key is the relative path the glTF expects; keep that layout
                $rel = $inc.Name

                # Some API responses key by absolute-ish path - fall back to the file name
                if ([string]::IsNullOrWhiteSpace($rel) -or $rel.StartsWith('http')) {
                    $rel = Split-Path ($incUrl -split '\?')[0] -Leaf
                }
                $rel = $rel.TrimStart('/', '\')

                $incDest = Join-Path $destDir ($rel -replace '/', '\')
                Save-File -Url $incUrl -Destination $incDest -Category 'model-include' -AssetId $model `
                          -SourcePage "https://polyhaven.com/a/$model"
            }
        }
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

Write-Output 'POLYHAVEN COMPLETE'
