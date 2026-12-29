$ErrorActionPreference = "Stop"

$Root = "c:\mobileguru.app\termwise"
$BuildDir = "$Root\android-build"
$AppDir = "$BuildDir\app"
$OutDir = "$BuildDir\out"
$DistMobile = "$Root\client\dist-mobile"
$FinalApk = "$Root\Termwise-v1.0.0.apk"

$JavaBin = "C:\Users\D E L L\AppData\Local\Programs\QUAKELY\jdk-21\bin"
$Javac = "$JavaBin\javac.exe"
$Keytool = "$JavaBin\keytool.exe"
$SdkRoot = "C:\Users\D E L L\AppData\Local\Android\Sdk"
$BuildTools = "$SdkRoot\build-tools\36.0.0"
$AndroidJar = "$SdkRoot\platforms\android-37.0\android.jar"

$Aapt2 = "$BuildTools\aapt2.exe"
$D8 = "$BuildTools\d8.bat"
$Zipalign = "$BuildTools\zipalign.exe"
$Apksigner = "$BuildTools\apksigner.bat"

Write-Host "[1/8] Cleaning build output..."
if (Test-Path $OutDir) { Remove-Item -Recurse -Force $OutDir }
New-Item -ItemType Directory -Force -Path "$OutDir\compiled", "$OutDir\gen", "$OutDir\classes", "$OutDir\dex" | Out-Null

# Copy built standalone web app into Android assets/www
$WwwDir = "$AppDir\assets\www"
if (Test-Path $WwwDir) { Remove-Item -Recurse -Force $WwwDir }
New-Item -ItemType Directory -Force -Path $WwwDir | Out-Null
Copy-Item -Recurse -Force "$DistMobile\*" $WwwDir
Write-Host "[2/8] Bundled React mobile dist into assets/www"

