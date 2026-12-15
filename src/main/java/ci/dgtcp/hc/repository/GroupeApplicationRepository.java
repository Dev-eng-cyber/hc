package ci.dgtcp.hc.repository;

import ci.dgtcp.hc.entity.GroupeApplication;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface GroupeApplicationRepository extends JpaRepository<GroupeApplication, Long> {
    List<GroupeApplication> findByApplicationIdOrderByCode(Long applicationId);
    Optional<GroupeApplication> findByApplicationIdAndCode(Long applicationId, String code);
    List<GroupeApplication> findByApplicationClientId(String clientId);
    List<GroupeApplication> findByFonctionnalitesId(Long fonctionnaliteId);
}