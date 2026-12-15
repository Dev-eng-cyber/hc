package ci.dgtcp.hc.controller;

import ci.dgtcp.hc.entity.Agent;
import ci.dgtcp.hc.service.AuthService;
import ci.dgtcp.hc.service.TotpService;
import com.google.zxing.BarcodeFormat;
import com.google.zxing.client.j2se.MatrixToImageWriter;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.context.annotation.Profile;

import java.io.ByteArrayOutputStream;

@Profile("dev")   // n'existe pas hors profil dev
@RestController
@RequestMapping("/api/dev")
@RequiredArgsConstructor
public class DevQrController {

    private final AuthService authService;
    private final TotpService totpService;

    @GetMapping(value = "/qr/{matricule}", produces = MediaType.IMAGE_PNG_VALUE)
    public ResponseEntity<byte[]> qr(@PathVariable String matricule) throws Exception {
        Agent agent = authService.verifierEligible2fa(matricule);

        // deja enrole en TOTP ou verrouille sur SMS : pas de nouveau QR
        if (agent.isTotpActive() || agent.isSmsActive()) {
            return ResponseEntity.status(HttpStatus.CONFLICT).build();
        }

        String uri = totpService.preparerEnrolement(agent);

        BitMatrix matrix = new QRCodeWriter().encode(uri, BarcodeFormat.QR_CODE, 300, 300);
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        MatrixToImageWriter.writeToStream(matrix, "PNG", out);

        return ResponseEntity.ok(out.toByteArray());
    }
}