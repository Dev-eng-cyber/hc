package ci.dgtcp.hc.repository;

import ci.dgtcp.hc.entity.Agent;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface AgentRepository extends JpaRepository<Agent, String> {

    // Permet de retrouver un agent par son matricule (clé primaire de type String)
    Optional<Agent> findByMatricule(String matricule);

    // Utile pour la recherche dans l'écran d'administration (par matricule ou nom)
    boolean existsByMatricule(String matricule);
}