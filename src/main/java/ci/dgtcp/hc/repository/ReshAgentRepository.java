package ci.dgtcp.hc.repository;

import ci.dgtcp.hc.entity.ReshAgent;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ReshAgentRepository extends JpaRepository<ReshAgent, String> {

    /** Agents actifs dans RESH, triés par matricule. */
    List<ReshAgent> findByActifTrueOrderByMatricule();
}