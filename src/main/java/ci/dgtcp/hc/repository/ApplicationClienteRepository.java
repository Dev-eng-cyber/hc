package ci.dgtcp.hc.repository;

import ci.dgtcp.hc.entity.ApplicationCliente;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface ApplicationClienteRepository extends JpaRepository<ApplicationCliente, Long> {
    Optional<ApplicationCliente> findByClientId(String clientId);
    Optional<ApplicationCliente> findByCode(String code);
}