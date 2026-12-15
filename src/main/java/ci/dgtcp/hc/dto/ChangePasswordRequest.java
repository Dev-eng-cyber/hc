package ci.dgtcp.hc.dto;

import io.swagger.v3.oas.annotations.media.Schema;

public class ChangePasswordRequest {

    @Schema(description = "Matricule de l'agent", example = "123456A")
    private String matricule;

    @Schema(description = "Mot de passe provisoire ou actuel", example = "Temp@1234")
    private String motDePasseActuel;

    @Schema(description = "Nouveau mot de passe personnel choisi par l'agent", example = "MonNouveauMdp@2026")
    private String nouveauMotDePasse;

    public ChangePasswordRequest() {
    }

    public String getMatricule() {
        return matricule;
    }

    public void setMatricule(String matricule) {
        this.matricule = matricule;
    }

    public String getMotDePasseActuel() {
        return motDePasseActuel;
    }

    public void setMotDePasseActuel(String motDePasseActuel) {
        this.motDePasseActuel = motDePasseActuel;
    }

    public String getNouveauMotDePasse() {
        return nouveauMotDePasse;
    }

    public void setNouveauMotDePasse(String nouveauMotDePasse) {
        this.nouveauMotDePasse = nouveauMotDePasse;
    }
}