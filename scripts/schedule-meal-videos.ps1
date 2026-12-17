param(
    [ValidateSet('Install', 'Remove', 'Run')]
    [string]$Mode = 'Install'
)

$ErrorActionPreference = 'Stop'
$taskName = 'PanoramaLifestyle-GenerateMealVideos'
$repositoryRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$logDirectory = Join-Path $env:LOCALAPPDATA 'PanoramaLifestyle'
$logPath = Join-Path $logDirectory 'meal-video-generation.log'

function Get-DotEnvValue {
    param([string]$Name)

    $envFile = Join-Path $repositoryRoot '.env.local'
    if (-not (Test-Path -LiteralPath $envFile)) {
        return $null
    }

    $escapedName = [regex]::Escape($Name)
    foreach ($line in Get-Content -LiteralPath $envFile) {
        if ($line -match "^\s*$escapedName\s*=\s*(.*?)\s*$") {
            $value = $Matches[1].Trim()
            if (
                $value.Length -ge 2 -and
                (($value.StartsWith('"') -and $value.EndsWith('"')) -or
                    ($value.StartsWith("'") -and $value.EndsWith("'")))
            ) {
                $value = $value.Substring(1, $value.Length - 2)
            }
            return $value
        }
    }

    return $null
}

function Assert-VideoSpaceConfigured {
    $spaceUrl = $env:HF_SPACE_URL
    if (-not $spaceUrl) {
        $spaceUrl = Get-DotEnvValue -Name 'HF_SPACE_URL'
    }
    $token = $env:HF_TOKEN
    if (-not $token) {
        $token = Get-DotEnvValue -Name 'HF_TOKEN'
    }

    if (-not $spaceUrl -or -not $token) {
        throw 'Configure HF_SPACE_URL and HF_TOKEN in .env.local before installing the scheduler.'
    }

    try {
        $uri = [Uri]$spaceUrl
    }
    catch {
        throw 'HF_SPACE_URL must be a valid HTTPS Hugging Face Space app URL.'
    }
    if (
        $uri.Scheme -ne 'https' -or
        -not $uri.Host.EndsWith('.hf.space') -or
        $uri.AbsolutePath -ne '/'
    ) {
        throw 'HF_SPACE_URL must be the HTTPS app URL ending in .hf.space.'
    }

    try {
        $config = Invoke-RestMethod `
            -Method Get `
            -Uri ($spaceUrl.TrimEnd('/') + '/config') `
            -Headers @{ Authorization = "Bearer $token" } `
            -TimeoutSec 30
    }
    catch {
        throw "The configured Space is not responding. Deploy the dedicated video Space and verify HF_SPACE_URL. $($_.Exception.Message)"
    }

    $hasVideoEndpoint = @(
        $config.dependencies | Where-Object { $_.api_name -eq 'generate_video' }
    ).Count -gt 0
    if (-not $hasVideoEndpoint) {
        throw 'The configured Space does not expose the generate_video endpoint. The scheduler was not installed.'
    }
}

function Write-RunLog {
    param([string]$Message)

    $entry = '[{0}] {1}' -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $Message
    Add-Content -LiteralPath $logPath -Value $entry -Encoding UTF8
    Write-Output $entry
}

switch ($Mode) {
    'Install' {
        Assert-VideoSpaceConfigured

        $scriptPath = Join-Path $PSScriptRoot 'schedule-meal-videos.ps1'
        $arguments = '-NoProfile -ExecutionPolicy Bypass -File "{0}" -Mode Run' -f $scriptPath
        $action = New-ScheduledTaskAction `
            -Execute (Join-Path $PSHOME 'powershell.exe') `
            -Argument $arguments `
            -WorkingDirectory $repositoryRoot
        $trigger = New-ScheduledTaskTrigger -Daily -At '03:00'
        $principal = New-ScheduledTaskPrincipal `
            -UserId ([Security.Principal.WindowsIdentity]::GetCurrent().Name) `
            -LogonType Interactive `
            -RunLevel Limited
        $settings = New-ScheduledTaskSettingsSet `
            -StartWhenAvailable `
            -WakeToRun `
            -AllowStartIfOnBatteries `
            -DontStopIfGoingOnBatteries `
            -MultipleInstances IgnoreNew `
            -ExecutionTimeLimit (New-TimeSpan -Hours 1)
        $task = Register-ScheduledTask `
            -TaskName $taskName `
            -Action $action `
            -Trigger $trigger `
            -Principal $principal `
            -Settings $settings `
            -Description 'Generate the next missing Panorama Lifestyle recipe video using the configured Hugging Face ZeroGPU Space.' `
            -Force

        Write-Output "Installed daily video generation task '$taskName' (03:00 local time)."
        Write-Output 'It runs only while this Windows account is signed in. Generation is limited to one video per day.'
    }
    'Remove' {
        $task = Get-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue
        if ($task) {
            Unregister-ScheduledTask -TaskName $taskName -Confirm:$false
            Write-Output "Removed scheduled task '$taskName'."
        }
        else {
            Write-Output "Scheduled task '$taskName' is not installed."
        }
    }
    'Run' {
        if (-not (Test-Path -LiteralPath $logDirectory)) {
            New-Item -Path $logDirectory -ItemType Directory -Force | Out-Null
        }

        $exitCode = 0
        Push-Location $repositoryRoot
        try {
            Write-RunLog 'Starting the next missing meal video.'
            & npm.cmd run generate:meal-videos -- --limit 1 2>&1 | ForEach-Object {
                $line = [string]$_
                Add-Content -LiteralPath $logPath -Value $line -Encoding UTF8
                Write-Output $line
            }
            $exitCode = $LASTEXITCODE
            if ($exitCode -eq 0) {
                Write-RunLog 'Generation run completed successfully.'
            }
            else {
                Write-RunLog "Generation run failed with exit code $exitCode. It will be retried on the next scheduled run."
            }
        }
        catch {
            Write-RunLog "Generation run failed: $($_.Exception.Message)"
            $exitCode = 1
        }
        finally {
            Pop-Location
        }

        exit $exitCode
    }
}
