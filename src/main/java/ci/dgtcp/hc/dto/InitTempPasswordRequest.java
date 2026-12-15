package ci.dgtcp.hc.dto;

import io.swagger.v3.oas.annotations.media.Schema;

public class InitTempPasswordRequest {

    @Schema(description = "Matricule de l'agent pour lequel generer un mot de passe provisoire", example = "123456A")
    private String matricule;

    public InitTempPasswordRequest() {
    }

    public String getMatricule() {
        return matricule;
    }

    public void setMatricule(String matricule) {
        this.matricule = matricule;
    }
}