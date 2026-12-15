package ci.dgtcp.hc.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "fonctionnalite",
        uniqueConstraints = @UniqueConstraint(columnNames = {"application_id", "code"}))
@Getter @Setter @NoArgsConstructor
public class Fonctionnalite {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "application_id", nullable = false)
    private ApplicationCliente application;

    @Column(nullable = false, length = 50)
    private String code;      // ex. CREER_DEMANDE

    @Column(length = 150)
    private String libelle;
}