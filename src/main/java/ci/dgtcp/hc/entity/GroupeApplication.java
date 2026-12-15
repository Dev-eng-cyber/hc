package ci.dgtcp.hc.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.LinkedHashSet;
import java.util.Set;

@Entity
@Table(name = "groupe_application",
        uniqueConstraints = @UniqueConstraint(columnNames = {"application_id", "code"}))
@Getter @Setter @NoArgsConstructor
public class GroupeApplication {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "application_id", nullable = false)
    private ApplicationCliente application;

    @Column(nullable = false, length = 50)
    private String code;      // ex. DEMANDEUR

    @Column(length = 150)
    private String libelle;

    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(name = "groupe_fonctionnalite",
            joinColumns = @JoinColumn(name = "groupe_id"),
            inverseJoinColumns = @JoinColumn(name = "fonctionnalite_id"))
    private Set<Fonctionnalite> fonctionnalites = new LinkedHashSet<>();
}