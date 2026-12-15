package ci.dgtcp.hc.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;

@Entity
@Table(name = "habilitations")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Habilitation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "matricule_agent", nullable = false)
    private Agent agent;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "application_id", nullable = false)
    private ApplicationCliente application;

    @Column(nullable = false)
    private String structure; // Ex: TG-ABJ

    @Column(nullable = false)
    private String groupe; // Ex: DEMANDEUR ou VALIDEUR (EF-13)

    private LocalDate dateAttribution;

    private String attribuePar; // Matricule de l'administrateur
}