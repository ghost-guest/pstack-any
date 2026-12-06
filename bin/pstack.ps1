#!/usr/bin/env pwsh
& node (Join-Path $PSScriptRoot 'pstack.mjs') @args
exit $LASTEXITCODE
