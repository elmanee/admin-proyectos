$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $false
$projectDirectory = Split-Path $PSScriptRoot -Parent
$runDirectory = Join-Path $projectDirectory ('evidencias/rendimiento/' + (Get-Date -Format 'yyyyMMdd-HHmmss'))
$null = New-Item -ItemType Directory -Force -Path $runDirectory
$targets = @(
    'https://admin-proyectos-front.onrender.com/login',
    'https://admin-proyectos-back.onrender.com/buscarProyecto?id_proyecto=0'
)

# Calentamiento separado: no forma parte de las muestras de k6.
$warmup = foreach ($target in $targets) {
    $timer = [Diagnostics.Stopwatch]::StartNew()
    $response = Invoke-WebRequest $target -TimeoutSec 90 -MaximumRedirection 0
    $timer.Stop()
    if ($response.StatusCode -ne 200) { throw 'El calentamiento no obtuvo HTTP 200; se cancela la carga.' }
    [pscustomobject]@{ url = $target; http = $response.StatusCode; milliseconds = $timer.Elapsed.TotalMilliseconds }
}
$warmup | ConvertTo-Json | Set-Content -Encoding utf8 (Join-Path $runDirectory 'warmup.json')

function Save-MonitorSnapshot([string]$name) {
    $snapshot = @{}
    foreach ($query in @('process_cpu_usage{job="gestor-apps"}', 'sum by(service)(jvm_memory_used_bytes{job="gestor-apps",area="heap"})', 'process_start_time_seconds{job="gestor-apps"}', 'probe_success{job="gestor-availability"}')) {
        try {
            $snapshot[$query] = Invoke-RestMethod ('http://127.0.0.1:9090/api/v1/query?query=' + [uri]::EscapeDataString($query)) -TimeoutSec 10
        } catch { $snapshot[$query] = @{ unavailable = $true } }
    }
    $snapshot | ConvertTo-Json -Depth 12 | Set-Content -Encoding utf8 (Join-Path $runDirectory $name)
}

Save-MonitorSnapshot 'monitor-before.json'
$started = [DateTimeOffset]::UtcNow
$repoCommit = git -C $projectDirectory rev-parse HEAD
Write-Output 'Iniciando k6: maximo 3 usuarios virtuales, sin escrituras ni autenticacion.'
& docker run --rm --name gestor-performance --memory 256m --cpus 1 --cap-drop ALL --security-opt no-new-privileges:true `
    --mount "type=bind,source=$PSScriptRoot,target=/work,readonly" `
    --mount "type=bind,source=$runDirectory,target=/results" `
    --workdir /work grafana/k6:2.4.0 run --quiet --out json=/results/k6-samples.jsonl gestor.k6.js 2>&1 |
    Tee-Object -FilePath (Join-Path $runDirectory 'console.txt')
$k6Exit = $LASTEXITCODE
$ended = [DateTimeOffset]::UtcNow
Save-MonitorSnapshot 'monitor-after.json'
[ordered]@{
    startedUtc = $started.ToString('o'); endedUtc = $ended.ToString('o')
    localTimezone = 'America/Mexico_City'; repositoryCommit = $repoCommit
    image = 'grafana/k6:2.4.0'; exitCode = $k6Exit
    scriptSha256 = (Get-FileHash (Join-Path $PSScriptRoot 'gestor.k6.js') -Algorithm SHA256).Hash
    outputDirectory = $runDirectory
    note = 'Carga HTTP externa de solo lectura; no es prueba de capacidad maxima, navegador ni flujos autenticados.'
} | ConvertTo-Json | Set-Content -Encoding utf8 (Join-Path $runDirectory 'execution.json')
Write-Output "Resultados guardados en: $runDirectory"
if ($k6Exit -ne 0) { Write-Warning "k6 termino con codigo $k6Exit. Conservar y revisar el resultado, sin subir la carga." }
