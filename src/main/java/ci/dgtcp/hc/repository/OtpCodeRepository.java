package ci.dgtcp.hc.repository;

import ci.dgtcp.hc.entity.OtpCode;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface OtpCodeRepository extends JpaRepository<OtpCode, Long> {

    Optional<OtpCode> findByMatricule(String matricule);

    // Verrou en écriture : deux vérifications simultanées ne peuvent pas contourner les 3 essais
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select o from OtpCode o where o.matricule = :matricule")
    Optional<OtpCode> findForUpdate(@Param("matricule") String matricule);
}