package ci.dgtcp.hc.service;

import ci.dgtcp.hc.dto.AgentDto;
import ci.dgtcp.hc.dto.AgentMotDePasseDto;
import ci.dgtcp.hc.dto.ReshAgentDto;
import ci.dgtcp.hc.entity.Agent;
import ci.dgtcp.hc.entity.ReshAgent;
import ci.dgtcp.hc.repository.AgentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
public class AgentAdminService {

    private static final Pattern MATRICULE = Pattern.compile("^\\d{6}[A-Z]$"); // RG-09

    private final AgentRepository agentRepository;
    private final ReshService reshService;
    private final AuthService authService;
    private final PasswordEncoder passwordEncoder;
    private final JournalService journalService;

    /** Recherche dans RESH (matricule + téléphone) avant création : ne crée rien. */
    @Transactional(readOnly = true)
    public ReshAgentDto rechercherDansResh(String matriculeBrut, String telephone) {
        return ReshAgentDto.de(verifierEligibilite(matriculeBrut, telephone));
    }

    /** Création d'un compte HC : les informations viennent de RESH, pas de la saisie. */
    @Transactional
    public AgentMotDePasseDto creer(String matriculeBrut, String telephone, String admin, String ip) {
        ReshAgent resh = verifierEligibilite(matriculeBrut, telephone);
        String matricule = resh.getMatricule();

        Agent agent = Agent.builder()
                .matricule(matricule)
                .nom(resh.getNom())
                .prenom(resh.getPrenom())
                .telephone(resh.getTelephone())
                .structure(resh.getStructure())
                .motDePasse(passwordEncoder.encode(UUID.randomUUID().toString()))
                .premierConnexion(true)
                .statut(Agent.StatutCompte.ACTIF.name())
                .echecsConnexion(0)
                .build();
        agentRepository.saveAndFlush(agent);

        String provisoire = authService.initMotDePasseProvisoire(matricule, ip);
        journalService.enregistrer("COMPTE_CREE", matricule, admin, ip, "Compte créé depuis RESH");
        return AgentMotDePasseDto.de(AgentDto.de(agentRepository.findById(matricule).orElse(agent)), provisoire);
    }

    private ReshAgent verifierEligibilite(String matriculeBrut, String telephone) {
        if (matriculeBrut == null || matriculeBrut.isBlank() || telephone == null || telephone.isBlank()) {
            throw new IllegalArgumentException("Le matricule et le numéro de téléphone sont obligatoires.");
        }
        String matricule = matriculeBrut.trim().toUpperCase();
        if (!MATRICULE.matcher(matricule).matches()) {
            throw new IllegalArgumentException("Matricule invalide : six chiffres suivis d'une lettre majuscule.");
        }
        ReshAgent resh = reshService.rechercher(matricule, telephone)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Aucun agent RESH ne correspond à ce matricule et à ce numéro de téléphone."));
        if (!resh.isActif()) {
            throw new IllegalArgumentException("Agent inactif dans RESH : " + matricule);
        }
        if (agentRepository.existsByMatricule(matricule)) {
            throw new IllegalArgumentException("Un compte HC existe déjà pour " + matricule + ".");
        }
        return resh;
    }
    @Transactional
    public AgentDto suspendre(String matricule, String admin, String ip) {
        Agent agent = trouver(matricule);
        if (agent.getMatricule().equalsIgnoreCase(admin)) {
            throw new IllegalArgumentException("Vous ne pouvez pas suspendre votre propre compte.");
        }
        agent.setStatut(Agent.StatutCompte.SUSPENDU.name());
        Agent sauve = agentRepository.saveAndFlush(agent);
        journalService.enregistrer("COMPTE_SUSPENDU", agent.getMatricule(), admin, ip, "Compte suspendu");
        return AgentDto.de(sauve);
    }

    @Transactional
    public AgentDto reactiver(String matricule, String admin, String ip) {
        Agent agent = trouver(matricule);
        agent.setStatut(Agent.StatutCompte.ACTIF.name());
        agent.setEchecsConnexion(0);
        agent.setVerrouilleJusqua(null);
        journalService.enregistrer("COMPTE_REACTIVE", agent.getMatricule(), admin, ip, "Compte réactivé");
        return AgentDto.de(agentRepository.save(agent));
    }

    /** Lève un verrouillage dû aux échecs de connexion. Un compte suspendu passe par « réactiver ». */
    @Transactional
    public AgentDto deverrouiller(String matricule, String admin, String ip) {
        Agent agent = trouver(matricule);
        String statut = agent.getStatut();
        if (Agent.StatutCompte.SUSPENDU.name().equalsIgnoreCase(statut)
                || Agent.StatutCompte.INACTIF.name().equalsIgnoreCase(statut)) {
            throw new IllegalStateException("Ce compte est " + statut.toLowerCase()
                    + " : utilisez « réactiver » et non « déverrouiller ».");
        }
        boolean verrouille = Agent.StatutCompte.VERROUILLE.name().equalsIgnoreCase(statut)
                || agent.getVerrouilleJusqua() != null
                || agent.getEchecsConnexion() > 0;
        if (!verrouille) {
            throw new IllegalStateException("Ce compte n'est pas verrouillé.");
        }
        agent.setStatut(Agent.StatutCompte.ACTIF.name());
        agent.setEchecsConnexion(0);
        agent.setVerrouilleJusqua(null);
        Agent sauve = agentRepository.saveAndFlush(agent);
        journalService.enregistrer("COMPTE_DEVERROUILLE", sauve.getMatricule(), admin, ip, "Compte déverrouillé");
        return AgentDto.de(sauve);
    }

    /** Nouveau mot de passe provisoire (RG-07) : l'agent repasse par le choix d'un mot de passe personnel. */
    @Transactional
    public AgentMotDePasseDto reinitialiserMotDePasse(String matricule, String admin, String ip) {
        Agent agent = trouver(matricule);
        String provisoire = authService.initMotDePasseProvisoire(agent.getMatricule(), ip);
        journalService.enregistrer("COMPTE_MDP_REINITIALISE", agent.getMatricule(), admin, ip,
                "Mot de passe provisoire régénéré");
        return AgentMotDePasseDto.de(AgentDto.de(agentRepository.findById(agent.getMatricule()).orElse(agent)), provisoire);
    }

    @Transactional(readOnly = true)
    public List<AgentDto> lister() {
        return agentRepository.findAll().stream().map(AgentDto::de).toList();
    }

    /** Agents actifs de RESH qui n'ont pas encore de compte HC. */
    @Transactional(readOnly = true)
    public List<ReshAgent> candidats() {
        return reshService.listerActifs().stream()
                .filter(r -> !agentRepository.existsByMatricule(r.getMatricule()))
                .toList();
    }

    private Agent trouver(String matricule) {
        return agentRepository.findById(matricule.trim().toUpperCase())
                .orElseThrow(() -> new IllegalArgumentException("Agent inconnu : " + matricule));
    }
}