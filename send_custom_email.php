<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(["status" => "error", "message" => "Invalid request method"]);
    exit;
}

$data = json_decode(file_get_contents("php://input"), true);

if (!$data || !isset($data['emails']) || !is_array($data['emails']) || !isset($data['subject']) || !isset($data['message'])) {
    echo json_encode(["status" => "error", "message" => "Missing or invalid data"]);
    exit;
}

$emails = array_filter($data['emails'], function($email) {
    return filter_var($email, FILTER_VALIDATE_EMAIL);
});

if (empty($emails)) {
    echo json_encode(["status" => "error", "message" => "No valid email addresses provided"]);
    exit;
}

$subject = $data['subject'];
$rawMessage = $data['message'];
$from = "noreply@ipari.eu";

$bccList = implode(",", $emails);

$headers = "MIME-Version: 1.0\r\n";
$headers .= "Content-type: text/html; charset=utf-8\r\n";
$headers .= "From: E-Sport Szervezoseg <" . $from . ">\r\n";
$headers .= "Reply-To: " . $from . "\r\n";
$headers .= "Bcc: " . $bccList . "\r\n";
$headers .= "X-Mailer: PHP/" . phpversion();

$htmlContent = "
<div style=\"font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f8fafc; color: #1e293b; padding: 40px 20px; text-align: center;\">
    <div style=\"max-width: 600px; margin: 0 auto; background-color: #ffffff; padding: 30px; border-radius: 12px; border: 1px solid #e2e8f0; border-top: 4px solid #6366f1; box-shadow: 0 4px 10px rgba(0,0,0,0.05); text-align: left;\">
        <h2 style=\"color: #4f46e5; margin-top: 0; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px;\">E-Sport Bajnokság Értesítő</h2>
        <div style=\"font-size: 1.1rem; line-height: 1.6; margin-top: 20px;\">
            " . nl2br($rawMessage) . "
        </div>
        <p style=\"font-size: 1rem; line-height: 1.6; text-align: left; margin-top: 30px; color: #64748b; border-top: 1px solid #e2e8f0; padding-top: 15px;\">
            Ezt az üzenetet az Iskolai E-Sport Bajnokság szervezősége küldte a csapatkapitányoknak.<br>Kérjük, erre az emailre ne válaszolj.
        </p>
    </div>
</div>
";

if (mail($from, $subject, $htmlContent, $headers)) {
    echo json_encode(["status" => "success"]);
} else {
    echo json_encode(["status" => "error", "message" => "Mail function failed"]);
}
?>