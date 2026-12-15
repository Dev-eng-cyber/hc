package ci.dgtcp.hc.dto;

import io.swagger.v3.oas.annotations.media.Schema;

public class LoginRequest {

    @Schema(description = "Matricule de l'agent", example = "123456A")
    private String matricule;

    @Schema(description = "Mot de passe provisoire (premiere connexion) ou personnel", example = "Temp@1234")
    private String motDePasse;

    public LoginRequest() {
    }

    public LoginRequest(String matricule, String motDePasse) {
        this.matricule = matricule;
        this.motDePasse = motDePasse;
    }

    public String getMatricule() {
        return matricule;
    }

    public void setMatricule(String matricule) {
        this.matricule = matricule;
    }

    public String getMotDePasse() {
        return motDePasse;
    }

    public void setMotDePasse(String motDePasse) {
        this.motDePasse = motDePasse;
    }
}