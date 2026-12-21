package ci.dgtcp.hc.config;

import ci.dgtcp.hc.entity.Agent;
import ci.dgtcp.hc.entity.ApplicationCliente;
import ci.dgtcp.hc.entity.ReshAgent;
import ci.dgtcp.hc.entity.StatutApplication;
import ci.dgtcp.hc.repository.AgentRepository;
import ci.dgtcp.hc.repository.ApplicationClienteRepository;
import ci.dgtcp.hc.repository.ReshAgentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.beans.factory.annotation.Value;

import java.util.Set;

@Component
@RequiredArgsConstructor
@Slf4j
public class DataInitializer implements CommandLineRunner {

    private static final String PROFIL_ADMIN = "ADMIN_HC";
    @Value("${hc.init.admin-matricule:}") private String adminMatricule;
    @Value("${hc.init.admin-nom:}") private String adminNom;
    @Value("${hc.init.admin-prenom:}") private String adminPrenom;
    @Value("${hc.init.admin-telephone:}") private String adminTelephone;
    @Value("${hc.init.admin-structure:}") private String adminStructure;
    @Value("${hc.init.admin-mot-de-passe:}") private String adminMotDePasse;

    /** {matricule, nom, prénom, téléphone, structure, actif} : les 4 premiers sont aussi des comptes HC. */
    private static final String[][] AGENTS_RESH = {
            {"123456A", "Aka", "Kouadio Franck", "+2250140981499", "DSI", "true"},
            {"TEST001", "Kone", "Awa", "+2250700000001", "DSI", "true"},
            {"234567B", "Diallo", "Mariam", "+2250700000002", "DAF", "true"},
            {"345678C", "Yao", "Serge", "+2250700000003", "DGTCP", "true"},
            {"456789D", "Traore", "Issa", "+2250707080910", "DAF", "false"},
            {"567890E", "Kouame", "Adjoua", "+2250758491203", "DSI", "true"},
            {"678901F", "N'Guessan", "Koffi", "+2250142536475", "DAF", "true"},
            {"789012G", "Bamba", "Fatoumata", "+2250504938271", "DGTCP", "true"},
            {"890123H", "Coulibaly", "Moussa", "+2250709182736", "DSI", "true"},
            {"901234J", "Ouattara", "Aminata", "+2250141728394", "DRH", "true"},
            {"112233K", "Konan", "Yves", "+2250506172839", "DAF", "true"},
            {"223344L", "Soro", "Mariam", "+2250708293847", "DGTCP", "true"},
            {"334455M", "Gnahore", "Paul", "+2250143859201", "DRH", "true"},
            {"445566N", "Tano", "Brigitte", "+2250507384950", "DSI", "true"},
            {"556677P", "Doumbia", "Seydou", "+2250709475821", "DAF", "true"},
            {"667788Q", "Kouassi", "Estelle", "+2250144960312", "DGTCP", "true"},
            {"778899R", "Zadi", "Hervé", "+2250508571634", "DRH", "true"},
            {"889900S", "Ahoua", "Clarisse", "+2250706482910", "DSI", "true"},
            {"990011T", "Bile", "Armand", "+2250145073825", "DAF", "true"},
            {"101112U", "Diabate", "Salimata", "+2250509684713", "DGTCP", "true"},
            {"202122V", "Kra", "Jonathan", "+2250707593824", "DRH", "true"},
            {"303132W", "Yapi", "Chantal", "+2250146184936", "DSI", "true"},
            {"404142X", "Sangare", "Ibrahim", "+2250502795048", "DAF", "true"},
            {"505152Y", "Ble", "Anicet", "+2250708306159", "DGTCP", "false"},
    };

    private final AgentRepository agentRepository;
    private final ApplicationClienteRepository applicationClienteRepository;
    private final ReshAgentRepository reshAgentRepository;
    private final PasswordEncoder passwordEncoder;
    private final Environment environment;

