package ci.dgtcp.hc.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "agents")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Agent {
    public enum StatutCompte {
        ACTIF,
        VERROUILLE,
        SUSPENDU,
        INACTIF
    }
    @Id
    @Column(length = 30, nullable = false, unique = true)
    private String matricule;

    @Column(nullable = false)
    private String nom;

    @Column(nullable = false)
    private String prenom;

    @Column(length = 30)
    private String telephone;

    @Column(name = "mot_de_passe")
    private String motDePasse;

    @Column(name = "premier_connexion", nullable = false)
    private boolean premierConnexion = true;

    @Column(nullable = false)
    private String statut = "ACTIF";

    @Column
    private String structure;

    @Column(name = "echecs_connexion", nullable = false)
    private int echecsConnexion = 0;

    @Column(name = "verrouille_jusqua")
    private LocalDateTime verrouilleJusqua;

    @Column(name = "methode_2fa", length = 20)
    private String methode2fa; // "SMS" ou "TOTP"

    @Column(name = "totp_secret")
    private String totpSecret;

    @Column(name = "totp_active", nullable = false)
    private boolean totpActive = false;

    @Column(name = "sms_active", nullable = false)
    private boolean smsActive = false;

    @Column(name = "mdp_provisoire_expire_le")
    private LocalDateTime mdpProvisoireExpireLe;

    @Column(length = 20)
    private String profil; // "ADMIN_HC" ou null
}