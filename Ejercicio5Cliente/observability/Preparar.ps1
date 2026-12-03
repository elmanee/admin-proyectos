$ErrorActionPreference = 'Stop'
$observabilityRoot = Split-Path $PSScriptRoot -Parent
$privateDirectory = Join-Path $observabilityRoot '.secrets'
$null = New-Item -ItemType Directory -Force -Path $privateDirectory
foreach ($secretName in @('observability-metrics-token', 'observability-grafana-admin')) {
    $secretPath = Join-Path $privateDirectory $secretName
    if (!(Test-Path -LiteralPath $secretPath)) {
        $randomBytes = New-Object byte[] 36
        $generator = [Security.Cryptography.RandomNumberGenerator]::Create()
        try { $generator.GetBytes($randomBytes) } finally { $generator.Dispose() }
        $secret = [Convert]::ToBase64String($randomBytes).TrimEnd('=').Replace('+', '-').Replace('/', '_')
        [IO.File]::WriteAllText($secretPath, $secret, [Text.UTF8Encoding]::new($false))
    }
}
$metricsToken = [IO.File]::ReadAllText((Join-Path $privateDirectory 'observability-metrics-token')).Trim()
[IO.File]::WriteAllText((Join-Path $privateDirectory 'observability-render.env'), "METRICS_TOKEN=$metricsToken`n", [Text.UTF8Encoding]::new($false))
Write-Output 'Claves privadas preparadas en .secrets. No se muestran ni se versionan.'
Write-Output 'En una instalacion nueva, importar .secrets/observability-render.env en los dos servicios Render.'
Write-Output 'Iniciar: docker compose -f observability/compose.yaml up -d'
