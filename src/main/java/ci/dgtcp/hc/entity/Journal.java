package ci.dgtcp.hc.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "journal")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Journal {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private LocalDateTime dateHeure;

    @Column(nullable = false, length = 50)
    private String action; // Ex: CONNEXION_REUSSIE, ECHEC_MDP, COMPTE_VERROUILLE, OTP_VALIDE

    @Column(length = 20)
    private String matriculeAgent; // L'agent concerné par l'action

    @Column(length = 20)
    private String auteurMatricule; // Qui a fait l'action (l'agent lui-même ou un ADMIN_HC)

    @Column(length = 45)
    private String adresseIp;

    @Column(columnDefinition = "TEXT")
    private String details;
}