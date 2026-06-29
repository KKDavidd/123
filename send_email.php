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

if (!$data || !isset($data['to_email'])) {
    echo json_encode(["status" => "error", "message" => "Missing data"]);
    exit;
}

$to = $data['to_email'];
$subject = "Sikeres E-Sport Jelentkezés!";
$from = "noreply@ipari.eu";

$headers = "MIME-Version: 1.0\r\n";
$headers .= "Content-type: text/html; charset=utf-8\r\n";
$headers .= "From: E-Sport Szervezoseg <" . $from . ">\r\n";
$headers .= "Reply-To: " . $from . "\r\n";
$headers .= "X-Mailer: PHP/" . phpversion();

$htmlContent = "
<div style=\"font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f8fafc; color: #1e293b; padding: 40px 20px; text-align: center;\">
    <div style=\"max-width: 600px; margin: 0 auto; background-color: #ffffff; padding: 30px; border-radius: 12px; border: 1px solid #e2e8f0; border-top: 4px solid #6366f1; box-shadow: 0 4px 10px rgba(0,0,0,0.05);\">
        <h1 style=\"color: #4f46e5; text-transform: uppercase; letter-spacing: 2px; margin-top: 0;\">Sikeres Jelentkezés!</h1>
        
        <p style=\"font-size: 1.1rem; line-height: 1.6; text-align: left;\">Szia <strong>{$data['to_name']}</strong>!</p>
        
        <p style=\"font-size: 1.1rem; line-height: 1.6; text-align: left;\">Sikeresen rögzítettük a csapatotok jelentkezését az Iskolai E-Sport Bajnokságra. A rendszerünk befogadta az adatokat, így hivatalosan is versenybe szálltatok!</p>
        
        <div style=\"background-color: #f1f5f9; padding: 20px; border-radius: 8px; margin: 25px 0; text-align: left; border-left: 4px solid #6366f1;\">
            <p style=\"margin: 5px 0; font-size: 1.1rem;\"><strong>Csapat neve:</strong> <span style=\"color: #4f46e5;\">{$data['team_name']}</span></p>
            <p style=\"margin: 5px 0; font-size: 1.1rem;\"><strong>Választott játék:</strong> <span style=\"color: #4f46e5;\">{$data['game_name']}</span></p>
            
            <h3 style=\"color: #4f46e5; margin-top: 20px; margin-bottom: 15px; border-bottom: 1px solid #e2e8f0; padding-bottom: 5px;\">Csapattagok:</h3>
            <ul style=\"list-style-type: none; padding-left: 0; font-size: 1.05rem; margin: 0;\">
                <li style=\"margin-bottom: 10px;\"><strong>1. (Kapitány):</strong> {$data['p1_name']} <span style=\"color: #64748b;\">- {$data['p1_class']}</span></li>
                <li style=\"margin-bottom: 10px;\"><strong>2. Játékos:</strong> {$data['p2_name']} <span style=\"color: #64748b;\">- {$data['p2_class']}</span></li>
                <li style=\"margin-bottom: 10px;\"><strong>3. Játékos:</strong> {$data['p3_name']} <span style=\"color: #64748b;\">- {$data['p3_class']}</span></li>
                <li style=\"margin-bottom: 10px;\"><strong>4. Játékos:</strong> {$data['p4_name']} <span style=\"color: #64748b;\">- {$data['p4_class']}</span></li>
                <li style=\"margin-bottom: 0;\"><strong>5. Játékos:</strong> {$data['p5_name']} <span style=\"color: #64748b;\">- {$data['p5_class']}</span></li>
            </ul>
        </div>

        <p style=\"font-size: 1.1rem; line-height: 1.6; text-align: left;\">A további részletekkel, a pontos menetrenddel és a sorsolással kapcsolatban hamarosan jelentkezni fogunk ezen az email címen.</p>
        
        <p style=\"font-size: 1.1rem; line-height: 1.6; text-align: left; margin-bottom: 0;\">GL HF!<br><strong style=\"color: #7e22ce;\">A Szervezőség</strong></p>
    </div>
</div>
";

if (mail($to, $subject, $htmlContent, $headers)) {
    echo json_encode(["status" => "success"]);
} else {
    echo json_encode(["status" => "error", "message" => "Mail function failed"]);
}
?>