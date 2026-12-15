package ci.dgtcp.hc.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.LinkedHashSet;
import java.util.Set;

@Entity
@Table(name = "application_cliente")
public class ApplicationCliente {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "client_id", nullable = false, unique = true, length = 100)
    private String clientId;

    /** Hash BCrypt du secret, sans préfixe {bcrypt} (RG-12). */
    @Column(name = "client_secret_hash", nullable = false, length = 100)
    private String clientSecretHash;

    @Column(nullable = false, unique = true, length = 30)
    private String code;

    @Column(nullable = false, length = 150)
    private String nom;

    @Column(name = "post_logout_redirect_uri", length = 500)
    private String postLogoutRedirectUri;

    @Column(length = 200)
    private String referent;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private StatutApplication statut = StatutApplication.ACTIF;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "application_redirect_uri", joinColumns = @JoinColumn(name = "application_id"))
    @Column(name = "uri", nullable = false, length = 500)
    private Set<String> redirectUris = new LinkedHashSet<>();

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "application_scope", joinColumns = @JoinColumn(name = "application_id"))
    @Column(name = "scope", nullable = false, length = 100)
    private Set<String> scopes = new LinkedHashSet<>();

    @Column(name = "cree_le", nullable = false, updatable = false)
    private LocalDateTime creeLe;

    @Column(name = "modifie_le", nullable = false)
    private LocalDateTime modifieLe;

    @PrePersist
    void avantCreation() {
        creeLe = LocalDateTime.now();
        modifieLe = creeLe;
    }

    @PreUpdate
    void avantMiseAJour() {
        modifieLe = LocalDateTime.now();
    }

    public boolean estActive() {
        return statut == StatutApplication.ACTIF;
    }

    public Long getId() { return id; }
    public String getClientId() { return clientId; }
    public void setClientId(String clientId) { this.clientId = clientId; }
    public String getClientSecretHash() { return clientSecretHash; }
    public void setClientSecretHash(String clientSecretHash) { this.clientSecretHash = clientSecretHash; }
    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }
    public String getNom() { return nom; }
    public void setNom(String nom) { this.nom = nom; }
    public String getPostLogoutRedirectUri() { return postLogoutRedirectUri; }
    public void setPostLogoutRedirectUri(String postLogoutRedirectUri) { this.postLogoutRedirectUri = postLogoutRedirectUri; }
    public String getReferent() { return referent; }
    public void setReferent(String referent) { this.referent = referent; }
    public StatutApplication getStatut() { return statut; }
    public void setStatut(StatutApplication statut) { this.statut = statut; }
    public Set<String> getRedirectUris() { return redirectUris; }
    public Set<String> getScopes() { return scopes; }
    public LocalDateTime getCreeLe() { return creeLe; }
    public LocalDateTime getModifieLe() { return modifieLe; }
}