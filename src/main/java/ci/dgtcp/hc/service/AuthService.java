package ci.dgtcp.hc.service;

import ci.dgtcp.hc.config.HcProperties;
import ci.dgtcp.hc.entity.Agent;
import ci.dgtcp.hc.repository.AgentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.regex.Pattern;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {

    private static final String TEMP_PASSWORD_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789@#$";
    private static final Pattern MATRICULE_RESH = Pattern.compile("^\\d{6}[A-Z]$"); // RG-09
    private static final String MSG_LOGIN_NEUTRE = "Matricule ou mot de passe incorrect.";

    private final AgentRepository agentRepository;
    private final PasswordEncoder passwordEncoder;
    private final OtpService otpService;
    private final TotpService totpService;
    private final JournalService journalService;
    private final HcProperties props;
    private final SecureRandom random = new SecureRandom();

    /** Le TOTP est demande par l'encadrant : il est toujours disponible. */
    public boolean isTotpDisponible() {
        return true;
    }

    private static String normaliser(String matricule) {
        return matricule == null ? "" : matricule.trim().toUpperCase();
    }

    public Agent recupererAgent(String matricule) {
        String m = normaliser(matricule);
        if (m.isEmpty()) {
            throw new IllegalArgumentException("Le matricule est obligatoire.");
        }
        Agent agent = agentRepository.findById(m)
                .orElseThrow(() -> new IllegalArgumentException("Matricule invalide ou inconnu."));
        verifierEtatCompte(agent);
        return agent;
    }

    // ---------- mot de passe provisoire (RG-07) ----------

    public String genererMotDePasseProvisoire(String matricule) {
        Agent agent = recupererAgent(matricule);

        String motDePasseClair = genererProvisoire(props.motDePasse().longueurProvisoire());
        agent.setMotDePasse(passwordEncoder.encode(motDePasseClair));
        agent.setPremierConnexion(true);
        agent.setEchecsConnexion(0);
        agent.setMdpProvisoireExpireLe(LocalDateTime.now().plus(props.motDePasse().validiteProvisoire()));
        agentRepository.save(agent);

        return motDePasseClair;
    }

    private String genererProvisoire(int longueur) {
        while (true) {
            StringBuilder sb = new StringBuilder(longueur);
            for (int i = 0; i < longueur; i++) {
                sb.append(TEMP_PASSWORD_CHARS.charAt(random.nextInt(TEMP_PASSWORD_CHARS.length())));
            }
            String s = sb.toString();
            if (s.matches(".*[A-Za-z].*") && s.matches(".*\\d.*")) {
                return s;
            }
        }
    }

    private boolean provisoireExpire(Agent agent) {
        return agent.isPremierConnexion()
                && agent.getMdpProvisoireExpireLe() != null
                && LocalDateTime.now().isAfter(agent.getMdpProvisoireExpireLe());
    }

    // ---------- login (RG-05, RG-09, message neutre) ----------

    public Agent authentifierLogin(String matricule, String motDePasse) {
        String m = normaliser(matricule);

        if (!MATRICULE_RESH.matcher(m).matches()) {
            throw new SecurityException(MSG_LOGIN_NEUTRE);
        }
        Agent agent = agentRepository.findById(m).orElse(null);
        if (agent == null) {
            throw new SecurityException(MSG_LOGIN_NEUTRE);
        }
        verifierEtatCompte(agent);

        if (motDePasse == null || motDePasse.isBlank()
                || agent.getMotDePasse() == null
                || !passwordEncoder.matches(motDePasse, agent.getMotDePasse())) {

            int echecs = agent.getEchecsConnexion() + 1;
            agent.setEchecsConnexion(echecs);
            if (echecs >= props.motDePasse().erreursAvantVerrouillage()) {
                agent.setVerrouilleJusqua(LocalDateTime.now().plus(props.motDePasse().dureeVerrouillage()));
                agent.setStatut(Agent.StatutCompte.VERROUILLE.name());
            }
            agentRepository.save(agent);
            throw new SecurityException(MSG_LOGIN_NEUTRE);
        }

        if (provisoireExpire(agent)) {
            throw new SecurityException("Mot de passe provisoire expire. Contactez l'administrateur.");
        }

        agent.setEchecsConnexion(0);
        return agentRepository.save(agent);
    }

    // ---------- mot de passe définitif (RG-06) ----------

    public Agent choisirMotDePassePersonnel(String matricule, String motDePasseActuel, String nouveauMotDePasse) {
        Agent agent = recupererAgent(matricule);

        if (motDePasseActuel == null || agent.getMotDePasse() == null
                || !passwordEncoder.matches(motDePasseActuel, agent.getMotDePasse())) {
            throw new SecurityException(MSG_LOGIN_NEUTRE);
        }
        if (provisoireExpire(agent)) {
            throw new SecurityException("Mot de passe provisoire expire. Contactez l'administrateur.");
        }
        validerMotDePasseDefinitif(nouveauMotDePasse);
        if (passwordEncoder.matches(nouveauMotDePasse, agent.getMotDePasse())) {
            throw new IllegalArgumentException("Le nouveau mot de passe doit etre different du mot de passe provisoire.");
        }

        agent.setMotDePasse(passwordEncoder.encode(nouveauMotDePasse));
        agent.setPremierConnexion(false);
        agent.setMdpProvisoireExpireLe(null);
        agent.setEchecsConnexion(0);
        return agentRepository.save(agent);
    }

    private void validerMotDePasseDefinitif(String mdp) {
        int min = props.motDePasse().longueurMinDefinitif();
        if (mdp == null || mdp.length() < min
                || !mdp.matches(".*[A-Za-z].*") || !mdp.matches(".*\\d.*")) {
            throw new IllegalArgumentException(
                    "Le mot de passe doit contenir au moins " + min + " caracteres, avec des lettres et des chiffres.");
        }
    }

    // ---------- état du compte ----------

    public Agent verifierPretPour2fa(String matricule) {
        Agent agent = recupererAgent(matricule);
        if (agent.isPremierConnexion()) {
            throw new IllegalStateException("Vous devez d'abord choisir votre mot de passe personnel avant la double authentification.");
        }
        return agent;
    }

    private void verifierEtatCompte(Agent agent) {
        if ("SUSPENDU".equalsIgnoreCase(agent.getStatut()) || "INACTIF".equalsIgnoreCase(agent.getStatut())) {
            throw new IllegalStateException("Compte indisponible (" + agent.getStatut() + ").");
        }
        if (agent.getVerrouilleJusqua() != null) {
            if (LocalDateTime.now().isBefore(agent.getVerrouilleJusqua())) {
                throw new IllegalStateException("Compte temporairement verrouille jusqu'a " + agent.getVerrouilleJusqua());
            } else {
                agent.setVerrouilleJusqua(null);
                agent.setEchecsConnexion(0);
                agent.setStatut(Agent.StatutCompte.ACTIF.name());
                agentRepository.save(agent);
            }
        }
    }

    // ---------- enveloppes avec journal ----------

    public String initMotDePasseProvisoire(String matricule, String ip) {
        String tempPwd = genererMotDePasseProvisoire(matricule);
        log.debug("[MDP PROVISOIRE] Matricule {} | Mot de passe provisoire : {}", matricule, tempPwd); // DEV seulement
        journalService.enregistrer("INIT_MDP_PROVISOIRE", matricule, matricule, ip, "Mot de passe provisoire genere");
        return tempPwd;
    }

    public Agent authentifier(String matricule, String motDePasse, String ip) {
        try {
            Agent agent = authentifierLogin(matricule, motDePasse);
            journalService.enregistrer("LOGIN_OK", matricule, matricule, ip, "Connexion initiale reussie");
            return agent;
        } catch (RuntimeException ex) {
            journalService.enregistrer("LOGIN_ECHEC", matricule, matricule, ip, ex.getMessage());
            throw ex;
        }
    }

    public Agent changerMotDePasse(String matricule, String motDePasseActuel, String nouveauMotDePasse, String ip) {
        Agent agent = choisirMotDePassePersonnel(matricule, motDePasseActuel, nouveauMotDePasse);
        journalService.enregistrer("CHANGEMENT_MDP", matricule, matricule, ip, "Mot de passe personnel defini");
        return agent;
    }

    public Agent verifierEligible2fa(String matricule) {
        return verifierPretPour2fa(matricule);
    }

    public void memoriserMethode2fa(String matricule, String methode) {
        Agent agent = recupererAgent(matricule);
        agent.setMethode2fa(methode);
        agentRepository.save(agent);
    }

    // ---------- 2FA ----------

    public boolean verifierCode2fa(String matricule, String code, String ip) {
        Agent agent = verifierPretPour2fa(matricule); // recharge depuis la base a chaque appel

        boolean choixSms = "SMS".equalsIgnoreCase(agent.getMethode2fa());
        boolean secretPresent = agent.getTotpSecret() != null && !agent.getTotpSecret().isBlank();

        // TOTP : jamais si l'agent est verrouille sur SMS.
        // Sinon TOTP si deja actif, ou si l'agent n'a pas choisi le SMS et qu'un enrolement TOTP est en attente.
        boolean modeTotp = !agent.isSmsActive()
                && (agent.isTotpActive()
                || (!choixSms && (secretPresent
                || "TOTP".equalsIgnoreCase(agent.getMethode2fa())
                || "QR_CODE".equalsIgnoreCase(agent.getMethode2fa()))));

        // Diagnostic (ni code ni secret) : a retirer une fois le TOTP valide
        log.info("[2FA] agent={} methode={} totpActive={} smsActive={} secretPresent={} -> modeTotp={}",
                agent.getMatricule(), agent.getMethode2fa(), agent.isTotpActive(),
                agent.isSmsActive(), secretPresent, modeTotp);

        boolean valide;
        if (modeTotp) {
            // TotpService active lui-meme le TOTP a la 1re validation reussie
            valide = totpService.verifierCode(agent, code);
        } else {
            valide = otpService.verifierOtp(agent.getMatricule(), code);
            if (valide && !agent.isSmsActive()) {
                // 1re validation SMS reussie : verrouillage sur SMS
                agent.setSmsActive(true);
                agent.setMethode2fa("SMS");
                agentRepository.save(agent);
            }
        }

        journalService.enregistrer(valide ? "2FA_OK" : "2FA_ECHEC",
                agent.getMatricule(), agent.getMatricule(), ip,
                valide ? "Code 2FA valide" : "Code 2FA invalide ou expire");
        return valide;
    }
}