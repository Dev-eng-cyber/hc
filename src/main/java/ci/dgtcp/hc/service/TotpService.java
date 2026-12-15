package ci.dgtcp.hc.service;

import ci.dgtcp.hc.entity.Agent;
import ci.dgtcp.hc.repository.AgentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.URLEncoder;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;

@Slf4j
@Service
@RequiredArgsConstructor
public class TotpService {

    private static final String ISSUER = "HabilitationCentralisee";
    private static final String BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
    private static final int TIME_STEP_SECONDS = 30;

    private final AgentRepository agentRepository;
    private final Environment environment;
    private final SecureRandom random = new SecureRandom();

    public record TotpSetupResult(String secret, String otpauthUri) {}

    public String preparerEnrolement(Agent agent) {
        return preparerQrCode(agent).otpauthUri();
    }

    /**
     * Génère un secret NON ACTIF stocké en base.
     * Refuse si le TOTP est déjà actif (le secret ne doit plus être réaffiché)
     * ou si l'agent est verrouillé sur SMS.
     */
    @Transactional
    public TotpSetupResult preparerQrCode(Agent agent) {
        checkAgent(agent);

        if (agent.isSmsActive()) {
            throw new IllegalStateException(
                    "Le SMS est deja active pour cet agent. Reinitialisation requise.");
        }
        if (agent.isTotpActive()) {
            throw new IllegalStateException(
                    "Le TOTP est deja active pour cet agent. Reinitialisation requise.");
        }

        String matricule = agent.getMatricule().trim();
        String secret = genererSecretBase32(20);

        agent.setTotpSecret(secret);
        agent.setTotpActive(false);
        agent.setMethode2fa("TOTP");
        agentRepository.save(agent);

        String otpauthUri = buildOtpauthUri(matricule, secret);

        if (environment.acceptsProfiles(Profiles.of("dev"))) {
            String codeActuel = generateTotpCode(decodeBase32(secret), currentStep());
            log.debug("[TOTP DEV] {} | secret={} | code={}", matricule, secret, codeActuel);
        }

        return new TotpSetupResult(secret, otpauthUri);
    }

    /**
     * Vérifie un code.
     * - TOTP actif : vérification normale (connexion).
     * - TOTP non actif avec secret en attente : la 1re validation réussie active le TOTP.
     */
    @Transactional
    public boolean verifierCode(Agent agent, String codeSaisi) {
        checkAgent(agent);

        if (isBlank(agent.getTotpSecret())) {
            throw new IllegalStateException(
                    "Aucun QR Code / TOTP configure pour cet agent. Appelez d'abord la preparation.");
        }
        if (codeSaisi == null || !codeSaisi.trim().matches("\\d{6}")) {
            return false;
        }

        boolean ok = verifierFenetreTotp(agent.getTotpSecret().trim(), codeSaisi.trim());
        log.info("[TOTP] Verification agent={} actif={} resultat={}",
                agent.getMatricule().trim(), agent.isTotpActive(), ok);

        if (ok && !agent.isTotpActive()) {
            agent.setTotpActive(true);
            agent.setMethode2fa("TOTP");
            agentRepository.save(agent);
            log.info("[TOTP] Enrolement confirme pour l'agent {}", agent.getMatricule().trim());
        }
        return ok;
    }

    // ---------- interne ----------

    private boolean verifierFenetreTotp(String base32Secret, String codeSaisi) {
        long step = currentStep();
        byte[] key = decodeBase32(base32Secret);
        byte[] given = codeSaisi.getBytes(StandardCharsets.UTF_8);

        // Cycle courant, -1 et +1 (marge de 30 s)
        for (long offset = -1; offset <= 1; offset++) {
            byte[] expected = generateTotpCode(key, step + offset).getBytes(StandardCharsets.UTF_8);
            if (MessageDigest.isEqual(expected, given)) {
                return true;
            }
        }
        return false;
    }

    private long currentStep() {
        return Instant.now().getEpochSecond() / TIME_STEP_SECONDS;
    }

    private String buildOtpauthUri(String matricule, String secret) {
        String issuer = enc(ISSUER);
        String label = issuer + ":" + enc(matricule); // le ":" reste litteral
        return String.format(
                "otpauth://totp/%s?secret=%s&issuer=%s&algorithm=SHA1&digits=6&period=%d",
                label, secret, issuer, TIME_STEP_SECONDS);
    }

    private static String enc(String s) {
        return URLEncoder.encode(s, StandardCharsets.UTF_8).replace("+", "%20");
    }

    private static boolean isBlank(String s) {
        return s == null || s.isBlank();
    }

    private static void checkAgent(Agent agent) {
        if (agent == null || isBlank(agent.getMatricule())) {
            throw new IllegalArgumentException("L'agent et son matricule sont obligatoires.");
        }
    }

    // ===== Inchangees =====

    private String generateTotpCode(byte[] key, long counter) {
        try {
            byte[] data = ByteBuffer.allocate(8).putLong(counter).array();
            Mac mac = Mac.getInstance("HmacSHA1");
            mac.init(new SecretKeySpec(key, "HmacSHA1"));
            byte[] hash = mac.doFinal(data);

            int offset = hash[hash.length - 1] & 0x0F;
            int binary = ((hash[offset] & 0x7F) << 24)
                    | ((hash[offset + 1] & 0xFF) << 16)
                    | ((hash[offset + 2] & 0xFF) << 8)
                    | (hash[offset + 3] & 0xFF);

            return String.format("%06d", binary % 1_000_000);
        } catch (Exception e) {
            throw new IllegalStateException("Erreur de generation TOTP", e);
        }
    }

    private String genererSecretBase32(int numBytes) {
        byte[] bytes = new byte[numBytes];
        random.nextBytes(bytes);
        StringBuilder sb = new StringBuilder();
        int buffer = 0;
        int bitsLeft = 0;

        for (byte b : bytes) {
            buffer = (buffer << 8) | (b & 0xFF);
            bitsLeft += 8;
            while (bitsLeft >= 5) {
                sb.append(BASE32_ALPHABET.charAt((buffer >> (bitsLeft - 5)) & 0x1F));
                bitsLeft -= 5;
            }
        }
        if (bitsLeft > 0) {
            sb.append(BASE32_ALPHABET.charAt((buffer << (5 - bitsLeft)) & 0x1F));
        }
        return sb.toString();
    }

    private byte[] decodeBase32(String secret) {
        String cleaned = secret.replace("=", "").replaceAll("\\s+", "").toUpperCase();
        int buffer = 0;
        int bitsLeft = 0;
        byte[] out = new byte[(cleaned.length() * 5) / 8];
        int outIndex = 0;

        for (char c : cleaned.toCharArray()) {
            int val = BASE32_ALPHABET.indexOf(c);
            if (val < 0) {
                throw new IllegalArgumentException("Cle TOTP invalide");
            }
            buffer = (buffer << 5) | val;
            bitsLeft += 5;
            if (bitsLeft >= 8) {
                out[outIndex++] = (byte) ((buffer >> (bitsLeft - 8)) & 0xFF);
                bitsLeft -= 8;
            }
        }
        return out;
    }
}