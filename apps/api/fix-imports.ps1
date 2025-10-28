# Fix all .js imports in TypeScript files
Get-ChildItem -Path "src" -Filter "*.ts" -Recurse | ForEach-Object {
    $content = Get-Content $_.FullName -Raw
    if ($content -match "\.js'") {
        $newContent = $content -replace "\.js'", "'"
        $newContent = $newContent -replace "\.js""", """"
        Set-Content -Path $_.FullName -Value $newContent -NoNewline
        Write-Host "Fixed imports in: $($_.FullName)"
    }
}
Write-Host "Import fixing complete!"
