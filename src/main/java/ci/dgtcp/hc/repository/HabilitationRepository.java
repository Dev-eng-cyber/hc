package ci.dgtcp.hc.repository;

import ci.dgtcp.hc.entity.Habilitation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface HabilitationRepository extends JpaRepository<Habilitation, Long> {

    // Récupérer toutes les habilitations d'un agent spécifique via son matricule
    List<Habilitation> findByAgentMatricule(String matricule);

    // Récupérer les habilitations d'un agent pour une application précise (code de l'application)
    List<Habilitation> findByAgentMatriculeAndApplicationCode(String matricule, String code);

    // Idem, à partir du client_id OAuth2 : utilisé pour remplir structures[] dans les jetons (étape 3.3)
    List<Habilitation> findByAgentMatriculeAndApplicationClientId(String matricule, String clientId);

    boolean existsByAgentMatriculeAndApplicationIdAndStructureAndGroupe(
            String matricule, Long applicationId, String structure, String groupe);

    boolean existsByApplicationIdAndGroupe(Long applicationId, String groupe);
}