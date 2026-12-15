package ci.dgtcp.hc.repository;

import ci.dgtcp.hc.entity.OtpCode;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.Optional;

public interface OtpCodeRepository extends JpaRepository<OtpCode, Long> {

    Optional<OtpCode> findByMatricule(String matricule);

    // Verrou en écriture : deux vérifications simultanées ne peuvent pas contourner les 3 essais.
    // Requête native avec un FOR UPDATE simple, compatible MySQL et TiDB
    // (le "FOR UPDATE OF alias" généré par Hibernate n'est pas compris par TiDB).
    @Query(value = "SELECT * FROM otp_code WHERE matricule = ?1 FOR UPDATE", nativeQuery = true)
    Optional<OtpCode> findForUpdate(String matricule);
}