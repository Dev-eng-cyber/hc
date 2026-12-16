package ci.dgtcp.hc.controller;

import ci.dgtcp.hc.entity.Agent;
import ci.dgtcp.hc.service.AuthService;
import ci.dgtcp.hc.service.SessionHc;
import ci.dgtcp.hc.service.TotpService;
import com.google.zxing.BarcodeFormat;
import com.google.zxing.client.j2se.MatrixToImageWriter;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.io.ByteArrayOutputStream;

/**
 * QR code d'enrôlement TOTP. Actif en production : réservé à l'agent dont le mot de passe
 * vient d'être validé dans la session (flux de connexion), jamais lisible sans cela.
 */
@RestController
@RequestMapping("/api/dev")
@RequiredArgsConstructor
public class DevQrController {

    private final AuthService authService;
    private final TotpService totpService;
    private final SessionHc sessionHc;

    @GetMapping(value = "/qr/{matricule}", produces = MediaType.IMAGE_PNG_VALUE)
    public ResponseEntity<byte[]> qr(@PathVariable String matricule) throws Exception {
        // L'agent doit avoir validé son mot de passe dans CETTE session (sinon exception, pas de QR)
        sessionHc.exigerMotDePasseValide(matricule);

        Agent agent = authService.verifierEligible2fa(matricule);

        // déjà enrôlé en TOTP ou verrouillé sur SMS : pas de nouveau QR
        if (agent.isTotpActive() || agent.isSmsActive()) {
            return ResponseEntity.status(HttpStatus.CONFLICT).build();
        }

        String uri = totpService.preparerEnrolement(agent);

        BitMatrix matrix = new QRCodeWriter().encode(uri, BarcodeFormat.QR_CODE, 300, 300);
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        MatrixToImageWriter.writeToStream(matrix, "PNG", out);

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(out.toByteArray());
    }
}