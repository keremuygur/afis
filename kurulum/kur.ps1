# Afiş kurulumu (Windows). Afis-Kur.bat çalıştırır; tek başına açmanız gerekmez.
# Program %LOCALAPPDATA%\Afis klasörüne kurulur. Yeniden çalıştırmak programı günceller; veri klasörüne dokunmaz.
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
$kaynak = Split-Path -Parent $PSScriptRoot
$hedef = Join-Path $env:LOCALAPPDATA 'Afis'
$sessiz = [bool]$env:AFIS_SESSIZ
function Yaz($m) { Write-Host "  $m" }

function NodeUygun($exe) {
  try { $s = & $exe -v 2>$null; return ($s -match '^v(\d+)\.' -and [int]$Matches[1] -ge 18) } catch { return $false }
}

try {
  Write-Host ''
  # Kurulu Afiş açıksa kapat (pencere, sunucuyu 5 saniyede bir yeniden başlattığı için pencereyle birlikte)
  $bat = Join-Path $hedef 'Baslat.bat'
  Get-CimInstance Win32_Process -Filter "Name='cmd.exe'" | Where-Object { $_.CommandLine -and $_.CommandLine.Contains($bat) } | ForEach-Object {
    # taskkill, kapanmış bir alt işlem yüzünden hata yazabilir; kurulumu durdurmasın
    Start-Process taskkill.exe -ArgumentList '/T', '/F', '/PID', $_.ProcessId -WindowStyle Hidden -Wait
  }

  if ($kaynak.TrimEnd('\') -ne $hedef.TrimEnd('\')) {
    Yaz 'Dosyalar kopyalanıyor...'
    New-Item -ItemType Directory -Force $hedef | Out-Null
    foreach ($d in 'public', 'lib', 'kurulum') {
      $eski = Join-Path $hedef $d
      if (Test-Path -LiteralPath $eski) { Remove-Item -LiteralPath $eski -Recurse -Force }
      Copy-Item -LiteralPath (Join-Path $kaynak $d) -Destination $eski -Recurse
    }
    Get-ChildItem -LiteralPath $kaynak -File | Where-Object { $_.Extension -in '.js', '.bat', '.txt', '.md' -or $_.Name -eq 'LICENSE' } | Copy-Item -Destination $hedef -Force
    # Kurulum, daha önce kullanılan bir Afiş klasöründen çalıştırıldıysa menü ve medya da gelsin
    $veri = Join-Path $kaynak 'veri'
    if ((Test-Path -LiteralPath $veri) -and -not (Test-Path -LiteralPath (Join-Path $hedef 'veri'))) {
      Copy-Item -LiteralPath $veri -Destination (Join-Path $hedef 'veri') -Recurse
      Yaz 'Bu klasördeki menünüz ve dosyalarınız da alındı.'
    }
  }

  # Node.js: bilgisayara kurulmaz, yalnızca bu klasörde durur
  $node = Join-Path $hedef 'node\node.exe'
  if (-not (NodeUygun $node)) {
    New-Item -ItemType Directory -Force (Split-Path $node) | Out-Null
    $yanindaki = Join-Path $kaynak 'node\node.exe'
    if (($yanindaki -ne $node) -and (NodeUygun $yanindaki)) {
      Copy-Item -LiteralPath $yanindaki -Destination $node -Force
    } else {
      try {
        Yaz 'Node.js indiriliyor (yaklaşık 90 MB, bir kez)...'
        $mimari = if ($env:PROCESSOR_ARCHITECTURE -eq 'ARM64' -or $env:PROCESSOR_ARCHITEW6432 -eq 'ARM64') { 'win-arm64' } else { 'win-x64' }
        $taban = 'https://nodejs.org/dist/latest-v24.x'
        $liste = (Invoke-WebRequest "$taban/SHASUMS256.txt" -UseBasicParsing).Content
        if ($liste -is [byte[]]) { $liste = [Text.Encoding]::ASCII.GetString($liste) }
        if ($liste -notmatch "(?m)^([0-9a-f]{64})\s+$mimari/node\.exe") { throw 'Node.js sürüm listesi okunamadı.' }
        $beklenen = $Matches[1]
        Invoke-WebRequest "$taban/$mimari/node.exe" -OutFile "$node.indir" -UseBasicParsing
        if ((Get-FileHash -LiteralPath "$node.indir" -Algorithm SHA256).Hash -ne $beklenen) { throw 'İndirilen Node.js dosyası bozuk.' }
        Move-Item -LiteralPath "$node.indir" -Destination $node -Force
      } catch {
        Remove-Item -LiteralPath "$node.indir" -ErrorAction SilentlyContinue
        # Baslat.bat, klasörde node.exe yoksa bilgisayarda kurulu olanı kullanır
        if (-not (NodeUygun 'node')) { throw }
      }
    }
  }

  # TV'lerin bağlanabilmesi için güvenlik duvarı izni (Windows bir kez onay sorar)
  & netsh.exe advfirewall firewall show rule name="Afis 8080" | Out-Null
  if ($LASTEXITCODE -ne 0) {
    Yaz 'Windows izin soracak: TV''lerin bağlanabilmesi için "Evet" deyin.'
    try {
      Start-Process netsh.exe -Verb RunAs -WindowStyle Hidden -Wait -ArgumentList 'advfirewall firewall add rule name="Afis 8080" dir=in action=allow protocol=TCP localport=8080 profile=private,domain'
    } catch {
      Yaz 'İzin verilmedi. TV''ler bağlanamazsa kurulumu yeniden çalıştırıp izin verin.'
    }
  }

  # Masaüstü ve Başlat menüsü simgeleri. Dosya adında "ş" bazı Windows dillerinde kaydedilemediği için ad sonradan verilir.
  $kabuk = New-Object -ComObject WScript.Shell
  function Kisayol($klasor, $ad) {
    $gecici = Join-Path $klasor 'Afis-kurulum.lnk'
    $k = $kabuk.CreateShortcut($gecici)
    $k.TargetPath = $bat
    $k.WorkingDirectory = $hedef
    $k.IconLocation = (Join-Path $hedef 'kurulum\afis.ico') + ',0'
    $k.Description = 'Dijital menü sunucusunu başlatır ve yönetim panelini açar'
    $k.WindowStyle = 7
    $k.Save()
    Move-Item -LiteralPath $gecici -Destination (Join-Path $klasor $ad) -Force
  }
  $s = [char]0x015F
  $masaustu = [Environment]::GetFolderPath('Desktop')
  Kisayol $masaustu "Afi$s.lnk"
  Kisayol ([Environment]::GetFolderPath('Programs')) "Afi$s.lnk"
  # Bilgisayarla birlikte başlatma daha önce açıldıysa artık bu kurulumu başlatsın
  $acilis = [Environment]::GetFolderPath('Startup')
  if (Test-Path -LiteralPath (Join-Path $acilis 'Afis.lnk')) { Kisayol $acilis 'Afis.lnk' }

  Write-Host ''
  Yaz "Kurulum bitti. Masaüstündeki Afi$s simgesine çift tıklayarak açabilirsiniz."
  Write-Host ''
  if (-not $sessiz) { Start-Process -FilePath (Join-Path $masaustu "Afi$s.lnk") }
  exit 0
} catch {
  Write-Host ''
  Yaz "Hata: $($_.Exception.Message)"
  exit 1
}
