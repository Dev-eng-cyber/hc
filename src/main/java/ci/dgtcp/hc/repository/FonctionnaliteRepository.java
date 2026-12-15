package ci.dgtcp.hc.repository;

import ci.dgtcp.hc.entity.Fonctionnalite;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface FonctionnaliteRepository extends JpaRepository<Fonctionnalite, Long> {
    List<Fonctionnalite> findByApplicationIdOrderByCode(Long applicationId);
    Optional<Fonctionnalite> findByApplicationIdAndCode(Long applicationId, String code);
}