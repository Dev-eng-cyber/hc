package ci.dgtcp.hc.repository;

import ci.dgtcp.hc.entity.Journal;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface JournalRepository extends JpaRepository<Journal, Long> {
    List<Journal> findByMatriculeAgentOrderByDateHeureDesc(String matriculeAgent);
    List<Journal> findAllByOrderByDateHeureDesc();
}