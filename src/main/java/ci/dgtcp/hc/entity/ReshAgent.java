package ci.dgtcp.hc.entity;

import jakarta.persistence.*;
import lombok.*;

/** RESH simulé : référentiel RH des agents (lecture seule côté HC). */
@Entity
@Table(name = "resh_agent")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ReshAgent {

    @Id
    @Column(length = 30, nullable = false)
    private String matricule;

    @Column(nullable = false)
    private String nom;

    @Column(nullable = false)
    private String prenom;

    @Column(length = 30)
    private String telephone;

    @Column
    private String structure;

    @Column(nullable = false)
    private boolean actif;
}