    @Override
    @Transactional
    public void run(String... args) throws Exception {
        boolean dev = environment.acceptsProfiles(Profiles.of("dev"));

        if (dev) {
            initialiserReshSimule();
            creerAgentTest("TEST001", "Kone", "Awa", "+2250700000001", "DSI");
            creerAgentTest("234567B", "Diallo", "Mariam", "+2250700000002", "DAF");
            creerAgentTest("345678C", "Yao", "Serge", "+2250700000003", "DGTCP");
        }

        String matriculeAdmin = adminMatricule.trim().toUpperCase();
        if (matriculeAdmin.isBlank()) {
            throw new IllegalStateException("Variable HC_ADMIN_MATRICULE obligatoire pour configurer l'administrateur principal.");
        }
        if (!agentRepository.existsByMatricule(matriculeAdmin)) {
            if (adminMotDePasse.isBlank()
                    || adminNom.isBlank()
                    || adminPrenom.isBlank()
                    || adminTelephone.isBlank()
                    || adminStructure.isBlank()) {
                throw new IllegalStateException(
                        "Variables HC_ADMIN_NOM, HC_ADMIN_PRENOM, HC_ADMIN_TELEPHONE, "
                                + "HC_ADMIN_STRUCTURE et HC_ADMIN_MOT_DE_PASSE obligatoires pour créer le premier administrateur.");
            }
            Agent admin = Agent.builder()
                    .matricule(matriculeAdmin)
                    .nom(adminNom.trim())
                    .prenom(adminPrenom.trim())
                    .structure(adminStructure.trim())
                    .telephone(adminTelephone.trim())
                    .motDePasse(passwordEncoder.encode(adminMotDePasse))
                    .premierConnexion(true)
                    .statut(Agent.StatutCompte.ACTIF.name())
                    .echecsConnexion(0)
                    .profil(PROFIL_ADMIN)
                    .build();
            agentRepository.save(admin);
            log.info(">>> Premier administrateur (ADMIN_HC) créé : Matricule {}", matriculeAdmin);
        } else {
            log.info(">>> L'administrateur principal existe déjà en base de données.");
            agentRepository.findById(matriculeAdmin).ifPresent(admin -> {
                if (!PROFIL_ADMIN.equalsIgnoreCase(admin.getProfil())) {
                    admin.setProfil(PROFIL_ADMIN);
                    agentRepository.save(admin);
                }
            });
        }

        if (dev) {
            initialiserClientEssai();
        }
    }

    private void creerAgentTest(String matricule, String nom, String prenom, String telephone, String structure) {
        if (!agentRepository.existsByMatricule(matricule)) {
            agentRepository.save(Agent.builder()
                    .matricule(matricule)
                    .nom(nom)
                    .prenom(prenom)
                    .structure(structure)
                    .telephone(telephone)
                    .motDePasse(passwordEncoder.encode("INIT_TEMP"))
                    .premierConnexion(true)
                    .statut(Agent.StatutCompte.ACTIF.name())
                    .echecsConnexion(0)
                    .build());
            log.info(">>> Agent de test première connexion créé : Matricule {}", matricule);
        }
    }

    /** RESH simulé (développement) : données fictives, créées ou remises à jour à chaque démarrage. */
    private void initialiserReshSimule() {
        for (String[] a : AGENTS_RESH) {
            ReshAgent resh = reshAgentRepository.findById(a[0])
                    .orElseGet(() -> ReshAgent.builder().matricule(a[0]).build());
            resh.setNom(a[1]);
            resh.setPrenom(a[2]);
            resh.setTelephone(a[3]);
            resh.setStructure(a[4]);
            resh.setActif(Boolean.parseBoolean(a[5]));
            reshAgentRepository.save(resh);
        }
        log.info(">>> RESH simulé prêt (profil dev) : {} agents", reshAgentRepository.count());
    }

    /** Crée ou remet à jour client-essai-dev (étape 3.4, remplacé par l'administration à l'étape 4). */
    private void initialiserClientEssai() {
        ApplicationCliente app = applicationClienteRepository.findByClientId("client-essai-dev")
                .orElseGet(ApplicationCliente::new);

        app.setClientId("client-essai-dev");
        app.setCode("ESSAI");
        app.setNom("Client essai");
        app.setClientSecretHash(passwordEncoder.encode("secret-essai-dev"));  // BCrypt sans préfixe {bcrypt}
        app.setStatut(StatutApplication.ACTIF);

        app.getRedirectUris().clear();
        app.getRedirectUris().add("http://127.0.0.1:8081/callback");

        app.getScopes().clear();
        app.getScopes().addAll(Set.of("openid", "profile", "habilitations"));

        applicationClienteRepository.save(app);
        log.info(">>> Client de test OIDC prêt : client_id=client-essai-dev (profil dev)");
    }
}