# Generate fallback PNG launcher icons for pre-API-26 devices (and crisp preview)
Add-Type -AssemblyName System.Drawing
$sizes = @{ "mipmap-mdpi" = 48; "mipmap-hdpi" = 72; "mipmap-xhdpi" = 96; "mipmap-xxhdpi" = 144; "mipmap-xxxhdpi" = 192 }
foreach ($kv in $sizes.GetEnumerator()) {
    $dir = "$AppDir\res\$($kv.Key)"
    New-Item -ItemType Directory -Force -Path $dir | Out-Null
    $sz = $kv.Value
    $bmp = New-Object System.Drawing.Bitmap($sz, $sz)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.Clear([System.Drawing.Color]::FromArgb(255, 15, 31, 58))
    $royalBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 29, 78, 216))
    $pad = [int]($sz * 0.1)
    $g.FillEllipse($royalBrush, $pad, $pad, $sz - 2*$pad, $sz - 2*$pad)
    $whitePen = New-Object System.Drawing.Pen([System.Drawing.Color]::White, [Math]::Max(2, [int]($sz * 0.055)))
    $whiteBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
    $cx = [int]($sz / 2)
    $g.DrawLine($whitePen, $cx, [int]($sz*0.26), $cx, [int]($sz*0.72))
    $g.DrawLine($whitePen, [int]($sz*0.34), [int]($sz*0.72), [int]($sz*0.66), [int]($sz*0.72))
    $g.DrawLine($whitePen, [int]($sz*0.26), [int]($sz*0.36), [int]($sz*0.74), [int]($sz*0.36))
    $panSize = [int]($sz * 0.18)
    $g.FillEllipse($whiteBrush, [int]($sz*0.20), [int]($sz*0.48), $panSize, [int]($panSize*0.65))
    $g.FillEllipse($whiteBrush, [int]($sz*0.62), [int]($sz*0.48), $panSize, [int]($panSize*0.65))
    $g.Dispose()
    $bmp.Save("$dir\ic_launcher.png", [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
}
Write-Host "[3/8] Generated launcher icons"

# Compile Android resources
Write-Host "[4/8] Compiling Android resources with aapt2..."
& $Aapt2 compile --dir "$AppDir\res" -o "$OutDir\compiled\resources.zip"
if ($LASTEXITCODE -ne 0) { throw "aapt2 compile failed" }

# Link resources + assets + manifest into unsigned APK
Write-Host "[5/8] Linking APK package with aapt2..."
& $Aapt2 link `
    -I $AndroidJar `
    --manifest "$AppDir\AndroidManifest.xml" `
    --java "$OutDir\gen" `
    -A "$AppDir\assets" `
    --min-sdk-version 24 `
    --target-sdk-version 36 `
    -o "$OutDir\unsigned.apk" `
    "$OutDir\compiled\resources.zip" `
    --auto-add-overlay
if ($LASTEXITCODE -ne 0) { throw "aapt2 link failed" }

# Compile Java sources
Write-Host "[6/8] Compiling Java sources..."
$javaFiles = @(
    "$AppDir\src\edu\termwise\app\MainActivity.java",
    "$OutDir\gen\edu\termwise\app\R.java"
)
& $Javac --release 11 -cp $AndroidJar -d "$OutDir\classes" $javaFiles
if ($LASTEXITCODE -ne 0) { throw "javac failed" }

# Convert class files to DEX
Write-Host "[7/8] Converting bytecode to classes.dex with d8..."
$classFiles = Get-ChildItem -Recurse -Path "$OutDir\classes" -Filter "*.class" | Select-Object -ExpandProperty FullName
$env:JAVA_HOME = "C:\Users\D E L L\AppData\Local\Programs\QUAKELY\jdk-21"
$env:PATH = "$JavaBin;$env:PATH"
& $D8 --lib $AndroidJar --min-api 24 --output "$OutDir\dex" $classFiles
if ($LASTEXITCODE -ne 0) { throw "d8 failed" }

# Inject classes.dex into unsigned.apk using Java ZipOutputStream:
# 1) Normalizes all Windows backslashes in zip entry names to '/' (Android AssetManager requirement)
# 2) Stores resources.arsc and *.png genuinely as STORED (method 0, uncompressed) for Android 11+ (R+)
$NormalizedApk = "$OutDir\unsigned-normalized.apk"
if (Test-Path $NormalizedApk) { Remove-Item -Force $NormalizedApk }
& "$JavaBin\java.exe" "$BuildDir\FixApkZip.java" "$OutDir\unsigned.apk" "$OutDir\dex\classes.dex" $NormalizedApk
if ($LASTEXITCODE -ne 0) { throw "FixApkZip failed" }

# Zipalign
& $Zipalign -f -p 4 $NormalizedApk "$OutDir\aligned.apk"
if ($LASTEXITCODE -ne 0) { throw "zipalign failed" }

# Create signing keystore (once) and sign APK
$Keystore = "$BuildDir\termwise-release.keystore"
if (-not (Test-Path $Keystore)) {
    & $Keytool -genkeypair -v -keystore $Keystore -alias termwise -keyalg RSA -keysize 2048 -validity 10000 `
        -storepass "TermwiseApk2026!" -keypass "TermwiseApk2026!" `
        -dname "CN=Termwise Education, OU=Mobile, O=Termwise, L=Bengaluru, S=KA, C=IN"
    if ($LASTEXITCODE -ne 0) { throw "keytool failed" }
}

Write-Host "[8/8] Signing APK with apksigner..."
& $Apksigner sign --ks $Keystore --ks-pass "pass:TermwiseApk2026!" --key-pass "pass:TermwiseApk2026!" `
    --ks-key-alias termwise --v1-signing-enabled true --v2-signing-enabled true --v3-signing-enabled true `
    --out $FinalApk "$OutDir\aligned.apk"
if ($LASTEXITCODE -ne 0) { throw "apksigner sign failed" }

& $Apksigner verify --verbose $FinalApk
if ($LASTEXITCODE -ne 0) { throw "apksigner verify failed" }

$sizeMB = [Math]::Round((Get-Item $FinalApk).Length / 1MB, 2)
Write-Host "`nSUCCESS! Signed Android APK built at: $FinalApk ($sizeMB MB)"
