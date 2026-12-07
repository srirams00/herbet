<?php
/**
 * RentSphere - Secure Equipment Image Upload Helper
 * Supports JPG, PNG, and WebP stored inside uploads/equipment/.
 */

if (!defined('RENTSPHERE_APP')) {
    http_response_code(403);
    exit('Direct access forbidden.');
}

function rs_handle_equipment_image_upload(array $file): array
{
    if (!isset($file['error']) || is_array($file['error'])) {
        return ['success' => false, 'message' => 'Invalid file upload payload.'];
    }

    if ($file['error'] === UPLOAD_ERR_NO_FILE) {
        return ['success' => true, 'path' => null];
    }

    if ($file['error'] !== UPLOAD_ERR_OK) {
        return ['success' => false, 'message' => 'File upload failed with error code ' . (int) $file['error'] . '.'];
    }

    if ((int) $file['size'] <= 0 || (int) $file['size'] > RS_MAX_UPLOAD_BYTES) {
        return ['success' => false, 'message' => 'Image size must be between 1 byte and 5 MB.'];
    }

    $tmpPath = $file['tmp_name'];
    if (!is_uploaded_file($tmpPath) && !is_file($tmpPath)) {
        return ['success' => false, 'message' => 'Invalid uploaded temporary file.'];
    }

    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mime = $finfo->file($tmpPath);

    $allowedMimes = [
        'image/jpeg' => 'jpg',
        'image/png'  => 'png',
        'image/webp' => 'webp',
    ];

    if (!isset($allowedMimes[$mime])) {
        return ['success' => false, 'message' => 'Only JPG, PNG, and WebP images are permitted.'];
    }

    $ext = strtolower(pathinfo((string) ($file['name'] ?? ''), PATHINFO_EXTENSION));
    $validExts = ['jpg', 'jpeg', 'png', 'webp'];
    if ($ext !== '' && !in_array($ext, $validExts, true)) {
        return ['success' => false, 'message' => 'Unsupported image file extension.'];
    }

    $imageInfo = @getimagesize($tmpPath);
    if ($imageInfo === false) {
        return ['success' => false, 'message' => 'Uploaded file is not a valid image.'];
    }

    if (!is_dir(RS_UPLOAD_DIR) && !mkdir(RS_UPLOAD_DIR, 0755, true) && !is_dir(RS_UPLOAD_DIR)) {
        return ['success' => false, 'message' => 'Failed to create upload directory.'];
    }

    $safeName = 'eq_' . date('Ymd_His') . '_' . bin2hex(random_bytes(8)) . '.' . $allowedMimes[$mime];
    $destPath = RS_UPLOAD_DIR . DIRECTORY_SEPARATOR . $safeName;

    $moved = is_uploaded_file($tmpPath)
        ? move_uploaded_file($tmpPath, $destPath)
        : copy($tmpPath, $destPath);

    if (!$moved) {
        return ['success' => false, 'message' => 'Failed to store uploaded image.'];
    }

    return [
        'success' => true,
        'path'    => RS_UPLOAD_REL_PREFIX . $safeName,
    ];
}

function rs_is_safe_image_path(string $path): bool
{
    $path = trim($path);
    if ($path === '') {
        return false;
    }
    if (preg_match('#^(assets/images/|uploads/equipment/)[A-Za-z0-9_.\-/]+\.(jpg|jpeg|png|webp|svg)$#i', $path)) {
        return strpos($path, '..') === false;
    }
    return false;
}
