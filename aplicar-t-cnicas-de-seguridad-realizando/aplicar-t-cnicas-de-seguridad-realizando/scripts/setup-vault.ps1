$ErrorActionPreference = "Stop"

$headers = @{ "X-Vault-Token" = "root" }
$mountBody = @{ type = "transit" } | ConvertTo-Json
$body = @{ type = "aes256-gcm96"; exportable = $false; allow_plaintext_backup = $false } | ConvertTo-Json

try {
  Invoke-RestMethod -Method Post `
    -Uri "http://localhost:8200/v1/sys/mounts/transit" `
    -Headers $headers `
    -ContentType "application/json" `
    -Body $mountBody
  Write-Host "Motor Transit habilitado."
} catch {
  Write-Host "Motor Transit ya existe o no requiere creacion."
}

try {
  Invoke-RestMethod -Method Post `
    -Uri "http://localhost:8200/v1/transit/keys/integration-key" `
    -Headers $headers `
    -ContentType "application/json" `
    -Body $body
  Write-Host "Llave KMS 'integration-key' creada en Vault Transit."
} catch {
  Write-Host "Llave KMS 'integration-key' ya existe o no requiere creacion."
}

