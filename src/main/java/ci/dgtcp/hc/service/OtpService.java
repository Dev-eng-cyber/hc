package ci.dgtcp.hc.service;

import ci.dgtcp.hc.config.HcProperties;
import ci.dgtcp.hc.entity.Agent;
import ci.dgtcp.hc.entity.OtpCode;
import ci.dgtcp.hc.repository.OtpCodeRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Slf4j
@Service
@RequiredArgsConstructor
public class OtpService {

    private final OtpCodeRepository otpCodeRepository;
    private final SmsCodeGenerator codeGenerator;
    private final PasswordEncoder passwordEncoder;
    private final HcProperties props;

    /**
     * Génère un code, le stocke HACHÉ en base et le renvoie en clair pour l'envoi par SMS.
     * Un nouveau code remplace l'ancien (un seul code actif par agent) et remet les essais à 0.
     */
    @Transactional
    public String genererOtp(Agent agent) {
        if (agent == null || agent.getMatricule() == null || agent.getMatricule().isBlank()) {
            throw new IllegalArgumentException("Le matricule est obligatoire pour generer un code SMS.");
        }
        if (agent.getTelephone() == null || agent.getTelephone().isBlank()) {
            throw new IllegalStateException("Aucun numero de telephone n'est associe a ce compte.");
        }

        String matricule = normaliser(agent.getMatricule());
        String code = codeGenerator.generer(agent.getTelephone()); // 6 chiffres, ou code dev (RG-16)
        LocalDateTime maintenant = LocalDateTime.now();

        OtpCode otp = otpCodeRepository.findByMatricule(matricule).orElseGet(OtpCode::new);
        otp.setMatricule(matricule);
        otp.setCodeHash(passwordEncoder.encode(code));
        otp.setDateCreation(maintenant);
        otp.setExpiration(maintenant.plus(props.sms().validite()));   // RG-04 : 5 minutes
        otp.setTentatives(0);
        otpCodeRepository.save(otp);

        return code;
    }

    /**
     * Vérifie le code. Usage unique, expiration, et invalidation après le nombre d'essais maximum.
     */
    @Transactional
    public boolean verifierOtp(String matricule, String code) {
        String m = normaliser(matricule);
        if (m.isEmpty()) {
            throw new IllegalArgumentException("Le matricule est obligatoire.");
        }

        OtpCode otp = otpCodeRepository.findForUpdate(m).orElse(null);
        if (otp == null) {
            return false;
        }

        if (LocalDateTime.now().isAfter(otp.getExpiration())) {
            otpCodeRepository.delete(otp);
            return false;
        }

        String saisi = code == null ? "" : code.trim();
        boolean formatOk = saisi.matches("\\d{" + props.sms().longueurCode() + "}");

        if (!formatOk || !passwordEncoder.matches(saisi, otp.getCodeHash())) {
            int essais = otp.getTentatives() + 1;
            if (essais >= props.sms().essaisMax()) {          // RG-04 : 3 essais
                otpCodeRepository.delete(otp);                // code invalidé, il faut en redemander un
            } else {
                otp.setTentatives(essais);
                otpCodeRepository.save(otp);
            }
            return false;
        }

        otpCodeRepository.delete(otp);                        // usage unique
        return true;
    }

    /** Pour l'écran A.2 : « Essais restants : N ». */
    @Transactional(readOnly = true)
    public int essaisRestants(String matricule) {
        return otpCodeRepository.findByMatricule(normaliser(matricule))
                .map(o -> Math.max(0, props.sms().essaisMax() - o.getTentatives()))
                .orElse(0);
    }

    private static String normaliser(String matricule) {
        return matricule == null ? "" : matricule.trim().toUpperCase();
    }
}